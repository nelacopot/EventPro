export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestOptions {
  query?: Record<string, string | undefined>;
  body?: unknown;
  /**
   * true: the request needs a session (logs in with the configured credentials when there is no token yet,
   * throws before any request when neither token nor credentials exist).
   * "optional": send a session when one is available, otherwise call anonymously.
   */
  auth?: boolean | "optional";
}

export interface Credentials {
  email: string;
  password: string;
}

export interface ApiClientOptions {
  baseUrl: string;
  token?: string;
  /** Dedicated agent account; used to log in lazily and again after a 401. */
  credentials?: Credentials;
  fetchImpl?: typeof fetch;
}

export function buildUrl(baseUrl: string, path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, value);
  }
  return url.toString();
}

/** Extracts the backend's `{ message }` error (appending field errors when present). */
export function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || !("message" in data) || typeof data.message !== "string") {
    return fallback;
  }
  const errors = "errors" in data ? (data as { errors?: { fieldErrors?: Record<string, string[]> } }).errors : undefined;
  const fields = errors?.fieldErrors
    ? Object.entries(errors.fieldErrors).map(([field, messages]) => `${field}: ${messages.join(", ")}`)
    : [];
  return fields.length > 0 ? `${data.message} (${fields.join("; ")})` : data.message;
}

/** Thin client over the EventPro REST API. Holds the session token in memory only. */
export class ApiClient {
  private token: string | undefined;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly credentials: Credentials | undefined;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl;
    this.token = options.token;
    this.credentials = options.credentials;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  setToken(token: string | undefined): void {
    this.token = token;
  }

  hasToken(): boolean {
    return Boolean(this.token);
  }

  /** Logs in with the configured credentials and keeps the token in memory. */
  private async loginWithCredentials(): Promise<void> {
    if (!this.credentials) return;
    const result = await this.send<{ token: string }>("POST", "/api/auth/login", { body: this.credentials });
    this.token = result.token;
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    if (options.auth && !this.token) {
      if (this.credentials) await this.loginWithCredentials();
      else if (options.auth === true) {
        throw new ApiError("Not authenticated. Call the login tool or set EVENTPRO_EMAIL and EVENTPRO_PASSWORD (or EVENTPRO_TOKEN).", 401);
      }
    }
    try {
      return await this.send<T>(method, path, options);
    } catch (error) {
      // Expired token: log in again once and retry.
      if (error instanceof ApiError && error.status === 401 && options.auth && this.credentials && this.token) {
        this.token = undefined;
        await this.loginWithCredentials();
        return this.send<T>(method, path, options);
      }
      throw error;
    }
  }

  private async send<T>(method: string, path: string, options: RequestOptions): Promise<T> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.auth && this.token) headers.Authorization = `Bearer ${this.token}`;

    let response: Response;
    try {
      response = await this.fetchImpl(buildUrl(this.baseUrl, path, options.query), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch {
      throw new ApiError(`Cannot connect to the EventPro API at ${this.baseUrl}. Is the backend running?`, 0);
    }
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new ApiError(extractErrorMessage(data, `Request failed with status ${response.status}.`), response.status);
    }
    return data as T;
  }
}

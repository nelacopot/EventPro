# Načrt 002 – Napredna analitika dogodkov (US-12)

Povezano: [spec.md](spec.md). Ni nove arhitekturne odločitve (obstoječi Express + Prisma vzorec), zato ni novega ADR-ja.

## Pristop

Agregacija po dnevih poteka v čistih funkcijah (`backend/src/lib/analytics.ts`), Prisma samo prebere `createdAt` datume v obdobju. Za obseg MVP-podobnih dogodkov je štetje v pomnilniku dovolj in je testabilno brez baze. Grafi so lastni SVG/CSS (brez nove odvisnosti, ker sprememba `package.json` zahteva potrditev).

## Backend

### Nova datoteka `backend/src/lib/analytics.ts`

```ts
export const DEFAULT_RANGE_DAYS = 30;
export const MAX_RANGE_DAYS = 366;
export function dayKey(date: Date): string;                       // "YYYY-MM-DD" (UTC)
export function resolveRange(from: string | undefined, to: string | undefined, now: Date):
  { ok: true; from: string; to: string } | { ok: false; message: string };
export function countByDay(dates: Date[], from: string, to: string): { date: string; count: number }[];
export function occupancyPercent(reserved: number, capacity: number): number;
export function rankTalksByPopularity<T extends { id: string; title: string; reserved: number }>(talks: T[]): T[];
```

### `backend/src/routes/statistics.routes.ts`

Nov handler `GET /conferences/:id/analytics` po vzorcu obstoječih (zod za `:id` in `from`/`to`, `requireAuth`, vloga ORGANIZER, `findFirst({ id, organizerId })` → 404). Tri poizvedbe: prijave (`select: { createdAt }`, filtrirano po obdobju), rezervacije (prek `talk.conferenceId`, samo `createdAt`), predavanja ACCEPTED z `_count.reservations` in `room.capacity`.

## Frontend

- `frontend/src/services/statistics.ts`: tip `ConferenceAnalytics` in `getConferenceAnalytics(id, from, to)`.
- `frontend/src/services/analytics.ts` (čisto): `defaultRange(now)`, `scaleBars(values, height)`, `shortDayLabel`.
- `frontend/src/components/BarChart.tsx` (+ `.css`): SVG stolpčni graf z `role="img"`, `aria-label`, `<title>` na stolpcih.
- `ConferenceStatistics.tsx`: nova sekcija »Analytics« z izbirnikoma datuma, dvema grafoma, zasedenostjo po predavanjih in seznamom priljubljenih.

## Testi

- `backend/tests/analytics.test.ts`: vsa čista funkcija (robni dnevi, prazno obdobje, neveljaven vhod, izenačenje po naslovu).
- `frontend/src/services/analytics.test.ts`: `defaultRange`, `scaleBars`.

## Tveganja

- Časovna cona: dnevi so UTC (dokumentirano v spec); testi uporabljajo ISO nize z `Z`.
- Velika obdobja: omejitev 366 dni.
- Nobena zaščitena datoteka (shema, migracije, konfiguracija, package.json) se ne spreminja.

## Preverjanje

`cd backend && npm run lint && npm test && npm run build`; `cd frontend && npm run lint && npm test && npm run build`.

# AGENTS.md – EventPro

Spletna aplikacija za organizacijo konferenc (vloge ORGANIZER, SPEAKER, ATTENDEE).
Monorepo z npm projekti `frontend/`, `backend/` in `mcp-server/` (ni korenskega `package.json`).
Vsak ukaz zaganjaj v ustrezni podmapi.

## Ukazi

### Baza (PostgreSQL 17 v Dockerju)
```bash
docker compose up -d database          # iz korena; host port 5433 -> 5432
```
`backend/.env` potrebuje `DATABASE_URL`, `JWT_SECRET`, `PORT=3001`
(lokalno npr. `postgresql://eventpro:eventpro_dev@localhost:5433/eventpro_db`).

### Backend (`cd backend`)
```bash
npm ci                    # namestitev (npm install samo ob spremembi odvisnosti)
npx prisma generate       # po vsaki spremembi schema.prisma
npm run dev               # zagon (tsx watch), http://localhost:3001/api/health
npm run lint              # ESLint
npm test                  # Vitest (tests/**/*.test.ts)
npm run test:coverage     # testi s pokritostjo
npm run build             # tsc -> dist/
```

### MCP strežnik (`cd mcp-server`)
```bash
npm ci
npm run build             # tsc -> dist/ (zagon: node dist/index.js, stdio)
npm run lint
npm test                  # Vitest (tests/**/*.test.ts), brez baze in backenda
```
Strežnik kliče samo REST API backenda (`EVENTPRO_API_URL`, privzeto `http://localhost:3001`).
Novo orodje: shema v `src/schemas.ts` (zod), registracija v `src/tools.ts`, test v `tests/`;
ob novem endpointu posodobi tudi vir `eventpro://docs/api` v `src/resources.ts`.

### Frontend (`cd frontend`)
```bash
npm ci
npm run dev               # Vite, http://localhost:5173
npm run lint              # ESLint
npm test                  # Vitest (src/**/*.test.ts)
npm run test:coverage
npm run build             # tsc -b && vite build
```
API URL se bere iz `VITE_API_URL` (privzeto v razvoju `http://localhost:3001`).

## Struktura projekta

```
backend/
  src/server.ts           # Express app, registracija rout pod /api/*
  src/routes/*.routes.ts  # REST endpointi po domenah (auth, conference, talk, schedule,
                          #   reservation, profile, statistics)
  src/middleware/         # requireAuth (JWT Bearer), AuthRequest
  src/lib/                # prisma klient, auth (JWT, argon2), scheduling, uploads
  prisma/schema.prisma    # podatkovni model
  prisma/migrations/      # zgodovina migracij
  tests/                  # Vitest testi backenda
frontend/
  src/pages/              # strani (PascalCase.tsx + istoimenski .css)
  src/components/         # ponovno uporabne komponente
  src/context/            # AuthContext
  src/services/           # klici API-ja in tipi (api.ts, conferences.ts, ...) + *.test.ts
mcp-server/               # MCP strežnik (tools + resources) nad backend API-jem
docs/                     # projektna dokumentacija (slovensko)
.github/workflows/ci-cd.yml  # CI: lint -> test -> build -> deploy (GitHub Pages)
```
Ne urejaj generiranih map: `dist/`, `coverage/`, `node_modules/`, `uploads/`.

## Dokumentacija – kdaj jo prebrati

- `docs/05-uporabniske-zgodbe.md` – uporabniške zgodbe US-01 … US-07 in pogoji
  sprejemljivosti. **Preberi pred implementacijo ali spremembo funkcionalnosti.**
- `docs/03-podatkovni-model.md` – entitete in relacije. Preberi pred spremembo modela ali poizvedb.
- `docs/04-arhitektura-in-tehnoloski-sklad.md` in `docs/adr/` – arhitekturne odločitve
  (React+TS, Express REST, PostgreSQL, Prisma, avtentikacija, transakcije pri rezervacijah,
  Docker Compose, CI). **Preberi ustrezen ADR, preden menjaš knjižnico, vzorec ali arhitekturo.**
  Nova arhitekturna odločitev = nov ADR po `docs/adr/adr-template.md`.
- `docs/02-funkcionalnosti-in-obseg.md` – kaj je v obsegu MVP in kaj ni.
- `docs/06-wireframes.md`, `docs/wireframes/*.svg` – pred delom na UI.
- `docs/specs/<nnn>-<funkcionalnost>/` – specifikacije, plani in naloge za nove funkcionalnosti.

## Pred pisanjem nove funkcionalnosti

- **Najprej preveri, ali je funkcionalnost (ali njen del) že implementirana.** Dokumentacija
  (`docs/05-…`) ne pove, kaj je že v kodi; del zgodbe lahko že obstaja v backendu ali frontendu.
- Obstoječe končne točke za statistiko so v `backend/src/routes/statistics.routes.ts` (US-07);
  razširi jih, ne podvajaj.
- Preveri z iskanjem po kodi (ključne besede, endpointi v `backend/src/routes/`, strani v
  `frontend/src/pages/`, servisi v `frontend/src/services/`) in po `docs/specs/`.
- V `spec.md` ali opisu naloge zapiši, kaj že obstaja, kaj manjka in kaj boš spremenil.
  Ne piši podvojene logike; obstoječo razširi ali preoblikuj.
- Če je zgodba v celoti že implementirana, ustavi se in to sporoči uporabniku, namesto da jo
  ponovno implementiraš.

## Specifikacijski tok (nove funkcionalnosti)

1. `docs/specs/<nnn>-<ime>/spec.md` – kaj že obstaja, kaj manjka, zahteve, sprejemni kriteriji (vzorec: `001-…`).
2. `plan.md` – tehnični načrt (datoteke, funkcije, tveganja). Če za naslednji korak potrebuješ
   zaščiteno datoteko (shema, `package.json`, konfiguracija), to zapiši v načrt in vprašaj.
3. `tasks.md` – naloge s checkboxi; med delom jih odkljukaj.
4. Implementacija s testi. Agregacije in izračune (štetje po dnevih, deleži, razvrščanje) izloči v čiste
   funkcije (`backend/src/lib/`, `frontend/src/services/`) in jih testiraj; route handler samo bere iz Prisme.
5. Grafi: brez nove knjižnice (zahteva spremembo `package.json`); uporabi lasten SVG/CSS (`frontend/src/components/BarChart.tsx`).
6. Datumi v API-ju so v UTC (`YYYY-MM-DD`); to zapiši v spec. Analitični odgovori vsebujejo samo agregate,
   nikoli osebnih podatkov (ime, e-pošta, ID uporabnika).

## Konvencije kodiranja

- TypeScript povsod, ES moduli (`"type": "module"`). V backendu lokalni importi s
  končnico `.js` (npr. `import { prisma } from "../lib/prisma.js"`).
- Slog: dvojni narekovaji, podpičja, 2 presledka. Upoštevaj obstoječ ESLint config; ne
  izklapljaj pravil brez razloga.
- Poimenovanje:
  - spremenljivke in funkcije `camelCase`, tipi/vmesniki/komponente `PascalCase`;
  - backend datoteke `<domena>.routes.ts`, `<ime>.middleware.ts`, pomožne v `lib/` (`camelCase.ts`);
  - React strani/komponente `PascalCase.tsx` (+ `PascalCase.css`);
  - testi `*.test.ts` (frontend ob kodi, backend v `tests/`);
  - Prisma modeli `PascalCase`, enumi `UPPER_CASE` (npr. `ORGANIZER`, `PUBLISHED`).
- Backend: vhod validiraj z `zod`; zaščitene rute uporabljajo `requireAuth` in preverijo vlogo;
  napake vračaj kot JSON `{ message: "..." }` s pravilno HTTP kodo; dostop do baze samo prek
  `prisma` iz `src/lib/prisma.ts`; operacije nad kapaciteto/rezervacijami v transakciji (ADR 0006).
- Frontend: klici API-ja samo prek `src/services/*`, nikoli hardkodiran `localhost` v komponentah.
- Kodo, imena in sporočila API-ja piši v angleščini; dokumentacijo v `docs/` v slovenščini.
- Za novo poslovno logiko dodaj teste (čiste funkcije izloči v `lib/` oz. `services/`).

## Pravila pred oddajo spremembe

1. V vsaki spremenjeni podmapi (`backend/`, `frontend/`) **sam** zaženi `npm run lint` in
   `npm test` (ukazi zgoraj) in preberi izhod. Ne zanašaj se samo na lint hook.
2. Če si spreminjal tipe ali build konfiguracijo, zaženi še `npm run build`.
3. Sprememba ni končana, dokler lint in testi ne gredo skozi. Ne briši ali preskakuj
   testov (`.skip`, `.only`), da bi dosegel zelen rezultat.
4. Delo poteka po GitHub Flow: ločena veja (`feat/...`, `fix/...`, `docs/...`), PR v `main`.
   Ne pushaj neposredno na `main`.

## Ne spreminjaj brez izrecne potrditve uporabnika

- `backend/prisma/migrations/` – obstoječih migracij nikoli ne urejaj ali briši; nova migracija
  ali sprememba `schema.prisma` samo po potrditvi. Ne poganjaj `prisma migrate reset`,
  `prisma db push --force-reset` ali drugih ukazov, ki brišejo podatke.
- `.github/workflows/` – CI/CD cevovod in deploy.
- Okoljske konfiguracije in skrivnosti: `.env*`, `compose.yaml`, `prisma.config.ts`,
  `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `eslint.config.js`.
  Datotek `.env` nikoli ne beri na glas, ne kopiraj vrednosti in jih ne commitaj.
- `package.json` odvisnosti in `package-lock.json` (dodajanje/posodabljanje paketov).
- `docs/adr/` obstoječi ADR-ji (nov ADR lahko predlagaš).
- `README.md` in `.gitignore`.

## Senzorji in varnostne omejitve (Claude Code)

Nastavljeno v `.claude/settings.json`; skripte v `.claude/hooks/`.

- **Lint hook (PostToolUse, `lint-changed-file.mjs`):** po vsakem `Edit`/`Write` datoteke
  `.ts/.tsx/.js` v `frontend/` ali `backend/` zažene `eslint --fix` samo na tej datoteki.
  Če ostanejo napake, jih vrne agentu (exit 2) – popravi jih takoj.
- **Varovalka ukazov (PreToolUse, `guard-bash.mjs`):** blokira `rm -rf`, `git push --force`,
  `git reset --hard`, `git clean -f`, push neposredno na `main`, `prisma migrate reset` /
  `--force-reset`, brisanje Docker volumnov, vsak ukaz, ki omenja `.env`, zasebne ključe
  (`*.pem`, `*.key`, `id_rsa`) ali izpisuje okoljske spremenljivke.
- **Dovoljenja (`permissions`):**
  - `allow` – lint, testi, build, `npm ci`, `prisma generate`, branje gita, `git add/commit`, nove veje.
  - `ask` – `git push`, `npm install/uninstall`, `prisma migrate`/`db push`, `docker`, urejanje
    migracij, `schema.prisma`, `.github/`, `compose.yaml`, `package*.json`, konfiguracij orodij,
    obstoječih ADR-jev in `.claude/` nastavitev.
  - `deny` – branje/urejanje `.env*`, `*.pem`, `*.key`, `~/.ssh`; `rm -rf`, `git push --force`,
    `git reset --hard`, `git clean`, `prisma migrate reset`, `printenv`, `curl`, `wget`.
- Omejitev ne obhajaj (npr. z drugim ukazom ali skripto). Če je blokirana akcija res potrebna,
  ustavi se in prosi uporabnika, naj jo izvede ali izrecno potrdi.

## MCP strežniki (`.mcp.json`)

- **postgres** – samo branje (read-only transakcije) lokalne baze iz `compose.yaml`. Uporabi ga
  za pregled sheme in podatkov pri razvoju/razhroščevanju, namesto da bi bral `.env`.
  Povezava iz okoljske spremenljivke `EVENTPRO_MCP_DATABASE_URL`. Pisanje v bazo samo prek kode/Prisme.
- **github** – issueji, PR-ji, CI statusi repozitorija. Token iz `GITHUB_PERSONAL_ACCESS_TOKEN`.
  Ustvarjanje/komentiranje PR-jev in issuejev samo po potrditvi uporabnika.
- **eventpro** – lasten MCP strežnik (`mcp-server/`, orodja nad REST API-jem backenda). Prijavi se z ločenim
  računom agenta iz `EVENTPRO_AGENT_EMAIL` / `EVENTPRO_AGENT_PASSWORD`; zahteva `npm run build` v `mcp-server/`
  in tekoč backend. Za brisanje ali spreminjanje podatkov ga ne uporabljaj brez potrditve uporabnika.
- Tokenov in gesel nikoli ne zapisuj v `.mcp.json` ali drugo datoteko v repozitoriju.

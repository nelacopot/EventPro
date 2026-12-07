# Načrt 001 – Iskanje in filtriranje dogodkov (US-08)

Povezano: [spec.md](spec.md). Ni nove arhitekturne odločitve, zato ni novega ADR-ja.

## Pristop

Filtriranje poteka na odjemalcu nad že naloženimi podatki. Poslovna logika se izloči v čisti modul `frontend/src/services/filters.ts` (brez React/DOM odvisnosti), da jo je mogoče testirati z Vitestom (`src/**/*.test.ts`). Strani samo hranijo stanje filtrov in kličejo čiste funkcije.

## Spremembe

### Nova datoteka `frontend/src/services/filters.ts`

```ts
export function localDayKey(value: string): string;          // "YYYY-MM-DD" v lokalnem času

export interface ConferenceFilters {
  search: string;     // podniz naslova, brez razlikovanja velikosti črk
  location: string;   // "" = vse lokacije; sicer točno ujemanje
  date: string;       // "" = brez; sicer "YYYY-MM-DD"
  showPast: boolean;  // upošteva se samo, če date === ""
}
export function filterConferences<T extends { title; location; startsAt; endsAt }>(items: T[], filters: ConferenceFilters, now?: number): T[];
export function hasActiveConferenceFilters(f: ConferenceFilters): boolean;

export interface ProgramFilters { day: string; speakerId: string }   // "" = brez filtra
export function filterProgramTalks<T extends { startsAt; endsAt; speaker: { id } }>(talks: T[], f: ProgramFilters): T[];
export function programDayOptions(talks): string[];                  // enolični, urejeni dnevi
export function programSpeakerOptions(talks): { id: string; name: string }[]; // enolični, po imenu
export function hasActiveProgramFilters(f: ProgramFilters): boolean;
```

Odločitve:
- `filterConferences` ne razvršča (razvrščanje ostane v strani).
- Dogodek ustreza datumu, če `localDayKey(startsAt) <= date <= localDayKey(endsAt)` (leksikografska primerjava ISO dnevov je pravilna).
- `filterProgramTalks` izpusti predavanja brez `startsAt`/`endsAt`.
- Identiteta predavatelja je `speaker.id` (ime ni enolično).

### `frontend/src/pages/Conferences.tsx` (+ `Conferences.css`)

- Novo stanje `date`; iskanje po naslovu preko `filterConferences`; placeholder »Search by title...«.
- Dodan `<input type="date" aria-label="Filter by date">` v `explore-toolbar`.
- Gumb »Reset filters« (viden ob aktivnem filtru) in prazno stanje »No results found« z istim gumbom.
- Odstrani se obstoječe iskanje po opisu/organizatorju (ni v zgodbi).

### `frontend/src/pages/ConferenceProgram.tsx`

- Stanje `day`, `speakerId`; izbirnika »All days« / »All speakers«; `filterProgramTalks` pred grupiranjem po dnevih.
- Ločena sporočila: program res prazen (»Program coming soon«) proti filtri brez zadetkov (»No results found« + »Reset filters«).
- Števec sej v glavi prikazuje število razporejenih sej; ob filtru število zadetkov.

### Testi `frontend/src/services/filters.test.ts`

Pokritost vseh kriterijev: velikost črk, podniz, prazno iskanje, datum (začetni/končni/vmesni dan, zunaj), lokacija, kombinacija filtrov, showPast / date, program (dan, predavatelj, kombinacija, brez termina), možnosti izbirnikov, `hasActive*`.

## Tveganja

- Časovna cona: testi uporabljajo datume sredi dneva (npr. 12:00 lokalno), da so neodvisni od cone CI.
- Brez sprememb backenda, sheme, konfiguracije in odvisnosti, zato ni potrebna nobena potrditev iz AGENTS.md.

## Preverjanje

`cd frontend && npm run lint && npm test && npm run build`.

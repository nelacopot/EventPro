# Naloge 001 – Iskanje in filtriranje dogodkov (US-08)

Povezano: [spec.md](spec.md), [plan.md](plan.md).

- [x] **T1** Ustvari `frontend/src/services/filters.ts`: `localDayKey`, `filterConferences`, `hasActiveConferenceFilters` (Z1–Z5, Z10).
- [x] **T2** Dodaj v `filters.ts` še `filterProgramTalks`, `programDayOptions`, `programSpeakerOptions`, `hasActiveProgramFilters` (Z6–Z8, Z10).
- [x] **T3** Napiši `frontend/src/services/filters.test.ts` za vse funkcije (sprejemni kriteriji 1–3, logika kriterija 4).
- [x] **T4** `Conferences.tsx` + `Conferences.css`: filter po datumu, iskanje po naslovu prek `filterConferences`, »Reset filters«, prazno stanje »No results found« (Z1–Z5, Z9).
- [x] **T5** `ConferenceProgram.tsx`: izbirnika dan/predavatelj, `filterProgramTalks`, prazno stanje z ponastavitvijo (Z6–Z9).
- [x] **T6** Zaženi `npm run lint`, `npm test`, `npm run build` v `frontend/` in popravi napake.

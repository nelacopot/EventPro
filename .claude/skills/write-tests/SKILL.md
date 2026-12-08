---
name: write-tests
description: Use when writing or updating Vitest unit tests in EventPro (backend tests/*.test.ts or frontend src/**/*.test.ts), when adding business logic that needs tests, or when a test fails. Triggers - "write tests", "napiši teste", "add test", "coverage", after extracting logic into backend/src/lib or frontend/src/services.
---

# Pisanje testov po konvencijah EventPro

Projekt uporablja **Vitest** (brez baze, brez brskalnika). Testiramo **čiste funkcije**;
Prisma, Express in `fetch` ne kličemo zares.

## 1. Kje so testi
| Del | Lokacija testa | Vključeno v konfiguraciji |
|---|---|---|
| Backend | `backend/tests/<modul>.test.ts` | `tests/**/*.test.ts` |
| Frontend | ob kodi: `frontend/src/services/<modul>.test.ts` | `src/**/*.test.ts` |

Pokritost meri samo datoteke iz `coverage.include` v `vitest.config.ts`
(backend: `src/lib/scheduling.ts`, nove `lib/` datoteke niso vključene; frontend: `src/services/api.ts`, `conferences.ts`).
Če želiš pokritost za novo datoteko, **predlagaj** spremembo `vitest.config.ts` in počakaj
na potrditev uporabnika (konfiguracija je zaščitena, glej AGENTS.md).

## 2. Pripravi kodo za testiranje
- Logiko iz route handlerja ali React komponente izloči v izvoženo čisto funkcijo
  (`backend/src/lib/*.ts`, `frontend/src/services/*.ts`): vhod → izhod, brez I/O.
- Datumi pridejo kot argument (ne kliči `new Date()` znotraj funkcije, ki jo testiraš).

## 3. Napiši teste (predloga: `templates/example.test.ts`)
- Uvoz: `import { describe, expect, it } from "vitest";`
  - backend: `import { fn } from "../src/lib/<modul>.js";` (končnica `.js`!)
  - frontend: `import { fn } from "./<modul>";`
- En `describe` na funkcijo (ime funkcije), `it("<kaj vrne/naredi> when <pogoj>")` v angleščini,
  sedanjik: `it("returns null when no avatar URL is provided")`.
- Ena trditev o enem vedenju na `it`. Brez `.only`, `.skip`, brez naključnih vrednosti.
- Za vsako funkcijo pokrij:
  1. običajen primer,
  2. robne vrednosti (0, prazen niz, meja kapacitete, enak začetek/konec),
  3. neveljaven vhod (negativno, `NaN`/neveljaven datum, `undefined`),
  4. vsaj en primer iz pogoja sprejemljivosti uporabniške zgodbe (`docs/05-uporabniske-zgodbe.md`),
     npr. "prevents double registration", "rejects overlapping talks in the same room".
- Primerjave: `toBe` za primitivne vrednosti, `toEqual` za objekte/tabele, `toThrow` za napake.
- Če res potrebuješ mock (npr. `import.meta.env`, `sessionStorage`), uporabi `vi.stubEnv` /
  `vi.stubGlobal` in jih ponastavi v `afterEach` (`vi.unstubAllEnvs()`, `vi.unstubAllGlobals()`).

## 4. Zaženi
```bash
cd backend  && npm test && npm run lint     # ali npm run test:coverage
cd frontend && npm test && npm run lint
```
Če test pade: najprej ugotovi, ali je napaka v kodi ali v testu. Testa ne prilagajaj
napačnemu vedenju kode. Preden test spremeniš ali izbrišeš, povej zakaj.

## 5. Poročaj
V povzetku/PR navedi: katere funkcije so testirane, število novih testov, ali gredo vsi skozi
in (če si zagnal) pokritost iz `npm run test:coverage`.

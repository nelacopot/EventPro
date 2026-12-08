# Specifikacija 002 – Napredna analitika dogodkov (US-12)

**Uporabniška zgodba:** US-12 (`docs/05-uporabniske-zgodbe.md`), funkcionalnost 12 iz `docs/02-funkcionalnosti-in-obseg.md`.
**Vloga:** Organizator.
**Obseg:** kasnejša faza (izven MVP), brez sprememb podatkovnega modela.

*Kot organizator želim videti grafe prijav in rezervacij, da lahko ocenim zanimanje za svoj dogodek.*

## Kaj že obstaja (US-07)

- `GET /api/statistics/conferences` in `GET /api/statistics/conferences/:id` (`backend/src/routes/statistics.routes.ts`):
  seznam organizatorjevih dogodkov, skupna zasedenost dogodka in tabela zasedenosti po predavanjih
  (rezervirano / kapaciteta, čakalni seznam). Preverjata vlogo ORGANIZER in lastništvo.
- Stran `ConferenceStatistics.tsx` (`/statistics`) s karticami, progress barom in tabelo (`frontend/src/services/statistics.ts`).

## Kaj manjka

- Število novih prijav (in rezervacij) po dnevih v izbranem obdobju.
- Grafična predstavitev zasedenosti predavanj (delež potrjenih rezervacij glede na kapaciteto).
- Seznam najbolj priljubljenih predavanj z določenim vrstnim redom.
- Izbira časovnega obdobja.

## Zahteve

- **Z1** Nova končna točka `GET /api/statistics/conferences/:id/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` (samo ORGANIZER, samo lastni dogodki).
- **Z2** Odgovor vsebuje `registrationsByDay` in `reservationsByDay`: za **vsak dan** v obdobju (vključno z obema mejama) eno vrstico `{ date, count }`; dnevi brez prijav imajo `count = 0`.
- **Z3** Dan se določa v UTC (`YYYY-MM-DD`). Če `from`/`to` nista podana, je obdobje zadnjih 30 dni do vključno danes.
- **Z4** Neveljavna oblika datuma, `from > to` ali obdobje daljše od 366 dni → `400 { message }`.
- **Z5** `occupancy`: za vsako sprejeto predavanje `{ id, title, capacity, reserved, occupancyPercent }`; `occupancyPercent = round(reserved / capacity * 100)`, 0 če je kapaciteta 0 (predavanje brez dodeljenega prostora). Zasedenost ni odvisna od izbranega obdobja.
- **Z6** `popularTalks`: ista predavanja, razvrščena po `reserved` padajoče, pri izenačenju po naslovu naraščajoče (brez razlikovanja velikosti črk, nato po `id` za stabilnost).
- **Z7** Odgovor ne vsebuje osebnih podatkov (ime, e-pošta, ID uporabnika); samo agregati in naslovi predavanj.
- **Z8** Frontend na strani Statistics prikaže: izbirnika »From« / »To«, stolpčni graf prijav po dnevih, stolpčni graf rezervacij po dnevih, graf zasedenosti po predavanjih (vodoravne vrstice z deležem) in seznam »Most popular talks« (prvih 10).
- **Z9** Grafi so dostopni: SVG/HTML z `role="img"` in `aria-label` oz. besedilnimi vrednostmi; prazno obdobje prikaže »No registrations in this period«.

## Sprejemni kriteriji (preslikava na US-12)

| # | Kriterij | Preverjanje |
|---|---|---|
| 1 | Prijave po dnevih v izbranem obdobju | Vitest: `countByDay`, `resolveRange` (Z2–Z4) |
| 2 | Graf zasedenosti = delež potrjenih rezervacij / kapaciteta | Vitest: `occupancyPercent`; ročni test UI |
| 3 | Priljubljena predavanja po rezervacijah, pri izenačenju po naslovu | Vitest: `rankTalksByPopularity` |
| 4 | Samo dogodki izbranega organizatorja, brez osebnih podatkov | Koda: poizvedba `organizerId = userId` + `select` samo `createdAt`/agregati; Vitest: oblika odgovora ne vsebuje uporabniških polj (pregled kode, ročni test 403/404) |

## Izven obsega

- Sprememba sheme / migracije, nove odvisnosti (grafične knjižnice).
- Izvoz poročil (US-15), analitika ocen (US-14).
- Časovne cone po meri organizatorja (dnevi so UTC).

## Predpostavke

- »Potrjena rezervacija« = vrstica `TalkReservation` (čakalni seznam je ločena tabela).
- »Novo prijavo« predstavlja `ConferenceRegistration.createdAt`, »novo rezervacijo« `TalkReservation.createdAt`.

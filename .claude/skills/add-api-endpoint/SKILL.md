---
name: add-api-endpoint
description: Use when adding or changing a REST endpoint in the EventPro backend (Express + Prisma + zod) and wiring it to the frontend service layer. Triggers - "add endpoint", "new API route", "nova končna točka", a user story that needs new data from /api/*.
---

# Dodajanje nove API končne točke (EventPro)

Sledi vrstnemu redu. Vsak korak preveri, preden greš na naslednjega.

## 1. Razumi zahtevo
- Poišči uporabniško zgodbo v `docs/05-uporabniske-zgodbe.md` (ali spec v `docs/specs/`) in
  zapiši pogoje sprejemljivosti, ki jih endpoint pokriva.
- Preveri model v `backend/prisma/schema.prisma` in `docs/03-podatkovni-model.md`.
  Če endpoint zahteva **spremembo sheme ali migracijo, se ustavi in vprašaj uporabnika**.
- Če endpoint spreminja kapaciteto, rezervacije ali čakalni seznam, preberi
  `docs/adr/0006-rezervacije-transakcije.md` (uporabi `prisma.$transaction`).

## 2. Izberi datoteko rute
- Obstoječa domena → dodaj v `backend/src/routes/<domena>.routes.ts`
  (auth, conference, talk, schedule, reservation, profile, statistics).
- Nova domena → ustvari `backend/src/routes/<domena>.routes.ts` po predlogi
  `templates/route.template.ts` in jo registriraj v `backend/src/server.ts`:
  `app.use("/api/<domena>", <domena>Routes);`

## 3. Implementiraj handler (obvezni vzorec)
1. Komentar nad handlerjem: `/* METHOD /api/<pot> \n * <Vloga>: kaj počne. */`
2. Validacija vhoda z `zod` (`safeParse`) za `req.params`, `req.query`, `req.body`.
   Neveljaven vhod → `400 { message }`. ID-ji so UUID (`z.string().uuid()`).
3. Zaščitena ruta: `requireAuth` + `AuthRequest`; vlogo preveri prek `getUser(req)`
   (`ORGANIZER` | `SPEAKER` | `ATTENDEE`) → `403`. Lastništvo vira (npr.
   `conference.organizerId === user.id`) → `403`/`404`.
4. Ne obstaja → `404`. Konflikt (podvojena prijava, polna kapaciteta, časovni konflikt) → `409`.
5. Uspeh: `200` (branje/posodobitev), `201` (ustvarjanje), `204` (brisanje).
6. Vse v `try { ... } catch (error) { handleError(res, error); }` → `500`.
7. V `select`/`include` vrni samo potrebna polja. **Nikoli** ne vračaj `passwordHash`.
8. Lokalni importi s končnico `.js`. Sporočila napak v angleščini.
9. Netrivialno logiko (izračuni, preverjanje konfliktov, kapacitete) izloči v čisto funkcijo v
   `backend/src/lib/<ime>.ts`, da jo lahko testiraš brez baze.

### Analitične / agregacijske končne točke
- Prisma naj vrne samo potrebne stolpce (npr. `select: { createdAt: true }`), štetje po dnevih pa
  naj naredi čista funkcija v `lib/` (primer: `backend/src/lib/analytics.ts`).
- Obdobje (`from`/`to`) validiraj (oblika, `from <= to`, zgornja meja) in dokumentiraj časovno cono (UTC).
- Odgovor brez osebnih podatkov; poizvedba vedno omejena z `organizerId` prijavljenega uporabnika.
- Opomba: nekatere obstoječe rute (npr. `statistics.routes.ts`) uporabljajo inline preverjanje vloge
  namesto `getUser`/`handleError`; ob razširitvi sledi vzorcu datoteke, ki jo urejaš.

## 4. Poveži frontend
- V `frontend/src/services/<domena>.ts` dodaj tipiziran klic (vzorec v `talks.ts`):
  URL iz `API_URL`, token iz `sessionStorage` (`eventpro_token`) v glavi
  `Authorization: Bearer ...`, ob `!response.ok` vrži `Error` s `message` iz odgovora.
- Dodaj/posodobi TypeScript vmesnik za odgovor. Komponente kličejo samo servis.

## 5. Testi in preverjanje
- Za izločene čiste funkcije uporabi skill `write-tests`.
- Ročno preveri endpoint (backend `npm run dev`), npr.:
  `curl -i -H "Authorization: Bearer <token>" http://localhost:3001/api/<pot>`
  in preveri vsaj: uspeh, 400, 401/403, 404.
- V `backend/` in `frontend/` zaženi `npm run lint`, `npm test`, `npm run build`.

## Kontrolni seznam (oddaj v povzetku/PR)
- [ ] zod validacija vseh vhodov
- [ ] avtentikacija + preverjanje vloge in lastništva
- [ ] pravilne HTTP kode (400/401/403/404/409/500)
- [ ] transakcija pri kapacitetah/rezervacijah
- [ ] frontend servis + tipi
- [ ] testi za logiko v `lib/`
- [ ] lint, testi in build gredo skozi

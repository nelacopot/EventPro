# Specifikacija 001 – Iskanje in filtriranje dogodkov (US-08)

**Uporabniška zgodba:** US-08 (`docs/05-uporabniske-zgodbe.md`), funkcionalnost 8 iz `docs/02-funkcionalnosti-in-obseg.md`.
**Vloga:** Udeleženec (iskanje in filtriranje je javno, tudi neprijavljen uporabnik ga vidi).
**Obseg:** kasnejša faza (izven MVP), vendar brez sprememb podatkovnega modela.

*Kot udeleženec želim iskati dogodke in filtrirati predavanja, da hitreje najdem vsebine, ki me zanimajo.*

## Zahteve

### Seznam dogodkov (stran `Explore Conferences`)

- **Z1** Iskalno polje išče samo po naslovu objavljenih dogodkov; primerjava ne razlikuje velikih in malih črk. Prazen niz ne filtrira.
- **Z2** Filter po datumu (`<input type="date">`) prikaže dogodke, ki potekajo na izbrani dan, tj. izbrani dan je med začetnim in končnim datumom dogodka (vključno z obema), po lokalnem času uporabnika.
- **Z3** Filter po lokaciji prikaže samo dogodke z izbrano lokacijo (izbira iz seznama lokacij objavljenih dogodkov).
- **Z4** Hkratni filtri (naslov, datum, lokacija) se uporabijo skupaj (logični IN).
- **Z5** Če je izbran datum, se pretekli dogodki ne skrijejo samodejno (uporabnik izrecno išče ta dan); sicer ostane obstoječe pravilo »Show past conferences«.

### Program dogodka (stran `Conference Program`)

- **Z6** Program je mogoče filtrirati po dnevu (izbira med dnevi, v katerih so razporejena predavanja) in po predavatelju (izbira med predavatelji razporejenih predavanj).
- **Z7** Hkratna filtra dan + predavatelj se uporabita skupaj.
- **Z8** Možnosti v izbirnikih izhajajo samo iz razporejenih predavanj (predavanja brez termina se ne prikažejo).

### Brez zadetkov

- **Z9** Če noben dogodek (oz. predavanje) ne ustreza filtrom, se prikaže sporočilo »No results found« (slovensko »Ni zadetkov«) in gumb »Reset filters«, ki počisti vse filtre in vrne prvotni seznam.
- **Z10** Gumb »Reset filters« je viden samo, ko je vsaj en filter aktiven.

## Sprejemni kriteriji (preslikava na US-08)

| # | Kriterij | Preverjanje |
|---|---|---|
| 1 | Iskanje po naslovu vrne dogodke, katerih naslov vsebuje besedilo, ne glede na velikost črk | Vitest: `filterConferences` |
| 2 | Filter po datumu vrne dogodke na izbrani datum; filter po lokaciji vrne dogodke z izbrano lokacijo | Vitest: `filterConferences` (vključno z robnimi dnevi in večdnevnimi dogodki) |
| 3 | Program je filtriran po dnevu in predavatelju; hkratna filtra se uporabita skupaj | Vitest: `filterProgramTalks` |
| 4 | Brez zadetkov: »Ni zadetkov« + ponastavitev filtrov | Ročni test v UI; čista logika `hasActiveFilters` v Vitestu |

## Izven obsega

- Spremembe backend API-ja (`GET /api/conferences` že podpira `search`, `location`, `from`, `to`; frontend ga zaenkrat ne uporablja, ker se seznam objavljenih dogodkov naloži v celoti in filtrira lokalno).
- Spremembe podatkovnega modela ali migracije.
- Iskanje po opisu, organizatorju ali predavanju (zgodba zahteva samo naslov).
- Shranjevanje filtrov v URL.

## Predpostavke

- Seznam objavljenih dogodkov je dovolj majhen za filtriranje na odjemalcu.
- Dan se določa po lokalni časovni coni brskalnika (enako kot že obstoječe grupiranje programa po dnevih).

# EventPro MCP strežnik

MCP strežnik (TypeScript, uradni `@modelcontextprotocol/sdk`, transport stdio), prek katerega lahko
kodirni agent uporablja EventPro. Strežnik teče lokalno in kliče obstoječi REST API backenda (`/api/*`);
do baze nima neposrednega dostopa.

## Orodja

| Orodje | Tip | Vloga | Opis |
|---|---|---|---|
| `login` | pisanje (seja) | vse | Prijava z e-pošto in geslom; žeton ostane samo v pomnilniku strežnika. |
| `list_conferences` | branje | javno | Objavljeni dogodki; filtri `search`, `location`, `from`, `to`. |
| `get_conference` | branje | javno | Podrobnosti dogodka s sprejetimi predavanji. |
| `get_conference_statistics` | branje | ORGANIZER (lastnik) | Zasedenost dogodka in predavanj. |
| `create_conference` | pisanje | ORGANIZER | Ustvari osnutek (DRAFT) dogodka. |
| `submit_talk_proposal` | pisanje | SPEAKER | Odda predlog predavanja (PENDING). |
| `register_for_conference` | pisanje | ATTENDEE | Prijava prijavljenega uporabnika na dogodek. |

Vhod vsakega orodja je validiran z `zod` (UUID-ji, dolžine, ISO 8601 datumi, `endsAt > startsAt`);
neveljaven vhod vrne napako, ne da bi poklical API. Napake API-ja se vrnejo kot `isError` z njegovim sporočilom.

## Viri (resources)

- `eventpro://docs/data-model` – entitete, relacije in poslovna pravila.
- `eventpro://docs/api` – kateri endpoint in katero vlogo uporablja posamezno orodje.

## Zagon

```bash
cd mcp-server
npm ci
npm run build
npm test && npm run lint
```

Okoljske spremenljivke (nobena ni obvezna):

| Spremenljivka | Privzeto | Pomen |
|---|---|---|
| `EVENTPRO_API_URL` | `http://localhost:3001` | Naslov backenda. |
| `EVENTPRO_TOKEN` | – | Že pridobljen JWT; alternativa orodju `login`. |

Backend mora teči (`cd backend && npm run dev`). Gesel in žetonov ne zapisuj v repozitorij.

## Povezava s Claude Code

Brez skrivnosti v datoteki (po potrditvi dodaj v `.mcp.json` ali zaženi lokalno):

```bash
claude mcp add eventpro -- node mcp-server/dist/index.js
```

Za pregled in ročni preizkus: `npx @modelcontextprotocol/inspector node mcp-server/dist/index.js`.

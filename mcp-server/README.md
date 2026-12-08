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
npm run build             # tsc -> dist/
npm run lint && npm test  # testi ne potrebujejo backenda ali baze
```

Backend mora teči (`docker compose up -d database`, nato `cd backend && npm run dev`).
Strežnik komunicira prek stdio; zaganja ga agent (npr. Claude Code), ročno ga ni treba zagnati.

## Poverilnice agenta

Strežnik se v backend prijavi z **ločenim uporabniškim računom agenta** prek obstoječega `POST /api/auth/login`.
Poverilnice bere iz okoljskih spremenljivk; v repozitoriju jih ni (`.mcp.json` vsebuje samo reference `${...}`).

1. Ustvari račun agenta v aplikaciji (Register) z vlogo, ki jo agent potrebuje. ORGANIZER omogoča
   `create_conference` in `get_conference_statistics`; za `submit_talk_proposal` oz.
   `register_for_conference` potrebuje račun SPEAKER oz. ATTENDEE (zamenjaš ga z orodjem `login`).
   Uporabi močno, naključno geslo in nikoli osebnega računa.
2. Nastavi spremenljivke v okolju, iz katerega zaženeš agenta (npr. uporabniške spremenljivke Windows
   ali `export` v lupini):

| Spremenljivka | Privzeto | Pomen |
|---|---|---|
| `EVENTPRO_AGENT_EMAIL` | – | E-pošta računa agenta (v `.mcp.json` se preslika v `EVENTPRO_EMAIL`). |
| `EVENTPRO_AGENT_PASSWORD` | – | Geslo računa agenta (v `.mcp.json` se preslika v `EVENTPRO_PASSWORD`). |
| `EVENTPRO_API_URL` | `http://localhost:3001` | Naslov backenda. |
| `EVENTPRO_TOKEN` | – | Neobvezno: že pridobljen JWT namesto e-pošte in gesla. |

Strežnik se prijavi leno (ob prvem klicu, ki zahteva prijavo), žeton hrani samo v pomnilniku in se ob 401
(potek žetona) enkrat samodejno ponovno prijavi. Geslo se nikoli ne izpiše ali vrne v odgovoru orodja.

## Povezava z agentom

Strežnik je že v [`.mcp.json`](../.mcp.json) (projektni obseg):

```json
"eventpro": {
  "type": "stdio",
  "command": "node",
  "args": ["mcp-server/dist/index.js"],
  "env": {
    "EVENTPRO_API_URL": "${EVENTPRO_API_URL:-http://localhost:3001}",
    "EVENTPRO_EMAIL": "${EVENTPRO_AGENT_EMAIL}",
    "EVENTPRO_PASSWORD": "${EVENTPRO_AGENT_PASSWORD}"
  }
}
```

Če si strežnik dodala še z `claude mcp add eventpro -- node mcp-server/dist/index.js`, ima ta lokalni vnos
prednost pred `.mcp.json` in nima poverilnic; odstrani ga z `claude mcp remove eventpro`.
Ročni pregled orodij: `npx @modelcontextprotocol/inspector node mcp-server/dist/index.js`.

## Primer uporabe z agentom

Naloga, ki zahteva dva klica orodij (agent: Claude Code, `claude -p`, samo orodja `eventpro`):

> Use ONLY the eventpro MCP tools. 1) Create a draft conference titled 'MCP Demo Conference' in Ljubljana,
> capacity 50, from 2027-03-01T09:00:00Z to 2027-03-02T17:00:00Z. 2) Then fetch that conference's occupancy
> statistics. Finally answer: the new conference id, its status, and the registered/capacity numbers.

Dejanski potek (izpis agenta):

```
TOOL_CALL mcp__eventpro__create_conference {"title":"MCP Demo Conference","location":"Ljubljana","capacity":50,
                                            "startsAt":"2027-03-01T09:00:00Z","endsAt":"2027-03-02T17:00:00Z"}
  -> { "id": "2c1cf29d-966c-4db4-8873-7f3f50dfe3b6", "status": "DRAFT", ... }
TOOL_CALL mcp__eventpro__get_conference_statistics {"conferenceId":"2c1cf29d-966c-4db4-8873-7f3f50dfe3b6"}
  -> { "status": "DRAFT", "capacity": 50, "registered": 0, "available": 50, "occupancyPercent": 0, ... }
AGENT: The new conference "MCP Demo Conference" (Ljubljana) has the id 2c1cf29d-... Its status is DRAFT.
       Its occupancy statistics show 0 registered out of a capacity of 50, so all 50 seats are available.
```

Agent se ni klical `login`: strežnik se je prijavil sam z računom agenta. Drugo orodje je uporabilo
`id` iz odgovora prvega. Ustvarjen osnutek ostane v lokalni bazi (lahko ga izbrišeš v aplikaciji).

# Naloge 002 – Napredna analitika dogodkov (US-12)

Povezano: [spec.md](spec.md), [plan.md](plan.md).

- [x] **T1** `backend/src/lib/analytics.ts`: `dayKey`, `resolveRange`, `countByDay`, `occupancyPercent`, `rankTalksByPopularity` (Z2–Z6).
- [x] **T2** `backend/tests/analytics.test.ts` za vse funkcije iz T1.
- [x] **T3** `statistics.routes.ts`: `GET /conferences/:id/analytics` (Z1, Z7).
- [x] **T4** `frontend/src/services/statistics.ts`: tipi + `getConferenceAnalytics`.
- [x] **T5** `frontend/src/services/analytics.ts` + `analytics.test.ts`: `defaultRange`, `scaleBars`.
- [x] **T6** `frontend/src/components/BarChart.tsx` + CSS (Z9).
- [x] **T7** `ConferenceStatistics.tsx`: sekcija Analytics (Z8).
- [x] **T8** lint, test, build v `backend/` in `frontend/`.
- [x] **T9** Posodobi AGENTS.md / skille z ugotovitvami; PR opis.

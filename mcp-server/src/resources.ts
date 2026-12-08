export const DATA_MODEL_URI = "eventpro://docs/data-model";
export const API_REFERENCE_URI = "eventpro://docs/api";

export const DATA_MODEL_MARKDOWN = `# EventPro data model

EventPro organises conferences. Roles: ORGANIZER, SPEAKER, ATTENDEE (enum UserRole).

## Entities
- **User**: id (uuid), email (unique), firstName, lastName, role, optional avatarUrl/bio.
- **Conference**: id, title, description?, location, capacity (default 100), startsAt, endsAt, imageUrl?,
  status (DRAFT | PUBLISHED | ARCHIVED), organizerId -> User. Has rooms, talks, registrations.
- **Room**: id, name, capacity, conferenceId. Unique (conferenceId, name). Room capacity is the talk capacity.
- **Talk**: id, title, description, status (PENDING | ACCEPTED | REJECTED), speakerId -> User,
  conferenceId, roomId?, startsAt?, endsAt?. Only ACCEPTED talks appear in the public program.
  A talk is "scheduled" when it has a room and a time.
- **ConferenceRegistration**: userId + conferenceId (unique pair) - an attendee signed up to a conference.
- **TalkReservation**: userId + talkId (unique), seatNumber? (unique per talk), ticketToken, checkedInAt?.
  A reservation is a confirmed seat.
- **WaitlistEntry**: userId + talkId (unique), ordered by createdAt; promoted automatically when a seat frees up.

## Relationships
User(organizer) 1-N Conference; Conference 1-N Room / Talk / ConferenceRegistration;
User(speaker) 1-N Talk; Room 1-N Talk; Talk 1-N TalkReservation / WaitlistEntry; User 1-N registrations and reservations.

## Rules worth knowing
- A new conference is created as DRAFT and only the organizer sees it until it is published.
- Talk proposals can only be submitted by SPEAKERs to PUBLISHED conferences; the organizer accepts or rejects them.
- Attendees register for a conference first, then reserve seats on talks; seat counts are bounded by room capacity.
- Dates are ISO 8601; analytics days are UTC.
`;

export const API_REFERENCE_MARKDOWN = `# EventPro REST API (what the MCP tools call)

Base URL: EVENTPRO_API_URL (default http://localhost:3001). Errors are JSON \`{ "message": "..." }\`.
Protected routes need \`Authorization: Bearer <token>\`; the token comes from POST /api/auth/login. The MCP server logs in by itself with the agent account from EVENTPRO_EMAIL / EVENTPRO_PASSWORD.

| Tool | Method and path | Role |
|---|---|---|
| login | POST /api/auth/login | any |
| list_conferences | GET /api/conferences?search&location&from&to | public |
| get_conference | GET /api/conferences/:id | public |
| get_conference_statistics | GET /api/statistics/conferences/:id | ORGANIZER (own) |
| create_conference | POST /api/conferences | ORGANIZER |
| submit_talk_proposal | POST /api/talks | SPEAKER |
| register_for_conference | POST /api/conferences/:id/register | ATTENDEE |

Status codes: 400 invalid input, 401 not authenticated, 403 wrong role, 404 not found, 409 conflict (e.g. already registered, full).
`;

# Jhanvi Planner

A private personal planner and student hub for Grade 11 IB study, Yonsei UIC Economics targets, and the winter-break calendar.

The app stores schedule blocks, tasks, scores, commitments, and undo history in Postgres. Local development uses an embedded database. Google Calendar sync is optional and stays off until OAuth credentials are configured.

## Setup

```bash
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Google Calendar (optional)

Set these environment variables to enable calendar connect, pull, and push:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

Add the OAuth redirect URI `http://localhost:3000/api/google/callback` (or the matching production origin) in the Google Cloud console. The planner already works on the local calendar when these are unset.

Optional: set `DATABASE_URL` to use a hosted Postgres instance instead of the local embedded database.

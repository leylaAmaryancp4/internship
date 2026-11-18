# Pulse

Pulse collects academy feedback, keeps anonymous answers separate from participation, and turns reviewed themes into owned issues.

## Local setup

1. Create an empty PostgreSQL database named `pulse`.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env`. Set `DATABASE_URL`, a long `JWT_SECRET`, `ADMIN_EMAIL`, and an `ADMIN_PASSWORD` of at least 12 characters.
4. Apply the schema and create the first administrator:

```powershell
npm run db:setup
```

5. Start the app with `npm run dev` and open `http://localhost:3000`.
6. Optional: run `npm run worker` in a second terminal so scheduled surveys open, close, and send reminders without waiting for someone to load the dashboard.

The administrator creates every other account and group from People and Groups. Students only see surveys assigned to their groups.

## What you can do

- Draft a survey, choose groups, and publish it. Publishing creates one invitation per active student and refuses a survey with no audience.
- Students save a draft or submit once. Anonymous surveys store answers without a student id. Completion is tracked on a separate invitation so reminders can stop.
- Reminders go to students who have not submitted. The same student, survey, and stage cannot be sent twice.
- Staff can analyze written comments. Without `OPENAI_API_KEY`, Pulse groups words that actually appear in the comments. Themes stay suggestions until someone approves, merges, splits, or dismisses them.
- Trends compare questions that share a comparison key. A drop is flagged only when the groups match and both samples meet the survey threshold.
- Issues need an owner and a due date. Status changes are kept in the issue history.
- Reports and CSV exports leave out student names. Group and lecturer figures stay combined when any targeted group is smaller than the sample threshold.

Email is sent only when `SMTP_HOST` is set. Otherwise the same reminder is stored as an in-app notice.

## Checks

```powershell
npm test
npm run build
```

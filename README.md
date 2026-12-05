# Triage Lens — Codegeist 2026

A Forge app for Jira that turns an issue's context into a triage decision.
Category: **Apps for Software Teams**.

## What it does

Open any Jira issue → the **Triage Lens** panel shows:

1. A plain-language summary (status, priority, assignee, age, comment count).
2. Risk flags — STALE (>14 days untouched), BLOCKED (linked blocker),
   NO_ASSIGNEE, NO_DESCRIPTION, NO_DISCUSSION — with severity.
3. One suggested next action + a suggested owner (most frequent commenter).
4. Linked issues and the 3 most recent comments.

No LLM, no external service, no cost — all logic runs on Forge with the
Jira REST API.

## Project layout

```
triage-lens/
  manifest.yml            # jira:issuePanel (UI Kit) + resolver function
  package.json            # npm test / npm run lint
  src/
    index.js              # exports the resolver handler
    triage.js             # pure triage logic (unit-tested, no Forge deps)
    resolvers/index.js    # getTriage: fetch issue -> triage it
    frontend/index.jsx    # UI Kit 2 panel
  tests/triage.test.js    # 14 tests, run with: npm test
```

## Finish it (Sherdil's steps)

1. Free Atlassian account + developer site: https://go.atlassian.com/cloud-dev
2. Free Devpost account, register at https://codegeist2026.devpost.com/
3. In `triage-lens/`: `forge login` → `forge register` → `forge deploy` →
   `forge install` (or `forge install --demo-site`).
4. Record a < 5 min public YouTube demo showing the panel working.
5. Submit on Devpost before **23 Dec 2026, 01:00 AM PKT** (aim for 21 Dec).

Built for Codegeist 2026: https://codegeist2026.devpost.com/

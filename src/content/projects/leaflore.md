---
title: Leaf & Lore
date: 2026-09-01
summary: >-
  A reading tracker where the habit is the picture: every reading session grows a
  leaf, each book becomes a cluster of leaves, each month a tree, and your reading
  history a forest. It's a full-stack web app with a Java API and a PostgreSQL
  database.
status: in-progress
role: Solo developer, full stack
team: Solo
when: Sep 2026 – present
tools:
  - Java 21
  - Spring Boot
  - PostgreSQL
  - Flyway
  - Testcontainers
  - React
  - TypeScript
  - Vite
  - Docker
  - GitHub Actions
  - Claude Code
codeUrl: https://github.com/rDehipitiarachchi101/Leaf-Lore
stats:
  - value: '4'
    label: database tables, versioned with migrations
  - value: '11'
    label: REST endpoints so far
  - value: '67'
    label: automated backend tests
panelColor: '#b9c4a4'
screenshots:
  - src: /screenshots/leaflore/garden-light.webp
    card: true
    width: 1500
    height: 1000
    alt: Leaf & Lore reading log with the current book, a form for today's session, and a cluster of green leaves growing from twigs
    caption: 'The reading log, with sample data: each leaf is one reading session, and days under the goal grow smaller, paler leaves.'
  - src: /screenshots/leaflore/phone.webp
    card: true
    width: 600
    height: 1298
    alt: Leaf & Lore on a phone, showing the leaf cluster above a list of dated reading reflections
    caption: On a phone, with the reflections saved from each session.
  - src: /screenshots/leaflore/garden-dark.webp
    width: 1500
    height: 1000
    alt: The same Leaf & Lore reading log in its dark green theme
    caption: The dark theme.
  - src: /screenshots/leaflore/login.webp
    width: 1500
    height: 1000
    alt: Leaf & Lore login page with log in and sign up tabs and a link to a demo garden, over soft leaf shadows
    caption: Accounts, plus a demo garden that needs no sign-up.
story:
  - title: A habit you can see
    text: >-
      Most reading trackers are a list of books and a progress bar. In Leaf & Lore, you log
      a reading session with a short reflection, and a leaf grows. Shown here with sample
      data.
    points:
      - title: One leaf per session
        text: Meet your daily goal and the leaf is full and bright. Read less and it's smaller and paler.
      - title: A sunflower's spiral
        text: Leaves follow the golden angle, so they stay evenly spaced as the cluster grows.
    shots: [/screenshots/leaflore/garden-light.webp]
  - title: Old leaves never shrink
    text: >-
      Every session keeps a copy of that day's goal, set by the server, next to its pages
      and its reflection.
    points:
      - title: Why
        text: Raising my goal later shouldn't shrink leaves I already grew.
      - title: Trade-off
        text: The same number is stored many times.
    shots: [/screenshots/leaflore/phone.webp]
  - title: Accounts, and a demo without one
    text: >-
      Logins are stored in PostgreSQL, and the browser holds only a cookie, instead of a
      self-contained token. The demo garden needs no sign-up.
    points:
      - title: Why
        text: Access can be cut off right away. A token usually keeps working until it expires.
      - title: Trade-off
        text: Signed-in requests need a database lookup, and cookies need protection against forged requests (CSRF).
    shots: [/screenshots/leaflore/login.webp]
  - title: The same garden at night
    text: The dark theme keeps the textured leaves, the driftwood twigs and the blue glass cord.
    shots: [/screenshots/leaflore/garden-dark.webp]
# video: /videos/leaflore.mp4
---

## How it's built

| Part     | What it does                                                             |
| -------- | ------------------------------------------------------------------------ |
| Frontend | React and TypeScript. Sizes each leaf by pages read vs. that day's goal. |
| API      | Spring Boot on Java 21. Handles accounts, the current book and sessions. |
| Database | PostgreSQL, with every schema change versioned in Flyway.                |
| CI       | GitHub Actions checks the frontend and backend on every pull request.    |

**Status, December 2026:** logging, the leaf cluster, accounts and the demo work on my
machine. It isn't online yet, and new accounts can't add a book yet.

## Progress log

Newest first.

### Dec 6, 2026: Packaging for deployment (in progress)

Docker images for the site and the API, a production setup for one server, a database
backup script, and a switch that keeps sign-ups closed at launch.

### Dec 4, 2026: Privacy tests

Added tests that one reader can't see or change another reader's sessions.

### Dec 3, 2026: The spiral

Leaves now follow the golden-angle spiral seen in sunflower seeds, so they stay evenly
spaced as the cluster grows. A blue glass cord traces one arm of it.

### Dec 1, 2026: Accounts, a new look and CI

Sign-up, login, logout and a demo that needs no account. Textured leaves on driftwood
twigs, with light and dark themes. Changes now reach the main branch only through pull
requests that pass CI.

### Oct 2026: Data model and first working slice

Planned the tables and the API first. Then built one path end to end: log a session,
save it in PostgreSQL, read it back and draw its leaf.

### Aug 2026: Prototype

A browser-only version to try out the idea. I started over with a server so my reading
could sync across devices, and to get backend experience.

## More design decisions

### Store facts, compute pictures

- **Decision:** the database stores sessions, pages and reflections. Leaves and
  progress are calculated from those.
- **Why:** the picture can't disagree with the data.
- **Trade-off:** the cluster is recalculated each time the page loads.

### One current book, enforced by the database

- **Decision:** a partial unique index allows one "currently reading" book per reader.
- **Why:** it discourages book hopping, and a bug in the API can't break the rule.
- **Trade-off:** people who read several books at once have to pause the others.

### One small server

- **Decision:** run the site, the API and the database in Docker on one AWS server.
- **Why:** there's less to set up and pay for while the app is small.
- **Trade-off:** if that server goes down, so does everything. Nightly backups are
  planned to limit what could be lost.

## Testing and QA

**67 automated backend tests** run on every pull request, 59 of them against a real
PostgreSQL database in Docker (Testcontainers) instead of a mock. CI also lints, type-checks and
builds the frontend.

| Area     | What the tests check                                                                |
| -------- | ----------------------------------------------------------------------------------- |
| Sessions | Bad page counts, blank reflections and dates far from today are refused.            |
| Accounts | Sign-up, login and logout work. Short passwords and duplicate emails are refused.   |
| Security | Forged requests are blocked, and repeated failed logins are temporarily locked out. |
| Privacy  | One reader can't see or change another reader's sessions.                           |
| Launch   | With sign-ups closed, no new account can be created.                                |

### Bugs found and fixed

- **Couldn't log back in after logging out.** Logging out cleared the security token
  that the next login needed. The early tests used a shortcut and missed it. **Fix:**
  the app asks for a fresh token, and a new test follows the same steps as a browser.
- **The login cookie was missing two protections** (HttpOnly and SameSite). **Fix:**
  both are now set explicitly.
- **Perfectly horizontal lines disappeared.** The texture filter sized itself to each
  line's height, which was zero. **Fix:** the filter now uses a fixed area.

### Checked by hand

- Ran the packaged app locally with a temporary web server config: HTTPS redirect,
  demo login and logging a session.
- Backed up the database, deleted the data and restored it. The cloud upload step was
  simulated.

### Not covered yet

- There are no automated tests of how the frontend behaves.
- Anyone can edit the shared demo, so it needs protection before launch.

## What's next

1. Finish the deployment setup and put it online.
2. Let readers add their own books and change their goal.
3. Build the tree and forest views, the library, and reading insights.

## How I work

I decide what the product does, shape the data model and choose between design
options. I use Claude Code to write much of the code and tests and to explain the
trade-offs. This is my first project with its own server instead of a hosted backend.

## What I'd do differently

**Put it online sooner.** My Lean Tracker taught me that where an app runs shapes its
design, but I still built accounts before deciding where Leaf & Lore would live. Next
time I'd deploy the first working slice, then add features to something that's already
live.

---
title: Meal Quest
date: 2026-04-19
summary: >-
  An ambient nutrition coach that reads your calendar and texts you what to eat
  before you're hungry, wherever your day takes you. Sage, its AI coach, turns
  "flight at 4pm, dinner meeting at 8pm" into specific advice, and healthy habits
  become quests in a retro pixel-art game.
context: CBC Hackathon, Spring 2026
role: WhatsApp channel and the Sage AI coach
team: Team of 5
when: Apr 2026 (5 hours)
tools:
  - TypeScript
  - Next.js
  - Anthropic SDK (Claude Opus)
  - Twilio WhatsApp
  - Google Calendar API
  - Google Places API
  - Supabase
stats:
  - value: 5 h
    label: from idea to working demo
  - value: '5'
    label: people on the team
  - value: '3'
    label: layers from calendar to a specific meal
  - value: $25
    label: of Claude credits for the whole team
screenshots:
  - src: /screenshots/meal-quest/title.webp
    width: 1440
    height: 900
    alt: Meal Quest title screen with pixel-art lettering, a pixel character in a field and a Press Start button
    caption: The title screen.
  - src: /screenshots/meal-quest/choose-class.webp
    width: 1440
    height: 900
    alt: Character creation step where the user chooses a lifestyle class such as The Traveler or The Homebound
    caption: Choosing a lifestyle class, which picks the playbook the coach uses.
  - src: /screenshots/meal-quest/dashboard.webp
    card: true
    width: 1440
    height: 900
    alt: Dashboard with the character's stats, today's itinerary, active quests and a badge wall
    caption: The dashboard, with today's itinerary, active quests and badges.
  - src: /screenshots/meal-quest/sage-coach.webp
    width: 1280
    height: 340
    alt: 'Sage, the ambient coach, suggesting a grain bowl at Napa Farms Market in Terminal 2 before a flight boards'
    caption: Sage, the AI coach, planning the next meal around a flight.
  - src: /screenshots/meal-quest/mobile-dashboard.webp
    card: true
    width: 600
    height: 1298
    alt: Meal Quest dashboard on a phone
    caption: The same dashboard on a phone.
---

## The idea

Most nutrition apps ask you to log what you already ate. Meal Quest works the
other way around: it looks at your day ahead and tells you what to eat before
you're hungry. That matters most when your day is unpredictable. A traveler with a
flight, a dinner meeting and a late hotel check-in doesn't need a list of nearby
restaurants. They need "skip the pretzel, there's a grill near your gate."

## How it works

- **Three layers, from your calendar to a meal.** Google Calendar gives the shape
  of the day. Each event's location is sorted into a type of place (airport,
  hotel, dining hall, home), and that picks a playbook, like "at an airport, find
  real protein before boarding." Google Places then fills in the actual options
  nearby.
- **Sage, the AI coach.** Sage takes your profile, your schedule and where you are,
  and writes a specific, timed recommendation using Claude.
- **Quests instead of streaks.** Habits like drinking 6 cups of water or walking to
  the far gate become weekly quests that earn XP, badges and cosmetics. Nothing is
  punished for missing a day.
- **Ambient, not another app to open.** Nudges arrive on WhatsApp, and you can check
  off a quest by replying to the message.

## What I built

- **The WhatsApp channel.** I set up the Twilio WhatsApp sandbox and wrote the
  webhook that receives incoming messages, the sender for outgoing nudges, the
  handler for the Done / Later / Skip quick replies, and a "trigger nudge" button
  so we could send one live during the demo.
- **The Sage coach.** I helped write the TypeScript for Sage, which calls Claude
  Opus through the Anthropic SDK for the recommendations that need the most
  reasoning: combining a schedule, a place and a person's goals into one piece of
  advice. The whole team had $25 of Claude credits, so Opus, the most capable and
  most expensive model, was saved for those recommendations instead of every
  message.

## What I learned

- **Integrations are where hackathon time goes.** Webhooks, sandbox setup and
  message formats took longer than the logic. Getting a message to round-trip
  through WhatsApp early made everything after it easier to test.
- **Context beats cleverness.** The same model gives generic advice from "user is
  hungry" and specific, useful advice from "boards in 90 minutes, Terminal 2,
  trying to eat more protein." Most of the coach's quality came from the input we
  built for it.
- **Splitting the work cleanly matters.** With five people and 5 hours, the team
  plan gave each of us one area, so we could build in parallel without stepping on
  each other.

## What I'd do differently

I'd push my code to the team repository as I went, not at the end. My WhatsApp
work ran in the demo but never made it into the shared repo, so the code that shows
what I built is gone. Now I commit and push small pieces continuously, which also
makes them easier for teammates to review.

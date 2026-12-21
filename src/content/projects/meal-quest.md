---
title: Meal Quest
date: 2026-04-19
summary: >-
  An ambient nutrition coach that reads your calendar and texts you what to eat
  before you're hungry, wherever your day takes you. Sage, its AI coach, turns
  "flight at 4pm, dinner meeting at 8pm" into specific advice, and healthy habits
  become quests in a retro pixel-art game.
context: CBC Hackathon, Spring 2026
press:
  label: NBC News
  url: https://www.youtube.com/watch?v=I3NGtWZTGGg
role: WhatsApp channel and the Sage AI coach
team: Team of 5
when: Apr 2026 (3 hours)
tools:
  - TypeScript
  - Next.js
  - Anthropic SDK (Claude Opus)
  - Twilio WhatsApp
  - Google Calendar API
  - Google Places API
  - Supabase
stats:
  - value: 3 h
    label: from idea to working demo
  - value: '5'
    label: people on the team
  - value: '3'
    label: layers from calendar to a specific meal
  - value: $25
    label: of Claude credits for the whole team
panelColor: '#5d8064'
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

## What it does

Most nutrition apps ask you to log what you already ate. Meal Quest looks at your
day ahead instead. It reads your Google Calendar, works out where you'll be
(an airport, a hotel, a dining hall), finds real options nearby with Google
Places, and messages you on WhatsApp before you get hungry. Healthy habits become
weekly quests with XP and badges, and you can check one off by replying to the
message.

## My part

I built the WhatsApp side: the Twilio sandbox, the webhook for incoming messages,
outgoing nudges, the Done / Later / Skip replies, and a button to send a nudge live
during the demo. I also helped write the TypeScript for Sage, the coach that calls
Claude Opus to turn a schedule and a person's goals into one specific suggestion.
The team had $25 of Claude credits, so we only used Opus for those suggestions.

My WhatsApp code ran in the demo but never got pushed to the team repo, so it's
gone. Since then I push small commits as I go.

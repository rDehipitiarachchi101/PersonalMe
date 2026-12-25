---
title: ByteFight Tournament Agent
date: 2026-04-17
summary: >-
  An AI agent for Georgia Tech's ByteFight competition. It plans moves on an 8×8
  board with alpha-beta search under a strict time limit, while a Bayesian model
  tracks a hidden, moving rat from noisy sound and distance clues.
context: CS 3600 (Intro to AI), Georgia Tech, Spring 2026
role: Lead developer
team: Team of 2
when: Apr 2026
tools:
  - Python
  - NumPy
  - Alpha-beta search
  - Hidden Markov model
  - Claude
stats:
  - value: Top 40%
    label: final tournament placement
  - value: ~80%
    label: win rate vs. the course's reference bot
  - value: '64'
    label: squares tracked by the rat model
---

## The game

ByteFight is Georgia Tech's AI agent competition. In the Spring 2026 CS 3600
edition, two agents take turns on an 8×8 board, moving workers that paint and lay
carpet on squares to score points. A rat also moves around the board, hidden. Each
turn an agent hears a noise and gets a rough distance reading, and it can spend a
turn searching a square for bonus points. Every agent has a fixed time budget for
the whole game, so thinking longer on one move means less time for the rest.

## How it works

- **Planning moves.** The agent searches the game tree with alpha-beta pruning,
  which skips moves that can't change the outcome. It uses iterative deepening: it
  searches 2 moves ahead, then 3, and so on, and stops when that turn's share of
  the time budget runs out. The deepest finished search wins, so it never runs out
  of time mid-thought.
- **Scoring positions.** When the search stops, positions are scored by a weighted
  mix of the score so far, carpets ready to roll, long lines it could still paint,
  and room to move. A penalty stops the agent from walking back and forth.
- **Tracking the rat.** A hidden Markov model keeps a probability for every one of
  the 64 squares. Each turn it moves those probabilities through the rat's movement
  model, weighs them by how likely the noise and distance reading were from each
  square, and rules out squares where a search just missed.
- **Deciding when to search.** Searching costs a turn, so the agent only searches
  when the expected value of the most likely square clears a threshold, and never
  in the opening turns.

## How I built it

I wrote and tuned the agent; my teammate helped with testing and ideas. I used
Claude to iterate quickly. I tried Monte Carlo simulation, which plays random games
from each move and picks the one that turns out best, but my version kept losing and
I thought it was too slow for the time limit. I also tried expectimax, then settled
on iterative-deepening alpha-beta.

After that, the work was measuring. I ran the agent against our older versions and
against the course's reference bot, read where it lost, and adjusted the scoring
weights. One change was making it search the rat less often but more carefully.
Another was giving each move more time, because rushed decisions were losing
games. The final version beat the reference bot about 80% of the time.

## What I got wrong

Speed wasn't the whole problem with Monte Carlo. When I rebuilt the game for the demo
on this page, I found a bug in my old bot: it mixed up whose turn it was during its
simulated games. A new version without the bug wins about 4 out of 5 games against
my final agent, with the same time to think. You can run that matchup above.

## What I learned

- **A bad result can be a bug, not a bad method.** I gave up on Monte Carlo because
  my bot lost, and I blamed the time limit instead of checking its simulations.
- **Measure, don't guess.** My best changes came from replaying lost matches and
  comparing win rates, not from changes that seemed smart on paper.
- **Probability turns noise into a decision.** A single noisy reading is nearly
  useless, but combining many of them with a movement model narrows the rat down
  to a few squares, and expected value then says whether a search is worth a turn.

## What I'd do differently

I'd build an automatic match runner on day one: a script that plays hundreds of
games between versions and reports win rates. I tuned the weights by hand from a
handful of scrimmages. With a proper harness, every change would have come with a
real number, and I could have tuned the weights systematically instead of one at a
time.

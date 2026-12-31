# Design Principles

The durable decision rules for Manois, in priority order. When two principles
conflict, the earlier one wins. Agents: load this file before proposing options
on any tradeoff. Only Sokritha approves changes to this file.

## P1 — Learning comes first

**Rule:** When a useful feature does not teach system design, we do not build it.
**Because:** Manois is a game for learning. Tools for finished systems are another product.
**Example:** The page that drew Terraform code was built on 2026-12-31, and removed on the same day.

## P2 — Real before fun

**Rule:** When a true detail conflicts with an easier or funnier game, we keep the true detail, and find a fun way to show it.
**Because:** A developer must be able to use at work what the game taught.
**Example:** A cache does not help a database that is busy with writing, so the chapter fails with a cache alone.

## P3 — For developers who already work

**Rule:** When a beginner and a working developer need different things, we choose the working developer.
**Because:** They are the people that Manois is made for.
**Example:** A short path of ten easy chapters for beginners is not a priority.

## P4 — Every chapter, one after the other

**Rule:** When a feature would let players skip chapters faster, we do not build it. Chapters open one after the other. The small link "Open every chapter" stays, for people who ask for it.
**Because:** Each chapter goes on with the design of the one before, and what somebody thinks they know is often what they miss.
**Example:** "I know this already", a test to skip chapters, was rejected.

## P5 — Better before more

**Rule:** When we can choose between a new story and a better old one, we make the five stories better.
**Because:** There is enough to play. What is missing is people who finish it.
**Example:** A sixth big site waits.

## P6 — The player finds the answer

**Rule:** When a player is stuck, we give a hint first, and show the solution only when they ask for it.
**Because:** People remember what they found themselves.
**Example:** The text of a chapter never names the part that is missing.

## P7 — Simple words

**Rule:** When an exact word is hard to understand, we use a simple one, or explain it where it stands.
**Because:** Many players do not speak English as their first language. The system may be hard, but the English may not.
**Example:** "95% faster than" stands where other tools write "p95".

## Changelog

- 2027-01-01 — Initial set, agreed with Sokritha. P4 is his own addition to the draft. He decided to keep the link "Open every chapter".

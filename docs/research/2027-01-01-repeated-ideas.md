# Research: Fewer hints when an idea comes back

- **Date:** 2027-01-01
- **Verdict:** adapt
- **Ask from:** Claude, and Sokritha said to look into it
- **Outcome:** pending. Compare `/solution` and `/solved` of the repeated chapters on 2027-02-01.

## Claim

When a player meets an idea again, fewer hints make them remember it (P1, P6),
without making more people stop (G2).

## Principles check

It fits P1, P5 and P6. Taking hints away could leave a player stuck, and P6
says that a hint comes first.

## Goals check

It hardly touches G1, because nearly all repeats are outside of PineGo. The
risk is for the guardrail of G1: more people could open our solution.

## Cheapest falsifying check

Compare the start and the solution of all 108 chapters, and group them by the
idea that solves them. Reject if fewer than 20 chapters bring an idea back.

## Evidence

108 chapters. 22 ideas come back, in 65 chapters. 43 of these chapters are a
repeat, and 21 are the third or fourth time. 43 chapters have an idea of their
own. Inside PineGo, only 3 chapters repeat an idea. The groups were made by hand.

| Idea | Times | Chapters |
|---|---|---|
| Split the data over two databases | 4 | PineGo 26, NetKon 6, FriendBook 2, DopMe 9 |
| Load balancer and more copies | 4 | PineGo 5, NetKon 4, FriendBook 6, DopMe 5 |
| Keep a line open (real-time server) | 4 | PineGo 29, FriendBook 7, DopMe 11, LetterBox 5 |
| Your own AI server | 4 | PineGo 39, NetKon 16, FriendBook 15, DopMe 15 |
| A second building | 4 | PineGo 32, NetKon 9, FriendBook 13, DopMe 10 |
| A queue for slow work | 4 | PineGo 13, NetKon 13, DopMe 8, LetterBox 9 |
| Save it in a database | 4 | PineGo 3, NetKon 1, DopMe 2, LetterBox 4 |
| Cache | 4 | PineGo 8, PineGo 37, NetKon 10, FriendBook 3 |
| CDN | 3 | PineGo 7, NetKon 2, FriendBook 4 |
| The first server | 3 | PineGo 2, DopMe 1, LetterBox 1 |
| Stop waiting (circuit breaker) | 3 | PineGo 24, NetKon 8, FriendBook 9 |
| Limit at the gateway | 3 | PineGo 10, PineGo 28, NetKon 11 |
| Find the full part, and make it bigger | 3 | PineGo 33, NetKon 15, DopMe 12 |
| A bigger machine | 2 | PineGo 4, FriendBook 1 |
| Spare copies | 2 | PineGo 16, NetKon 5 |
| File storage | 2 | PineGo 1, LetterBox 8 |
| A worker for slow jobs | 2 | PineGo 12, PineGo 42 |
| Monitoring | 2 | PineGo 17, NetKon 12 |
| Careful releases | 2 | PineGo 19, FriendBook 16 |
| Backup | 2 | PineGo 21, NetKon 3 |
| Event stream | 2 | PineGo 27, NetKon 14 |
| Watch for strange behaviour | 2 | DopMe 14, LetterBox 16 |

## Verdict and next step

Adapt. Take no hint away. When a player has solved a chapter with the same idea
before, show one reminder in front of the hints: "You had this problem before,
in …. What helped there?" All old hints stay behind it. Built on 2027-01-01
in `src/content/again.ts`.

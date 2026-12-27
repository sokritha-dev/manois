# Architecture

```
src/engine    the simulation: no interface code, no dependencies
  sim.ts        events, machines, waiting lines, every part's behaviour
  catalog.ts    the 37 parts: settings, limits, explanations, prices, allowed connections
  diagnose.ts   turns numbers into advice
  loadtest.ts   finds the most traffic a design can handle
src/content   chapters, website features, ready-made designs and the isometric floor
src/state     the app state, the clock, progress and save codes
src/ui        React components, drawings and charts
src/shop      the website of the business. It gains one feature per chapter and reacts to the running system
src/landing   the front page, with two live scenes
```

Dependencies point one way: `ui → state → content → engine`.

## The simulation

Time jumps from event to event (`heap.ts`). An event is something like "this query finishes" or "this caller stops waiting".

**Machines.** Servers, workers and databases have slots and a waiting line. A request takes a slot, or waits, or is refused when the line is full. It keeps its slot while it waits for other parts. That one rule is why slow databases make servers look full.

**What a request does**

| Request | Path through a server |
| --- | --- |
| File | File storage if connected, otherwise the server answers |
| Read | Other services, then cache. On a miss: database, then store in the cache |
| Write | Other services, outside services, then queue if connected, otherwise database. Clears the cached item |
| Question | Another server with a model if connected. Otherwise cache, then facts from a vector database, then the first model that works |

**Details worth knowing**

- Arrivals are random (Poisson). Service times are log-normal, so there is always a slow tail.
- Popular items follow a Zipf distribution. The cache is a real LRU with expiry, so its hit rate is a result, not a setting. The CDN's hit rate is a setting.
- When a user gives up, the servers do not know, and finish the work anyway.
- Without a load balancer, callers only reach the first copy of a server.
- A dead server looks idle. Until the health check notices, "fewest busy" sends it extra traffic. This happens in real systems too.
- Two databases on one server split the items between them.
- DNS notices a dead place after 3 seconds, but visitors keep using the address they remember until its TTL runs out. Requests do not travel through DNS, so it only delays the first one.
- A circuit breaker opens when half of the last 20 calls fail, waits 5 seconds, then lets one request try.
- When the main database dies, a replica takes over after 5 seconds.

The same design and seed always give the same result. Challenges use a fixed seed, so a result can be repeated.

**Tools and news**

- Monitoring, backups and release pipelines point at the part they work on. Requests never travel on those roads.
- A part that is switched off comes back when a monitoring part watches it: after its alarm time plus 4 seconds. Things the story destroys cannot be repaired.
- Deleting the data also deletes it on the replicas. A backup brings it back in 4 seconds, without what was saved after the last copy. Those orders are counted as lost.
- A bad release answers with an error for its share of requests. It reaches everyone after 10 seconds, unless the pipeline goes back by itself, which takes 6.
- An event stream keeps one list for each reader. A queue keeps one list for all of its workers.
- People who watch a live map ask again every 3 seconds, unless they can reach a real-time server. One machine keeps 10,000 lines open.
- A function starts a new copy when no warm one is free. A copy stays warm for 15 seconds.

**The assistant**

- No model runs in the browser. An answer is a waiting time, a price and a chance to be wrong (`MODELS` in `catalog.ts`). Facts from a vector database lower that chance. All of these numbers are examples.
- A rented model costs money per question. The bill counts thirty busy hours a month at the measured rate.
- Mistakes are remembered too: a wrong answer in the cache stays wrong until it expires.
- Load balancers and gateways send questions to a server that can reach a model, and keep other requests away from servers that can only answer questions.
- When a model fails, the server asks the next one, in the order they were connected.
- An AI guard stops 99.5% of trick questions. One in ten of the rest works.

**Security**

- Attack requests take real slots and connections. They are never counted as users.
- A firewall stops a fixed share of each kind of attack (`FIREWALL` in `catalog.ts`). These numbers are assumptions, chosen to show that no setting is perfect.
- One in 2,000 guessed passwords is right, unless the server uses two-step sign-in.
- Without safe queries, every injection that reaches the database counts as a leak.
- Private parts refuse requests that come straight from users or attackers, also when DNS gave them the address. They cannot call an outside service without a NAT gateway.
- Without HTTPS on the first part that visitors reach, one in 400 requests shows a listener something useful.
- There are no working attack payloads anywhere in the code. An attack is only a label on a request.

**What is left out:** network bandwidth and failures, CPU and memory as separate limits, slow starts, database locks, and regions.

## The interface

`startClock` in `store.ts` moves the simulation forward each frame, within a time budget of 14 ms. If there is too much to calculate, simulated time runs slower. Results never change because of a slow computer.

The dots on connections show the rate of traffic and the share that fails. They are not single requests.

## Add a part

1. Add its kind to `types.ts`.
2. Describe it in `catalog.ts`. The parts list, settings, guide and connection rules read from there.
3. Give it behaviour in `Simulation.receive`.
4. Draw it in `PartArt.tsx`, using `Box` and `Cylinder`.
5. Add its headline number to `status.ts`, and test it in `tests/engine.test.ts`.

## Add a story

A story (`Tale` in `content/tales.ts`) has a company name, stages, chapters and party texts. `content/films.ts` is a small one to copy. Each story keeps its own progress: `state/progress.ts` puts its id before the storage keys. Its website is a component in `shop/`, chosen in `shop/Site.tsx`. On the front page, it gets one entry in `BIG_SITES` in `landing/Landing.tsx`, and its colours in `landing.css`. A chapter about something that really happened has a `year` and a `really` text with links. Only write what a source says, and say clearly what is a guess.

## Add a challenge

The story of the pineapple shop is the list `STORIES` in `content/challenges.ts`. Each entry has a stage, the income and customers it brings, and two functions. `enter` changes the design that solved the chapter before into the new problem, and `solve` turns that into our solution. Nothing is ever taken away: `content/growth.ts` drops only attackers and machines that the story switched off, and finds out which part of the player's own design does which job. `npm run test` plays every start and solution. Income and customers must grow from chapter to chapter. Add the new website feature in `content/site.ts`, explain new words in `content/words.ts`, and run `npm run find-designs` for the designs to compare with.

## How a failure is explained

Every failed request carries its exact cause, the part where it happened and what was asked for (`Failure` in `types.ts`). `diagnose.ts` counts them and turns them into reasons:

1. Mistakes in the drawing come first, such as a server without a database. Nothing else can be judged before they are solved.
2. A part that could not keep up is compared with what it can do: copies x slots / time per request. If it should have been fast enough, the reason is the part that holds its slots the longest (calls a second x time per call).
3. In a chapter, every missed goal must have a reason. `tests/explain.test.ts` removes parts from every solution, one at a time, and checks this. `ALL=1 npx vitest run tests/explain.test.ts` tries every single part.

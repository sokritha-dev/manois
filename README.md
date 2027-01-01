# <img src="docs/logo/manois-icon.svg" width="44" align="center" alt="" /> Manois

**[Play it now](https://manois.dev/)** · [All parts and words, explained simply](https://manois.dev/system-design-words/)

Manois is a system design playground. The name means pineapple in Khmer.

You own a pineapple stall with a website. Build the system behind it, keep it running, and grow into a national company. On the way you learn system design: load balancers, caches, queues, event streams, serverless functions, replicas, sharding, DNS, private networks, security, AI assistants and more.

![The front page: a live system and one slider](docs/landing.png)

![The work screen on New Year's Day](docs/screenshot.png)

Every request is simulated on its own: it arrives, takes a slot, waits in line, calls other parts, and may time out, fail or be tried again. Cache hit rates, retry storms and cascading failures are not scripted. They happen because of how the parts behave.

## What you can do

- **A first story, and big sites.** Grow a pineapple stall in 45 chapters. Then build the sites you use every day. NetKon is a film company in 16 chapters, from discs by post in 1998 to one large recommendation model in 2025. FriendBook is a website for friends in 16 chapters, from one computer in a student room in 2004 to the day in 2021 when it disappeared from the internet. DopMe is a motorbike taxi app in 15 chapters, from one button in 2010 to a computer in 2022 that says when you will be home. LetterBox is an app for messages in 16 chapters, from one letter to your grandmother in 2009 to a prince with too much gold in 2025. All four are invented. Their problems happened at Netflix, at Facebook, at Uber and Grab, and at WhatsApp and Telegram, and each chapter ends with what they really did, with links. Manois is not connected to any of these companies.
- **One long journey.** What you build stays: every chapter goes on with your own design from the one before, tells you what the story changed, and never puts a part of the answer on the floor. Each begins with a new feature on the shop's website, such as photos, accounts or online payment, and shows what that feature does to the system behind it. The website works: search, fill a basket, order. Open it during a test to see your system through a customer's eyes.
- **Your company is kept.** Progress and unfinished work are saved in the browser, and a save code moves them to another device.
- **One new thing at a time.** No chapter needs more than one new component.
- **Guess, test, compare.** Say what will go wrong before the first test. After passing, see the cheapest and the fastest design we know, and what they do differently.
- **Real names.** Every part shows what it is called at work, such as Redis or Kafka. You can search for those names too.
- **You are the owner.** Choose a face, hair, clothes and one of more than 230 countries, with its flag, its team shirt and a hello in its language.
- **Works on a phone.** Upright, on its side, and on a tablet.
- **Yellow or black.** Switch the background of the playground whenever you like.
- **Your view.** Hide or show the parts, the story, the tips and the numbers, and the page remembers it.
- **Goals, budgets and profit.** What you do not spend on servers is profit, so a cheaper design pays.
- **Attacks.** Floods, password thieves and data thieves. Defend with a firewall, limits per visitor, safe queries, two-step sign-in, HTTPS and private subnets.
- **Keeping it alive.** Monitoring with alarms, backups that survive a mistake, and releases that go to a few customers first.
- **A party at every milestone.** When the business moves up, from stall to shop to tower, you get a celebration with your new building and everything you now know how to use.
- **Real security.** Firewall, DDoS protection, robot check, sign-in service, staff VPN, certificates, secret store and threat detection. Each one stops some attacks and not others, exactly as in real life.
- **Simple words.** Every technical word can be pressed to read a small explanation, and new words are explained next to the story.
- **Artificial intelligence.** Six chapters add an assistant to the shop. Slow answers, made-up facts, the bill, prompt injection and an AI company that goes offline. The parts are a rented model, a vector database, an AI guard and your own GPU server.
- **Networks.** DNS with failover and TTL, a VPC with public and private subnets drawn on the floor, NAT gateways, and a second data centre.
- **Web3.** The last six chapters put a club card on a blockchain. Slow pages, network fees, a list that nobody can search, and a vault with a mistake in its program. The first lesson is when you do not need a blockchain at all.
- **A workshop at the end.** After the last chapter you build freely with 39 parts and 8 ready-made designs, and break machines while traffic is running.
- **Find the limit.** A load test raises the traffic until your design no longer meets its goals.
- **Get an explanation.** The advice panel names the bottleneck, says why, and suggests what to try.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run check` | Types, lint, unit tests and a production build |
| `npm run test:e2e` | Browser tests (run `npx playwright install chromium` once first) |
| `npm run build` | Static site in `dist/`, ready for any static host |
| `npm run build:single` | The whole app in one HTML file, in `dist-single/` |

There is no server and no account. Everything you build is saved in the browser and sent to nobody.

[manois.dev](https://manois.dev) counts visits with Vercel Web Analytics: which page was opened, and which story. It also counts when somebody starts a chapter, solves it, or looks at our solution, each once per browser (such as `/play/pinego/07-photos/solved`). It also counts once when somebody opens the notebook. It never sends the design or a name. The counter is only in a build on Vercel. Your own copy, the one-file version and the tests do not have it. The code is in `src/visits.ts`.

The build also writes the front page and the words page as plain HTML, with a sitemap, so search engines can read them. Set `SITE_URL` when your site has another address than `https://manois.dev`.

To host it on Vercel, import the repository. `vercel.json` sets the build and the security headers, including a content security policy. On another host, copy those headers.

## How it works

`src/engine` is a discrete-event simulation in plain TypeScript, with no dependencies and no knowledge of the interface. `src/content` holds the chapters and the website's features. `src/state` connects them to the React interface in `src/ui`. The front page is in `src/landing` and uses the same engine. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the model, its limits, and how to add a part or a challenge.

The engine is tested against queueing theory: for four combinations of slots and load, the average number of requests in the system stays within 10% of the Erlang C formula, and utilization within 2 points.

## What it is not

It is a model for understanding, not for choosing exact server sizes. Networks are perfect, prices are examples, and your real code will differ.

## Credits

The flags come from [country-flag-icons](https://www.npmjs.com/package/country-flag-icons) (MIT). The flag of Cambodia comes from [svg-country-flags](https://www.npmjs.com/package/svg-country-flags) (public domain, originally from Wikipedia).

The film posters on the NetKon website are real. All of them are marked as public domain on Wikimedia Commons, because they were published before 1929 or their artist died more than 70 years ago. In a few countries the rules are different.

| Film | Year | Picture |
| --- | --- | --- |
| A Trip to the Moon | 1902 | [Georges Méliès](https://commons.wikimedia.org/wiki/File:Voyage_dans_la_Lune_affiche.jpg) |
| Gertie the Dinosaur | 1914 | [Box Office Attraction Co.](https://commons.wikimedia.org/wiki/File:Gertie_the_Dinosaur_poster.jpg) |
| The Thief of Bagdad | 1924 | [Anton Grot](https://commons.wikimedia.org/wiki/File:The_Thief_of_Bagdad_(1924)_-_film_poster.jpg) |
| The Lost World | 1925 | [First National Pictures](https://commons.wikimedia.org/wiki/File:The_Lost_World_(1925)_-_film_poster_(cropped).jpg) |
| The Phantom of the Opera | 1925 | [Universal Pictures](https://commons.wikimedia.org/wiki/File:The_Phantom_of_the_Opera_(1925_film).jpg) |
| The Black Pirate | 1926 | [Unknown artist](https://commons.wikimedia.org/wiki/File:Black_pirate_1926_poster.jpg) |

## License

MIT

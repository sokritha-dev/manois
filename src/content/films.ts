import { BANK, chaptersOf, type Challenge, type Stage, type Story } from './challenges';
import { MAIN_USERS } from './growth';

/**
 * The story of RongKon, a film company that never existed. Its problems did: every chapter follows something that
 * happened at Netflix, and ends with what they really did. The numbers in the game are examples.
 */
export const FILM_STAGES: Stage[] = [
  { name: 'Films by post', about: 'A room full of discs, and a postman who knows everybody.', building: 7 },
  { name: 'Films from the cloud', about: 'Rented computers, a monkey with a bad habit, and viewers in many countries.', building: 3 },
  { name: 'Films everywhere', about: 'Boxes full of films all over the world. People expect the button to work, always.', building: 4 },
];

/** Nobody orders a disc any more. What people save now is the place where they stopped watching. */
const WATCHING: [RegExp, string][] = [
  [/look up a price/g, 'look up a film'], [/keep an order/g, 'remember who watched what'],
  [/price look-?ups/gi, 'film lists'], [/price lookup/g, 'film list'],
  [/new orders/g, 'new viewers'], [/orders/g, 'saved places'], [/Orders/g, 'Saved places'], [/an order/g, 'a saved place'], [/order\b/g, 'saved place'], [/customers/g, 'viewers'],
];
const RENTING: [RegExp, string][] = [[/look up a price/g, 'look up a film'], [/price lookup/g, 'film look-up'], [/Price lookups/g, 'Film look-ups']];

const MIGRATION = { title: 'Netflix: Completing the cloud migration', url: 'https://about.netflix.com/en/news/completing-the-netflix-cloud-migration' };

const STORIES: Story[] = [
  {
    id: 'film-by-post', level: 'Beginner', title: 'Who has the film?', year: '1998',
    stage: 0, income: 9000, customers: 2000,
    story: 'You rent out films on discs, and send them by post. Your website shows 925 films, and people can order one. But nobody writes down who has which disc. Yesterday you promised the same film to three people. The website needs something that remembers.',
    win: 'Every disc has a name next to it now. The three people became friends.',
    goals: { success: 0.99, p95: 400, cost: 180 },
    hints: ['The server can work, but it cannot remember. Where should it write down who has which disc?', 'Look under Basics for the part that stores your data.', 'Add a database, and connect the app server to it.'],
    lesson: 'A shop with one copy of each thing must always know where that thing is. That is what a database is for: one place that everybody asks, and that never forgets.',
    really: {
      text: 'The first Netflix website opened on 14 April 1998. It had 925 films on DVD, and people paid for each one that came by post. The plan with one price a month came in 1999. We found no good source about the servers of that time, so that part of this chapter is our guess.',
      links: [{ title: 'Wikipedia: Timeline of Netflix', url: 'https://en.wikipedia.org/wiki/Timeline_of_Netflix' }],
    },
    says: RENTING,
    facts: { users: { rps: 40, staticPct: 40, readPct: 80 }, server: { ms: 60, slots: 25 }, storage: { latency: 60 } },
    door: 'name',
    enter: (c) => c.add('users', 'users', 'Customers').add('dns', 'name', 'Your name (DNS)').add('storage', 'host', 'Web hosting').add('server', 'app', 'App server', { slots: 25 }).link('users>name', 'name>host', 'name>app'),
    solve: (c) => c.add('db', 'db').link('app>db'),
  },
  {
    id: 'press-play', level: 'Beginner', title: 'Press play', year: '2007',
    stage: 0, income: 60000, customers: 30000,
    story: 'Why wait for the postman? From today, people can watch some films on your website. But a film is thousands of times heavier than a page. Your phone asks for the next few seconds of it, again and again. All of that comes from one web host, and it is already full.',
    win: 'Somebody watched four films without standing up. You are proud, and a little worried about him.',
    goals: { success: 0.99, p95: 300, cost: 480 },
    hints: ['Look at your web hosting while the test runs. How many pieces of film can it send?', 'The films are the same for everyone. Copies of them could stand in many cities.', 'Add a CDN. Connect your name to the CDN, and the CDN to the web hosting and the app server.', 'Remove the old roads from your name to the web hosting and to the app server. Now everything goes through the CDN.'],
    lesson: 'Video is by far the heaviest thing on the internet. A film is cut into small pieces of a few seconds, and each piece is a file. Files can be copied, so a CDN can send them from a city near the viewer. You pay for every piece, but your own machines stay free.',
    really: {
      text: 'Netflix let people watch online from January 2007. Before that, the website only took orders for discs. At first, three other companies carried the films to the viewers: Akamai, Level 3 and Limelight.',
      links: [{ title: 'Quartz: 25 years of Netflix', url: 'https://qz.com/netflix-launched-its-site-25-years-ago-these-are-the-c-1850328691' }, { title: 'NGINX: Why Netflix built its own CDN', url: 'https://www.f5.com/de_de/company/blog/nginx/why-netflix-chose-nginx-as-the-heart-of-its-cdn' }],
    },
    says: RENTING,
    facts: { users: { rps: 260, staticPct: 30, readPct: 85, filmPct: 40 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 } },
    door: 'name',
    enter: (c) => c,
    solve: (c) => c.add('cdn', 'cdn').cut('name>host', 'name>app').link('name>cdn', 'cdn>host', 'cdn>app'),
  },
  {
    id: 'three-dark-days', level: 'Intermediate', title: 'Three dark days', year: '2008',
    stage: 0, income: 150000, customers: 90000,
    story: 'Most people still order discs, and the list of all orders is in one database. After 31 seconds, that database breaks and fills itself with nonsense. No disc can leave the house, because nobody knows where it should go. There is no other copy of the list.',
    win: 'The list was back before the postman finished his coffee.',
    goals: { success: 0.88, p95: 300, cost: 560, lost: 120 },
    hints: ['A second database that always copies the first one would copy the nonsense too. You need an older copy.', 'Look under "Keeping it alive" for the part that makes older copies of your data.', 'Add a backup, and connect it to the database.', 'Everything after the last copy is lost. Make a copy every 5 seconds.'],
    lesson: 'When everything depends on one machine, that machine is called a single point of failure. A backup brings your data back. But the better question comes the day after: why could one machine stop the whole company? The next chapters answer it.',
    really: {
      text: 'In August 2008, a broken database stopped Netflix from sending discs for three days. The team decided that no single big machine should ever have that power again. They began to move to rented computers in the cloud, from Amazon.',
      links: [MIGRATION],
    },
    says: RENTING,
    facts: { users: { rps: 300, staticPct: 30, readPct: 80, filmPct: 30 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 } },
    events: [{ at: 31, kind: 'db', id: 'db', action: 'wipe', say: 'The database is full of nonsense' }],
    door: 'name',
    enter: (c) => c,
    solve: (c) => c.add('backup', 'safe', 'Backup', { every: 5 }).link('safe>db'),
  },
  {
    id: 'many-small', level: 'Beginner', title: 'Many small machines', year: '2009',
    stage: 1, income: 400000, customers: 400000,
    story: 'You rent computers in the cloud now. They are small, but you can have as many as you like, and you get a new one in minutes. Three times more people watch than last year. Your one app server cannot do it alone any more, and in the cloud there is no giant machine to buy.',
    win: 'You asked for two more computers, and they were there before your tea was ready.',
    goals: { success: 0.99, p95: 300, cost: 1450 },
    hints: ['One server is full. In the cloud you do not buy a bigger one. You take more of the small ones.', 'But the CDN only knows the way to one of them. Something has to share the requests.', 'Put a load balancer on the road between the CDN and the app server. Then give the app server 4 copies.'],
    lesson: 'With your own building, you buy one big machine and hope. In the cloud, you rent many small ones and share the work between them. When one of them fails, it is a small problem and not a sad day. This is called scaling out.',
    really: {
      text: 'By the end of 2010, Netflix had worked on its move to Amazon\'s cloud for about a year. They did not simply carry the old machines over. They built nearly everything again, from one large program to hundreds of small ones. The whole move took seven years and ended in January 2016.',
      links: [MIGRATION, { title: 'Netflix, 2010: Five lessons from the move to AWS', url: 'https://netflixtechblog.com/5-lessons-weve-learned-using-aws-1f2a28588e4c' }],
    },
    says: WATCHING,
    facts: { users: { rps: 1000, staticPct: 30, readPct: 90, filmPct: 45 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, db: { slots: 20 } },
    door: 'name',
    enter: (c) => c,
    solve: (c) => c.add('lb', 'lb').before('app', 'lb').set('app', { copies: 4 }),
  },
  {
    id: 'the-monkey', level: 'Intermediate', title: 'The monkey', year: '2010',
    stage: 1, income: 700000, customers: 900000,
    story: 'In the cloud, a machine can disappear at any moment. Your team is afraid of that day. So your best engineer brings a monkey to work. Every few seconds it pulls the plug of one of your servers, in the middle of the day, while people watch. She says it is for your own good.',
    win: 'The monkey worked all day. The only person who noticed was the monkey.',
    goals: { success: 0.994, p95: 300, cost: 2150 },
    hints: ['Do not fight the monkey. Ask yourself why it hurts so much when one server disappears.', 'If you have four servers and one is gone, the others have to do a lot more. And every lost server is one in four. What if you had more?', 'Give the app server 8 copies.', 'The load balancer needs a moment to notice a dead server. "Health check delay" under all settings makes it look more often.'],
    lesson: 'Machines fail, and they choose the worst night for it. So some teams break their own system on purpose, in daylight, with everybody awake. This is called chaos engineering. After a while everything is built so that no single machine is important.',
    really: {
      text: 'Netflix wrote a program called Chaos Monkey, which switches off its own servers at random while people are watching. Later a whole "army" followed. Chaos Gorilla takes away a full data centre, and Chaos Kong a whole region.',
      links: [{ title: 'Netflix: The Simian Army', url: 'https://netflixtechblog.com/the-netflix-simian-army-16e57fbab116' }, { title: 'High Scalability: Failing servers on purpose', url: 'https://highscalability.com/netflix-continually-test-by-failing-servers-with-chaos-monke/' }],
    },
    says: WATCHING,
    facts: { users: { rps: 1700, staticPct: 30, readPct: 90, filmPct: 45, retries: 1 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, monkey: { every: 6 } },
    door: 'name',
    enter: (c) => c.add('monkey', 'monkey', 'Chaos monkey').link('monkey>app'),
    solve: (c) => c.set('app', { copies: 8 }),
  },
  {
    id: 'next-door', level: 'Intermediate', title: 'Films next door', year: '2011',
    stage: 1, income: 2000000, customers: 3000000,
    story: 'In the evening, everybody presses play at the same time. The companies that carry your films have no room left for so many of them, and their bill is the biggest one you have. An internet company makes you an offer: "Put a machine of yours in our building, next to our customers."',
    win: 'The film now travels 3 kilometres, not 3,000. And your bill is much smaller.',
    goals: { success: 0.99, p95: 300, cost: 900 },
    hints: ['Look at the CDN. It is full, and you pay for each piece of film that it sends.', 'The offer in the story is a good one. Which part is a machine full of films?', 'Add a video box, under Traffic. Connect your name to it, and connect it to the CDN, for the films that are not inside.'],
    lesson: 'The best way to move something heavy is not to move it far. A box inside the internet company gets the new films at night, when the lines are empty. In the evening, thousands of people watch from it. The machine costs the same for one viewer or for a million.',
    really: {
      text: 'In 2011, Netflix chose to build a CDN of its own, called Open Connect. It started in 2012. Internet companies get the machines for free, and give them a place and electricity. In 2016 the boxes stood in close to 1,000 places, and nearly all films came from one of them.',
      links: [{ title: 'Netflix: How we work with internet companies', url: 'https://about.netflix.com/en/news/how-netflix-works-with-isps-around-the-globe-to-deliver-a-great-viewing-experience' }, { title: 'Wikipedia: Open Connect', url: 'https://en.wikipedia.org/wiki/Open_Connect' }],
    },
    says: WATCHING,
    facts: { users: { rps: 2600, staticPct: 30, readPct: 92, filmPct: 60, retries: 1 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, cdn: { room: 1000 }, monkey: { every: 6 } },
    door: 'name',
    enter: (c) => c,
    solve: (c) => c.add('box', 'box', 'Video box').link('name>box', 'box>cdn'),
  },
  {
    id: 'sick-star', level: 'Advanced', title: 'The slow stars', year: '2012',
    stage: 1, income: 3500000, customers: 6000000,
    story: 'Under every film there are little stars that show how much people like it. A small service of its own counts them. After 12 seconds, that service becomes very slow. It is only stars! But your servers wait for it, one after the other, until nobody can open the website any more.',
    win: 'For twenty minutes, films had no stars. Four people wrote to you. All others were busy watching.',
    goals: { success: 0.9, p95: 600, cost: 900 },
    hints: ['Nobody comes to your website to see stars. So why does everybody have to wait for them?', 'Each request that waits for the stars keeps a place on your server busy. How long should it wait?', 'On the app server, open all settings. Make "Stops waiting after" much shorter, for example 500 ms.', 'Then turn on the circuit breaker. When the stars keep failing, your servers stop asking for a while.'],
    lesson: 'A big website is made of many small services, and one of them always has a bad day. One slow service can stop all the others, because everybody waits. So wait only a short time, and when it keeps failing, stop asking for a while. That is a circuit breaker. A page without stars is still a good page.',
    really: {
      text: 'The programs of Netflix depend on dozens of others, and with so much traffic, one slow program can fill every server within seconds. Their answer was Hystrix, a circuit breaker with a plan B for each call. They gave it to everybody for free in November 2012.',
      links: [{ title: 'Hystrix on GitHub', url: 'https://github.com/Netflix/Hystrix/wiki' }, { title: 'TechCrunch: Netflix releases Hystrix', url: 'https://techcrunch.com/2012/11/26/netflix-releases-hystrix-a-service-for-making-apps-in-the-cloud-more-resilient' }],
    },
    says: WATCHING,
    facts: { users: { rps: 2800, staticPct: 30, readPct: 80, filmPct: 60, retries: 0 }, server: { ms: 60, slots: 25 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, cdn: { room: 1000 }, external: BANK, monkey: { every: 10 } },
    events: [{ at: 12, kind: 'external', id: 'stars', action: 'slow', say: 'The service that counts stars became very slow' }],
    door: 'name',
    enter: (c) => c.set('app', { breaker: false, depTimeout: 10000 }).add('external', 'stars', 'Star service').link('app>stars'),
    solve: (c) => c.set('app', { breaker: true, depTimeout: 500 }),
  },
  {
    id: 'christmas-eve', level: 'Advanced', title: 'The night before Christmas', year: '2012',
    stage: 1, income: 5000000, customers: 9000000,
    story: 'It is the 24th of December. The families are home, and everybody wants a film. After 20 seconds, somebody at your cloud company runs the wrong program, and the load balancers of the whole region stop working. Your servers are fine. Nobody can reach them. The cloud company has other regions, far away, where everything works.',
    win: 'The families in the east watched from the west, and never knew.',
    goals: { success: 0.9, p95: 500, cost: 1000 },
    hints: ['Nothing in this region can help you tonight. Your visitors need another place to go to.', 'Add another app server, for the other region. Give it 100 "Requests at once", and connect it to the same database and the star service.', 'Connect your name (DNS) to the new server, so that visitors can find it.', 'Select your name (DNS), and choose "Main, then spare". Now it sends people to the other region when the first one does not answer.'],
    lesson: 'A region is a group of buildings full of computers. A whole region fails very rarely, but it does fail. If your system also lives in a second region, you can send everyone there. The largest companies let both regions work all the time, so they know that each one is awake.',
    really: {
      text: 'On Christmas Eve 2012, a maintenance program at Amazon was run by mistake and deleted data that its load balancers needed. Many people could not watch Netflix that evening. Netflix then built a full second copy of its service on the other side of the USA, and changes DNS to move everybody over.',
      links: [{ title: 'Netflix: A closer look at the Christmas Eve outage', url: 'https://netflixtechblog.com/a-closer-look-at-the-christmas-eve-outage-d7b409a529ee' }, { title: 'iTnews: Netflix goes active-active', url: 'https://www.itnews.com.au/news/netflix-flicks-to-active-active-operations-364302' }],
    },
    says: WATCHING,
    facts: { users: { rps: 3000, staticPct: 30, readPct: 90, filmPct: 62, retries: 1 }, server: { ms: 60 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, cdn: { room: 1000 }, external: BANK, monkey: { every: 10 } },
    network: true,
    events: [{ at: 20, kind: 'lb', id: 'lb', action: 'destroy', say: 'The load balancers of the whole region stopped' }],
    door: 'name',
    enter: (c) => c.set('name', { ttl: 5 }),
    solve: (c) => c.add('server', 'app2', 'West region', { slots: 100 }).link('name>app2', 'app2>db', 'app2>stars').set('app2', { breaker: true, depTimeout: 500 }).set('name', { routing: 'failover' }),
  },
  {
    id: 'the-big-fight', level: 'Advanced', title: 'The big fight', year: '2024',
    stage: 2, income: 30000000, customers: 60000000,
    story: 'Tonight an old boxing champion fights a young star, live. A normal film can wait in the boxes for days. A live picture is two seconds old, and everybody wants the same one at the same moment. More people press play every second, and by the end it is the biggest evening you ever had. You have every part you need. But one of them is much too small for tonight.',
    win: 'The fight was boring. The picture was perfect.',
    goals: { success: 0.97, p95: 400, cost: 2900 },
    hints: ['You need no new parts tonight. Run the test, and look for the first one that is full.', 'Each video box sends 2,000 pieces a second. How many pieces do people ask for at the end?', 'Select the video box, and give it 5 boxes.'],
    lesson: 'Live is the hardest kind of video, because nobody can prepare it. Everything has to be big enough before the evening begins. New machines need minutes to start, and in a live show you do not have minutes. So companies practise with small shows first.',
    really: {
      text: 'The fight between Jake Paul and Mike Tyson in November 2024 reached 65 million streams at the same time. Many people complained about a picture that stopped or was not sharp. Netflix did not say exactly what went wrong, and experts from outside could only guess. So this chapter is a guess too.',
      links: [{ title: 'Axios: Glitches at the Tyson and Paul fight', url: 'https://www.axios.com/2024/11/18/jake-paul-mike-tyson-fight-stream-issues' }, { title: 'Broadcast: Streaming issues as 65 million watch', url: 'https://www.broadcastnow.co.uk/broadcasting/netflix-experiences-streaming-issues-as-65m-tune-into-paul-v-tyson/5199283.article' }],
    },
    says: WATCHING,
    facts: { users: { rps: 9500, staticPct: 30, readPct: 90, filmPct: 86, retries: 1, pattern: 'ramp' }, server: { ms: 60 }, storage: { latency: 120 }, lb: { algorithm: 'round' }, cdn: { room: 1500 }, box: { hitPct: 92 }, external: BANK, monkey: { every: 10 } },
    door: 'name',
    enter: (c) => c,
    solve: (c) => c.set('box', { copies: 5 }),
  },
];

export const FILMS: Challenge[] = chaptersOf('rongkon', STORIES, (i) => [MAIN_USERS, ...(i > 0 ? ['name', 'host', 'app', 'db'] : []), ...(i > 1 ? ['cdn'] : []), ...(i > 3 ? ['lb'] : []), ...(i > 7 ? ['app2', 'box'] : [])]);

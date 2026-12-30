import { chaptersOf, type Challenge, type Stage, type Story } from './challenges';
import { MAIN_USERS } from './growth';
import type { Config, Kind } from '../engine/types';

/**
 * The story of DopMe, a motorbike taxi app that never existed. Its problems did: every chapter follows something that
 * happened at Uber or Grab, and ends with what they really did. The numbers in the game are examples.
 */
export const RIDE_STAGES: Stage[] = [
  { name: 'One market', about: 'A few motorbikes under a tree, and one phone that never stops ringing.', building: 9 },
  { name: 'The whole city', about: 'Rain, a slow bank, and thousands of dots that move on a map.', building: 2 },
  { name: 'Many cities', about: 'Somewhere it is always Friday evening. When you stop, people stand on the street.', building: 3 },
  { name: 'Many countries', about: 'Everybody knows your helmets. Thieves know them too.', building: 4 },
];

const WORDS: [RegExp, string][] = [
  [/look up a price/g, 'look up the price of a ride'], [/keep an order/g, 'save a ride'], [/take an order/g, 'take a ride'],
  [/price look-?ups/gi, 'price questions'], [/price lookup/g, 'price question'], [/prices, orders/g, 'prices, rides'],
  [/questions to the assistant/g, 'arrival times'], [/question to the assistant/g, 'arrival time'], [/\bQuestions\b/g, 'Arrival times'], [/Customers ask questions, and nobody is there to answer them/g, 'People ask "When will I arrive?", and no part can guess it'],
  [/Accounts and data stolen/g, 'Fake rides that you paid for'], [/secrets get out/g, 'fake rides are paid'],
  [/Every write reaches the outside service/g, 'Every ride is paid'], [/new orders/g, 'new rides'], [/\borders\b/g, 'rides'], [/\bOrders\b/g, 'Rides'], [/an order\b/g, 'a ride'], [/\border\b/g, 'ride'],
  [/customers/g, 'riders'], [/Customers/g, 'Riders'],
];

const HISTORY = { title: 'High Scalability: A short history of scaling Uber', url: 'https://highscalability.com/brief-history-of-scaling-uber/' };
const DISPATCH = { title: 'High Scalability: How Uber finds a driver', url: 'https://highscalability.com/how-uber-scales-their-real-time-market-platform/' };

const STORIES: Story[] = [
  {
    id: 'press-the-button', level: 'Beginner', title: 'Press the button', year: '2010',
    stage: 0, income: 60, customers: 80,
    story: 'Your uncle drives a motorbike taxi at the market. People call him, but he cannot answer while he drives. So you make a small app with one button: "Bring me home". The page is there, but nothing happens when people press the button. Web hosting can only give out files. Somebody must take the ride.',
    win: 'Your uncle got his first ride from the app: a woman with two chickens.',
    goals: { success: 0.99, p95: 300, cost: 40 },
    hints: [
      'The page can stay where it is. But pressing a button is work. Which part can do work?',
      'Look under Basics for the part that runs your code.',
      'Add an app server, and connect your name to it. It can keep the rides of today in its own memory.',
    ],
    lesson: 'An app has two halves. One half is on the phone of the rider, and it only shows things. The other half is on a server, and it does the work: it takes the ride and tells the driver. Start with one small server.',
    really: {
      text: 'In the summer of 2010, people in San Francisco could order their first ride with Uber. The first program was made by another company, and its notes were in Spanish. So the first engineers had a Spanish dictionary on the table.',
      links: [{ title: 'Fortune: Uber, an oral history', url: 'https://fortune.com/2015/06/03/uber-an-oral-history' }, HISTORY],
    },
    facts: { users: { rps: 30, staticPct: 60, readPct: 60 }, server: { ms: 60, slots: 25 }, storage: { latency: 60 } },
    memory: true,
    enter: (c) => c.add('users', 'users', 'Riders').add('dns', 'name', 'Your name (DNS)').add('storage', 'host', 'Web hosting').link('users>name', 'name>host'),
    solve: (c) => c.add('server', 'app', 'App server', { slots: 25 }).link('name>app'),
  },
  {
    id: 'lost-notebook', level: 'Beginner', title: 'Who drives whom?', year: '2010',
    stage: 0, income: 140, customers: 400,
    story: 'Ten drivers work with you now. Your server knows who drives whom, but it only keeps this in its memory. After 30 seconds, the electricity goes off for a moment. The server starts again, and it has forgotten everything. Ten people wait on the street, and no driver knows where to go.',
    win: 'The electricity went off again. This time, nobody was forgotten.',
    goals: { success: 0.9, p95: 300, cost: 70, lost: 0 },
    hints: [
      'The memory of a server is empty after each start. The rides must be written down in another place.',
      'Look under Basics for the part that saves things and keeps them.',
      'Add a database, and connect the app server to it.',
    ],
    lesson: 'A server can stop at any time, so it must not be the only one who knows something important. Write it into a database first, and then say "Your driver is coming". If the server starts again, it can read where it was.',
    really: {
      text: 'The first version of Uber was a normal website program in PHP, with a MySQL database. In the first year, only a few hundred people used it, all in one city. We do not know if the electricity went off, so the restart is our own idea.',
      links: [HISTORY],
    },
    facts: { users: { rps: 40, staticPct: 60, readPct: 60 }, server: { ms: 60, slots: 25 }, storage: { latency: 60 }, db: { slots: 5 } },
    memory: true,
    events: [{ at: 30, kind: 'server', id: 'app', action: 'restart', say: 'The electricity went off for a moment' }],
    enter: (c) => c,
    solve: (c) => c.add('db', 'db').link('app>db'),
  },
  {
    id: 'moving-dots', level: 'Intermediate', title: 'Dots that move', year: '2011',
    stage: 0, income: 2500, customers: 6000,
    story: 'People want to see the motorbikes on a map. So the phone of each driver now says "I am here" every 4 seconds. You have 1,600 drivers, so this happens 400 times a second. Your database writes down every single place, and it is full. And when somebody asks "Who is near me?", it must look at all drivers.',
    win: 'People watch the small motorbikes move. Some open the app only for this.',
    goals: { success: 0.99, p95: 300, cost: 260 },
    hints: [
      'Four seconds later, a place is already old. Is it really worth writing it into a database?',
      'You need a part that keeps only the last place of each driver, in memory, and that understands maps.',
      'Look under Speed. Add a Map index, and connect the app server to it.',
    ],
    lesson: 'Not all data is the same. A ride must be saved forever. A place is only interesting for 4 seconds, so keep it in memory. A map index also cuts the map into squares. To find a driver near you, it only looks into the squares around you, and not at the whole city.',
    really: {
      text: 'The phone of a driver tells Uber its place about every 4 seconds. In 2015, they told how they keep these places: they cut the whole earth into small cells, and each cell has a number. They wanted to write a million places each second.',
      links: [DISPATCH],
    },
    facts: { users: { rps: 150, staticPct: 40, readPct: 70, nearPct: 40 }, server: { ms: 60, slots: 100 }, storage: { latency: 60 }, db: { slots: 5 } },
    own: { bikes: { rps: 400 } },
    enter: (c) => c.add('users', 'bikes', 'Drivers').link('bikes>name').set('app', { slots: 100 }),
    solve: (c) => c.add('geo', 'geo').link('app>geo'),
  },
  {
    id: 'same-driver', level: 'Intermediate', title: 'One seat, two people', year: '2011',
    stage: 0, income: 6000, customers: 14000,
    story: 'It is five o\'clock at the big market. Two people press the button in the same moment. Your server looks for a driver for each of them. Both times it finds Mister Vuthy, because he is free and he is near. A moment later, two people stand next to one motorbike, and both say: "This is mine!"',
    win: 'Every person got their own driver. Mister Vuthy sent you a thank-you photo.',
    goals: { success: 0.99, p95: 300, cost: 260, double: 0 },
    hints: [
      'Your server first looks if the driver is free, and then it saves the ride. What can happen between these two steps?',
      'A bigger or faster server does not help. The two steps must become one step.',
      'You do not need a new part. Select the app server, and look at its settings.',
      'Turn on "Hold the driver first".',
    ],
    lesson: 'This is called a race condition. Two requests look at the same thing at the same time, and both think it is free. The answer is a lock: the first one takes the driver, and only then does it look at the rest. The second one sees the lock and takes another driver. You need the same trick for cinema seats, hotel rooms and the last pineapple.',
    really: {
      text: 'This really happened at Uber in the first years. Sometimes two cars came to one person. Sometimes one driver was given to two people. In 2011, they wrote a new program for finding drivers, and this was one of the reasons.',
      links: [HISTORY],
    },
    facts: { users: { rps: 260, staticPct: 40, readPct: 60, nearPct: 40, rides: true }, server: { ms: 60, slots: 100 }, storage: { latency: 60 }, db: { slots: 5 } },
    own: { bikes: { rps: 500 } },
    enter: (c) => c,
    solve: (c) => c.set('app', { hold: true }),
  },
  {
    id: 'the-rain', level: 'Intermediate', title: 'The first rain', year: '2012',
    stage: 1, income: 40000, customers: 90000,
    story: 'The rainy season begins. At four o\'clock the sky opens, and the whole city wants to go home without getting wet. Thousands of people press your button. You already rent the biggest server that you can get, and it is full. Now people stand in the rain and look at an empty screen.',
    win: 'It rained for two hours, and your app worked the whole time. You sold out of raincoats too.',
    goals: { success: 0.99, p95: 300, cost: 520 },
    hints: [
      'There is no bigger server. You need more of them, but then somebody must share the work.',
      'Look under Traffic for the part that shares requests between servers.',
      'Put a load balancer between your name and the app server. Then give the app server 3 copies.',
    ],
    lesson: 'In a taxi app, everybody comes at the same time: when it rains, when the office closes, when the football game ends. You cannot plan for the normal day only. With a load balancer, you can add servers when you need them, and remove them when the sun comes back.',
    really: {
      text: 'At Uber, the busiest moments were always special days, such as Halloween and New Year\'s Eve. In the first years, they grew so fast that their systems were never big enough for long.',
      links: [HISTORY, { title: 'Uber: An uneventful New Year\'s Eve', url: 'https://www.uber.com/us/en/blog/nye/' }],
    },
    facts: { users: { rps: 3500, staticPct: 40, readPct: 85, nearPct: 40, rides: true }, server: { ms: 60, slots: 100 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 5 }, lb: { algorithm: 'round' } },
    own: { bikes: { rps: 900 } },
    enter: (c) => c,
    solve: (c) => c.add('lb', 'lb').before('app', 'lb').set('app', { copies: 3 }),
  },
  {
    id: 'price-of-rain', level: 'Intermediate', title: 'What does the rain cost?', year: '2012',
    stage: 1, income: 70000, customers: 140000,
    story: 'Your servers are ready for the rain now. But your drivers are not. When it rains, many of them drink coffee at home, because nobody likes to drive in the rain. Now more people want a ride than your drivers can take. The others get only one message: "No driver found".',
    win: 'The ride cost a little more. But somebody came, and he had a raincoat for you.',
    goals: { success: 0.99, p95: 300, cost: 520 },
    hints: [
      'Look at your servers: they are not full. So a bigger system does not help. What is really missing here?',
      'Drivers do not like the rain. What could make some of them come out? And who could also wait 20 minutes?',
      'You do not need a new part. Select the app server, and look at its settings.',
      'Turn on "Price goes up when drivers are few".',
    ],
    lesson: 'Not every problem is about computers. Here, a rule in your program changes what people do. When the price goes up, more drivers come, and people who are not in a hurry wait. But be careful: tell people the price before they press the button, and set a highest price. In an emergency, a higher price is not fair.',
    really: {
      text: 'At first, somebody at Uber typed in the higher price by hand. Around New Year 2012, a program did this for the first time. Many people were angry about their bill. On New Year\'s Eve 2014, this program stopped for 26 minutes in New York. In this time, only about one in five people who asked got a ride.',
      links: [{ title: 'Shortform: The history of Uber', url: 'https://www.shortform.com/blog/history-of-uber/' }, { title: 'Fortune, 2012: The trials of Uber', url: 'https://fortune.com/2012/02/02/the-trials-of-uber/' }, { title: 'How Uber changed transportation', url: 'https://japm.substack.com/p/how-uber-revolutionized-transportation' }],
    },
    facts: { users: { rps: 3500, staticPct: 40, readPct: 75, nearPct: 40, rides: true }, server: { ms: 60, slots: 100, supply: 220 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 5 }, lb: { algorithm: 'round' } },
    own: { bikes: { rps: 900 } },
    enter: (c) => c.set('app', { copies: 3 }),
    solve: (c) => c.set('app', { surge: true }),
  },
  {
    id: 'paid-twice', level: 'Advanced', title: 'Did I pay twice?', year: '2013',
    stage: 1, income: 120000, customers: 220000,
    story: 'People can now pay in the app. Your server asks the bank, and the bank takes the money. But sometimes the answer of the bank gets lost on the way. The app says: "That did not work." So people press the button again, and the bank takes the money again. The ride cost one dollar, and they paid two.',
    win: 'Everybody paid once. The angry phone calls stopped, and your mother can use the phone again.',
    goals: { success: 0.98, p95: 700, cost: 520, twice: 0 },
    hints: [
      'You could tell people to press only once. But they do not know if the first try worked. And your server does not know it either.',
      'The bank sees two payments of one dollar. How could it know that both are for the same ride?',
      'You do not need a new part. Select the app server, and look at its settings.',
      'Turn on "One number for each payment".',
    ],
    lesson: 'On the internet, an answer can get lost at any time. Then nobody knows if the work was done. So make it safe to ask again: give each payment its own number. When the same number comes a second time, the bank only sends the old answer again. This is called idempotency. Use it for everything that must happen only once.',
    really: {
      text: 'In 2015, Uber told that every request in their system must be safe to repeat. So nobody pays twice, and no driver is sent twice. Later, they built a new system for money. In it, each payment has its own number, and this number makes sure that it is done only once.',
      links: [DISPATCH, { title: 'Uber: Moving money with strong data', url: 'https://www.uber.com/blog/money-scale-strong-data/' }],
    },
    facts: { users: { rps: 3500, staticPct: 45, readPct: 85, nearPct: 40, rides: true, retries: 2 }, server: { ms: 60, slots: 100, depTimeout: 1200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 5 }, lb: { algorithm: 'round' }, external: { latency: 250, errorPct: 0, limit: 0, lostPct: 8 } },
    own: { bikes: { rps: 1000 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).add('external', 'bank', 'The bank').link('app>bank'),
    solve: (c) => c.set('app', { payOnce: true }),
  },
  {
    id: 'slow-friday', level: 'Advanced', title: 'The slow bank', year: '2013',
    stage: 1, income: 200000, customers: 350000,
    story: 'Asking the bank takes time, so a helper machine does it now. People can get off the motorbike and walk away. But it is Friday, and everybody gets their salary. After 15 seconds, the bank becomes 8 times slower for some time. All hands of your helper machine wait for the bank. For new rides, there is no free hand.',
    win: 'The bank was slow for the whole evening. No rider noticed it, and every driver got his money.',
    goals: { success: 0.995, p95: 300, cost: 660, jobsLeft: 300 },
    hints: [
      'You cannot make the bank faster. Must every payment happen in this second, or can it wait a little?',
      'The payments need a place where they can wait, so that none of them gets lost.',
      'Add a queue. Connect the app server to the queue, and the queue to the helper machine.',
      'Then remove the direct line from the app server to the helper machine.',
    ],
    lesson: 'The rider only wants to go home. The payment can happen one minute later. So write it on a list, say thank you, and do it when there is time. When the bank is slow, the list gets longer. When the bank is fast again, the list gets shorter. Nobody has to wait, and nothing gets lost.',
    really: {
      text: 'Uber puts such work into lists too, with a program called Kafka. In 2018, they told what they do when a payment does not work: it goes to a second list and is tried again later. If it still does not work, it goes to a last list, and a person looks at it. So one bad payment never stops the others.',
      links: [{ title: 'Uber: Trying again, the reliable way', url: 'https://www.uber.com/blog/reliable-reprocessing/' }],
    },
    facts: { users: { rps: 3600, staticPct: 45, readPct: 85, nearPct: 40, rides: true, retries: 0 }, server: { ms: 60, slots: 100 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 5 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 } },
    own: { bikes: { rps: 1000 } },
    needsExternal: true,
    events: [{ at: 15, kind: 'external', id: 'bank', action: 'slow', say: 'The bank becomes very slow' }, { at: 32, kind: 'external', id: 'bank', action: 'normalSpeed', say: 'The bank is fast again' }],
    enter: (c) => c.set('app', { depTimeout: 5000 }).add('worker', 'pay', 'Payment helper', { copies: 2, slots: 40 }).cut('app>bank').link('app>pay', 'pay>bank', 'pay>db'),
    solve: (c) => c.add('queue', 'orders', 'Payments to do').link('app>orders', 'orders>pay').cut('app>pay'),
  },
  {
    id: 'every-trip', level: 'Advanced', title: 'Every ride, forever', year: '2014',
    stage: 2, income: 900000, customers: 1500000,
    story: 'You keep every ride: who, where, when, and how much. You need this for the police, for the taxes, and for people who forgot their umbrella. Now you work in twenty cities. The list of rides gets 20% longer each month, and all of it is in one database. It writes slower and slower, and now it is full.',
    win: 'There is room for a hundred million rides now. And somebody got his umbrella back.',
    goals: { success: 0.99, p95: 300, cost: 790, jobsLeft: 300 },
    hints: [
      'Nearly all of this work is writing. A copy of the database would have to write everything too.',
      'A ride in Phnom Penh and a ride in Battambang have nothing to do with each other. Must they be in the same place?',
      'Add a second database. Connect the app server to it, and also the payment helper.',
    ],
    lesson: 'Rides are easy to split, because each one stands alone. So put half of them into another database. Your program looks at the number of the ride and knows where it is. This is called sharding. Do it early enough: moving hundreds of millions of rides, while people drive, takes months.',
    really: {
      text: 'In early 2014, the rides of Uber got 20% more each month, and all of them were in one database. They calculated that it would be full before the end of the year. So they built their own system on top of many MySQL databases, and moved everything into it. They wanted to be ready before Halloween, because it is one of their busiest nights.',
      links: [{ title: 'Uber: Project Mezzanine', url: 'https://www.uber.com/blog/mezzanine-codebase-data-migration/' }, { title: 'Uber: How we built Schemaless', url: 'https://www.uber.com/blog/schemaless-part-one-mysql-datastore/' }],
    },
    facts: { users: { rps: 3700, staticPct: 45, readPct: 85, nearPct: 40, rides: true, retries: 0 }, server: { ms: 60, slots: 100 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 19 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 } },
    own: { bikes: { rps: 1100 } },
    needsExternal: true,
    enter: (c) => c.set('pay', { copies: 2, slots: 60 }),
    solve: (c) => c.add('db', 'db2', 'Second database').link('app>db2', 'pay>db2'),
  },
  {
    id: 'lights-out', level: 'Advanced', title: 'The building goes dark', year: '2015',
    stage: 2, income: 4000000, customers: 6000000,
    story: 'All your servers stand in one building. After 20 seconds, a digging machine outside cuts the main cable. Nobody can reach your load balancer now. In sixty cities, people sit on motorbikes, and the apps of the drivers do not know the way any more. You rent space in a second building, but nothing runs there yet.',
    win: 'The first building was dark for an hour. The drivers saw the next street, and drove on.',
    goals: { success: 0.88, p95: 400, cost: 1300 },
    hints: [
      'Nothing in the first building can help you now. People must be able to go to another place.',
      'Add another app server, for the second building. Connect it to the same parts: both databases, the Map index and the queue.',
      'Connect your name (DNS) to the new server. Now people have two ways.',
      'Select your name, and choose "Main, then spare". When the first building does not answer, it sends everybody to the second one.',
    ],
    lesson: 'A whole building can stop: electricity, water, fire, or a digging machine. So big companies use at least two buildings, far from each other. The hard question is: what does the second building know about the rides that are happening right now? Data must be copied all the time, or it must come from somewhere else.',
    really: {
      text: 'Uber had a clever idea for this. From time to time, they sent a small locked summary of the ride to the phone of the driver. When a building stopped, the phones talked to the other building. It did not know these rides. So it asked each phone: "Please give me the summary." The phones of the drivers were the backup.',
      links: [DISPATCH],
    },
    facts: { users: { rps: 3800, staticPct: 45, readPct: 85, nearPct: 40, rides: true, retries: 0 }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 } },
    own: { bikes: { rps: 1200 } },
    needsExternal: true,
    network: true,
    events: [{ at: 20, kind: 'lb', id: 'lb', action: 'destroy', say: 'A digging machine cut the cable of the first building' }],
    enter: (c) => c.set('name', { ttl: 5 }).set('app', { slots: 200 }),
    solve: (c) => c.add('server', 'app2', 'Second building', { slots: 200 }).link('name>app2', 'app2>db', 'app2>db2', 'app2>geo', 'app2>orders').set('app2', { hold: true, payOnce: true }).set('name', { routing: 'failover' }),
  },
  {
    id: 'are-you-there', level: 'Advanced', title: 'Where is he now?', year: '2016',
    stage: 2, income: 12000000, customers: 20000000,
    story: 'People who wait for a motorbike look at the map all the time. Their phones ask every 3 seconds: "Where is he now?" 36,000 people are waiting for a ride at this moment. So your servers get 12,000 questions a second. Most of the time, the answer is: "Still at the red light."',
    win: 'The dot moves by itself now. People saw their driver stop and buy a sugar cane juice.',
    goals: { success: 0.99, p95: 300, cost: 1500 },
    hints: [
      'Count the requests. How many of them are real rides, and how many only ask if there is something new?',
      'It is better when your side calls the phone, and only when the driver has really moved.',
      'Look under Speed for the part that keeps a line open to every phone. Connect your name to it, and connect it to the Map index.',
      'One machine keeps 10,000 lines open. You need 4 machines.',
    ],
    lesson: 'Asking again and again is called polling. It is easy to build, but it is a lot of work for nothing, and it makes the battery of the phone empty. With an open line, you send something only when it is new. This is called push. It is cheaper for you, for the phone, and for people who pay for each megabyte.',
    really: {
      text: 'At one time, 80% of all requests from the Uber app were such questions: "Is there something new?" So they built a system that sends news to the phones. It is called RAMEN, like the soup. It uses less battery and less data, and this is important in many countries.',
      links: [{ title: 'Uber: The real-time push platform', url: 'https://www.uber.com/en-US/blog/real-time-push-platform/' }],
    },
    facts: { users: { rps: 3900, staticPct: 45, readPct: 85, nearPct: 40, rides: true, retries: 0, watchers: 36000 }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 } },
    own: { bikes: { rps: 1500 } },
    needsExternal: true,
    network: true,
    enter: (c) => c.set('name', { routing: 'failover', ttl: 5 }),
    solve: (c) => c.add('live', 'live', 'Real-time server', { copies: 4 }).link('name>live', 'live>geo'),
  },
  {
    id: 'midnight', level: 'Advanced', title: 'Ten seconds to midnight', year: '2017',
    stage: 2, income: 30000000, customers: 45000000,
    story: 'It is New Year\'s Eve, and the biggest night of the year. Every driver is on the street, and all their phones say "I am here". At midnight, everybody kisses somebody, and then everybody wants to go home. More and more people come, until the test ends. You have every part you need. But one of them is too small.',
    win: 'Everybody came home. Your team watched the numbers, and it was the most boring night of the year.',
    goals: { success: 0.98, p95: 400, cost: 2100 },
    hints: [
      'You do not need a new part. Run the test, and look for the first part that gets full.',
      'All drivers send their place, and all people ask who is near. Which part does all of this work?',
      'Select the Map index, and give it 5 machines.',
    ],
    lesson: 'For the biggest night, you cannot buy machines at midnight. So look at last year, guess how many people will come, and add some more. Then test it before: send as many false requests to your own system. When the night is boring, you did it right.',
    really: {
      text: 'For Uber, New Year\'s Eve is one of the biggest nights of the year, together with Halloween. In 2017, their engineers told that they use Halloween as a test for New Year\'s Eve. They also taught a model to guess how many rides each city will need.',
      links: [{ title: 'Uber: An uneventful New Year\'s Eve', url: 'https://www.uber.com/us/en/blog/nye/' }, { title: 'Uber: Guessing extreme events', url: 'https://www.uber.com/blog/neural-networks/' }],
    },
    facts: { users: { rps: 6500, staticPct: 45, readPct: 90, nearPct: 65, rides: true, retries: 0, watchers: 36000, pattern: 'ramp' }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 }, geo: { crowd: 1200 } },
    own: { bikes: { rps: 3000 } },
    needsExternal: true,
    network: true,
    enter: (c) => c.set('app', { copies: 4 }),
    solve: (c) => c.set('geo', { copies: 5 }),
  },
  {
    id: 'too-many-dots', level: 'Advanced', title: 'Too many dots', year: '2018',
    stage: 3, income: 60000000, customers: 90000000,
    story: 'You now work in the biggest cities of the world. On your map, there is one square for each district. In the beginning, a square had 100 motorbikes. Now it has 9,000. When somebody asks "Who is near me?", your Map index looks at all 9,000. But only the ten on the next corner are interesting. You could buy ten times more machines. Or you could think again.',
    win: 'It finds the nearest driver faster than he can put on his helmet.',
    goals: { success: 0.99, p95: 300, cost: 2000 },
    hints: [
      'The Map index looks at everybody in a square. How could it look at fewer people?',
      'When a square is too big, there are too many drivers in it. When it is too small, you must open too many squares.',
      'You do not need a new part. Select the Map index, and look at "Size of the squares".',
      'Choose "One for each street".',
    ],
    lesson: 'An index is only good when it fits to your data. The same squares were right for a small town, and they are wrong for a very big city. So test an index again when you grow. Many systems use small squares in the city, and big ones in the countryside, where nobody lives.',
    really: {
      text: 'In 2018, Uber gave its map system to everybody for free. It is called H3. It does not use squares, but hexagons, like the honey of bees. Every neighbour of a hexagon is at the same distance, so it is easy to look at everything around you. There are big ones and small ones, and Uber uses them for prices too.',
      links: [{ title: 'Uber: H3, a map made of hexagons', url: 'https://www.uber.com/blog/h3/' }],
    },
    facts: { users: { rps: 6500, staticPct: 45, readPct: 90, nearPct: 45, rides: true, retries: 0, watchers: 36000 }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 }, geo: { crowd: 9000 } },
    own: { bikes: { rps: 3000 } },
    needsExternal: true,
    network: true,
    enter: (c) => c.set('app', { copies: 4 }).set('geo', { copies: 5 }),
    solve: (c) => c.set('geo', { cell: 'street' }),
  },
  {
    id: 'ghost-rides', level: 'Advanced', title: 'The driver who never moved', year: '2019',
    stage: 3, income: 90000000, customers: 140000000,
    story: 'You pay a bonus to drivers who do many rides. One driver did 90 rides yesterday. But his motorbike was in front of his house all day. He has ten phones on a table. Some are "drivers" and some are "riders", and a program tells them a false place. All of these are real phones with real accounts. You paid for rides that never happened.',
    win: 'The ghosts are gone. The bonus now goes to people who really drive.',
    goals: { success: 0.99, p95: 300, cost: 2150, stolen: 150 },
    hints: [
      'These are real phones with real passwords. So a check at the door does not help. What looks strange, if you watch them for some time?',
      'Look under Security for the part that watches what people do, and notices strange things.',
      'Add Threat detection, and connect it to the app server and to the server in the second building.',
      'It first watches for 10 seconds. Set "Acts after" to 3 seconds.',
    ],
    lesson: 'Some thieves do not break in. They use your rules against you. You find them by looking at patterns: a motorbike that is faster than an aeroplane, ten accounts on one table, or a rider who always gets the same driver. The computer can notice this, but let a person look too, before you punish an honest driver.',
    really: {
      text: 'Grab had this problem in Southeast Asia. Some drivers used programs that give a false place, or many phones and many accounts to get a bonus. In Indonesia, people call such fake rides "opik". In 2019, Grab had 120 people who worked against it, and also gave its system to other companies.',
      links: [{ title: 'Malay Mail, 2019: Drivers use fake places to trick Grab', url: 'https://www.malaymail.com/news/money/2019/05/17/drivers-use-gps-spoofing-fake-apps-to-defraud-grab-says-ride-sharing-firm/1754081' }, { title: 'Grab: Why technology against cheating matters', url: 'https://medium.com/grab/why-anti-fraud-technology-is-the-secret-sauce-to-winning-ride-hailing-platforms-2ae60a12ab75' }],
    },
    facts: { users: { rps: 6600, staticPct: 45, readPct: 90, nearPct: 45, rides: true, retries: 0, watchers: 36000 }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 }, geo: { crowd: 9000 }, attacker: { attack: 'ghost', rps: 20, addresses: 300, delay: 5 } },
    own: { bikes: { rps: 3000 } },
    needsExternal: true,
    network: true,
    enter: (c) => c.add('attacker', 'ghosts', 'Ten phones on a table'),
    solve: (c) => c.add('detect', 'detect', 'Threat detection', { after: 3 }).link('detect>app', 'detect>app2'),
  },
  {
    id: 'how-long', level: 'Advanced', title: 'When will I be home?', year: '2022',
    stage: 3, income: 150000000, customers: 200000000,
    story: 'Before people press the button, they ask one thing: "When will I be home?" Until now, you measured the way on the map. But the map does not know that a school closes at five, that a street is under water, or that there is a wedding tent on the road. Somebody must learn this from millions of old rides. Your servers cannot guess.',
    win: '"You are home at 17:42." The door opened at 17:41. Dinner was still warm.',
    goals: { success: 0.99, p95: 500, cost: 6000 },
    hints: [
      'No database has this answer, because the ride did not happen yet. Some part must guess it, from rides like this one.',
      'Look under AI. A model that you rent is slow, and you pay for each question. You have hundreds of questions a second.',
      'You can run a model on your own machines. Add your own AI server. Connect the app server to it, and also the server in the second building.',
      'One machine works on 24 answers at the same time. If they are waiting, add a machine.',
    ],
    lesson: 'A good way is to use both: the map first calculates the time, and then a model corrects it. The model learned from old rides how wrong the map usually is, at this place and at this hour. If the model stops one day, you still have the answer of the map. So the smart part makes things better, but nothing depends on it alone.',
    really: {
      text: 'In 2022, Uber told how it guesses the time. First, a normal program finds the way and calculates the time. Then a model, called DeepETA, corrects this number. It must answer in a few milliseconds. The arrival time is used for many things: for the price, for choosing the driver, and for food that should arrive warm.',
      links: [{ title: 'Uber: DeepETA, how Uber predicts arrival times', url: 'https://www.uber.com/blog/deepeta-how-uber-predicts-arrival-times/' }],
    },
    facts: { users: { rps: 6700, staticPct: 45, readPct: 90, nearPct: 45, askPct: 20, keys: 60000, rides: true, retries: 0, watchers: 36000 }, server: { ms: 60, slots: 200 }, storage: { latency: 60 }, db: { slots: 5, readMs: 2, writeMs: 8 }, lb: { algorithm: 'round' }, worker: { ms: 30 }, external: { latency: 250, errorPct: 0, limit: 0 }, geo: { crowd: 9000 }, gpu: { ms: 80 }, model: { limit: 0, errorPct: 0 } },
    own: { bikes: { rps: 3000 } },
    needsExternal: true,
    network: true,
    enter: (c) => c,
    solve: (c) => c.add('gpu', 'gpu', 'Own AI server', { copies: 4, slots: 24 }).link('app>gpu', 'app2>gpu'),
  },
];

const at = (id: string) => STORIES.findIndex((s) => s.id === id);
/** These settings are part of a chapter. Before it, nobody sees them. */
const LATER: [from: string, kind: Kind, cfg: Config][] = [
  ['same-driver', 'server', { hold: false }], ['price-of-rain', 'server', { surge: false }], ['paid-twice', 'server', { payOnce: false }], ['too-many-dots', 'geo', { cell: 'area' }],
];
/** Every database keeps its size in this story, so the answer is never "buy more of the same". */
const readied: Story[] = STORIES.map((s, i) => {
  const facts: Story['facts'] = { ...s.facts, db: { replicas: 0, ...s.facts.db } };
  for (const [from, kind, cfg] of LATER) if (i < at(from)) facts[kind] = { ...facts[kind], ...cfg };
  return { door: 'name', says: WORDS, ...s, facts };
});

/** What each chapter cannot do without, from the chapter after the one that brings it. */
const NEEDS: [from: string, ...ids: string[]][] = [
  ['lost-notebook', 'name', 'host', 'app'], ['moving-dots', 'db'], ['same-driver', 'bikes', 'geo'], ['price-of-rain', 'lb'], ['slow-friday', 'bank'], ['every-trip', 'pay', 'orders'], ['lights-out', 'db2'], ['midnight', 'live'], ['ghost-rides', 'app2'],
];
export const RIDES: Challenge[] = chaptersOf('dopme', readied, (i) => [MAIN_USERS, ...NEEDS.filter(([from]) => i >= at(from)).flatMap(([, ...ids]) => ids)]);

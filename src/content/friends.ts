import { chaptersOf, type Challenge, type Stage, type Story } from './challenges';
import { MAIN_USERS } from './growth';
import type { Config, Kind } from '../engine/types';

/**
 * The story of FriendBook, a website for friends that never existed. Its problems did: every chapter follows something
 * that happened at Facebook, and ends with what they really did. The numbers in the game are examples.
 */
export const FRIEND_STAGES: Stage[] = [
  { name: 'A student room', about: 'One small computer next to a bed, and a whole university that wants to see who is new.', building: 8 },
  { name: 'A house full of screens', about: 'Everybody may join now. They bring their friends, their chats and billions of photos.', building: 2 },
  { name: 'A small city', about: 'A thousand million people. When one part makes a mistake here, the whole world sees it.', building: 3 },
  { name: 'The whole world', about: 'People use you to talk to their family. So you must keep out the fake ones, and you may never disappear.', building: 4 },
];

const WORDS: [RegExp, string][] = [
  [/look up a price/g, 'look up a profile'], [/keep an order/g, 'save a post'], [/take an order/g, 'save a post'],
  [/price look-?ups/gi, 'profile look-ups'], [/price lookup/g, 'profile look-up'], [/Orders and prices/g, 'Posts and profiles'],
  [/Map updates/g, 'Chat updates'], [/map updates/g, 'chat updates'], [/map update/g, 'chat update'], [/people are watching/g, 'people are chatting'],
  [/questions to the assistant/g, 'lists that must be put in order'], [/question to the assistant/g, 'list that must be put in order'], [/\bQuestions\b/g, 'Lists in order'], [/Customers ask questions, and nobody is there to answer them/g, 'People want to see the best posts first, and no part can choose them'],
  [/prices, orders/g, 'profiles, posts'], [/live map/g, 'chat'],
  [/new orders/g, 'new posts'], [/\borders\b/g, 'posts'], [/\bOrders\b/g, 'Posts'], [/an order\b/g, 'a post'], [/\border\b/g, 'post'],
  [/customers/g, 'people'], [/Customers/g, 'People'],
];

const STORIES: Story[] = [
  {
    id: 'one-school', level: 'Beginner', title: 'One small computer', year: '2004',
    stage: 0, income: 85, customers: 1200,
    story: 'You made a small website for your university. Students can see who studies with them, and write something about themselves. You rent the smallest computer for it. On the first evening, everybody tells their friends. Now the computer works on 10 requests at the same time, and all others must wait.',
    win: 'More than a thousand students joined on the first day.',
    goals: { success: 0.99, p95: 400, cost: 60 },
    hints: [
      'Click the app server while the test runs. It is full, and requests are waiting.',
      'For one school, you do not need a second computer. A bigger one is enough. Look at its settings.',
      'Set "Requests at once" to 25. Do not make it bigger than you need, because it costs more.',
    ],
    lesson: 'Start simple. One server and one database are enough for a new idea. When they are full, first rent a bigger machine. This is called scaling up. It takes five minutes, and you do not change your program.',
    really: {
      text: 'The real website opened on 4 February 2004, for the students of Harvard only. At the beginning, one rented computer did everything: it ran the website, and it kept the data in a database called MySQL.',
      links: [{ title: 'AP: Key dates in the history of Facebook', url: 'https://phys.org/news/2014-02-timeline-key-dates-facebook-year.pdf' }, { title: 'Alexander Jarvis: How Facebook did things that do not scale', url: 'https://www.alexanderjarvis.com/facebook-doing-things-that-dont-scale/' }],
    },
    facts: { users: { rps: 220, staticPct: 30, readPct: 80, keys: 2000 }, server: { ms: 60 }, db: { slots: 5 } },
    enter: (c) => c.add('users', 'users', 'People').add('dns', 'name', 'Your name (DNS)').add('server', 'app', 'App server', { slots: 10 }).add('db', 'db').link('users>name', 'name>app', 'app>db'),
    solve: (c) => c.set('app', { slots: 25 }),
  },
  {
    id: 'many-schools', level: 'Beginner', title: 'Thirty schools', year: '2004',
    stage: 0, income: 700, customers: 150000,
    story: 'Thirty universities want your website now. You rented a much bigger computer for your program, and it has room. But students write all day: about themselves, and to their friends. Every word goes into one database. It can do only 5 things at the same time, and now it is full.',
    win: 'Thirty schools use your website, and there is room for more.',
    goals: { success: 0.99, p95: 400, cost: 170 },
    hints: [
      'Most of the work is writing. What if not everybody had to write into the same place?',
      'A student in Boston almost never looks at a student in California. So their data does not have to be together.',
      'Add a second database, and connect the app server to it. Then each one keeps half of the students.',
    ],
    lesson: 'When one database cannot write fast enough, you can split the data. One part of the people lives in the first database, and the others live in the second one. This is called sharding. It works best when people in one part rarely need data from the other part.',
    really: {
      text: 'In the first years, each university had a MySQL database of its own. When a new school came, they gave it a new one. This was easy, because in the beginning people could only see students of their own school. Many years later, their data was still in MySQL, split into very many parts.',
      links: [{ title: 'Alexander Jarvis: How Facebook did things that do not scale', url: 'https://www.alexanderjarvis.com/facebook-doing-things-that-dont-scale/' }, { title: 'Facebook: TAO, the power of the graph', url: 'https://engineering.fb.com/2013/06/25/core-data/tao-the-power-of-the-graph/' }],
    },
    facts: { users: { rps: 600, staticPct: 30, readPct: 40, keys: 10000 }, server: { ms: 60, slots: 100 }, db: { slots: 5 } },
    enter: (c) => c.set('app', { slots: 100 }),
    solve: (c) => c.add('db', 'db2', 'Second database').link('app>db2'),
  },
  {
    id: 'same-profiles', level: 'Beginner', title: 'Who looks at whom?', year: '2005',
    stage: 0, income: 6000, customers: 2500000,
    story: 'Students do not only write. Most of the time, they look at other people. They open the same popular profiles again and again. To show one profile, a database must look in many places, and this takes a long time. It does the same work a thousand times a day, for the same page.',
    win: 'Popular profiles open at once. Your databases have time again.',
    goals: { success: 0.99, p95: 300, cost: 230 },
    hints: [
      'The profile of a popular student did not change since one minute ago. Why does the database look for it again?',
      'Some part could remember the profiles that people opened a moment ago. Look under Speed.',
      'Add a cache, and connect the app server to it. Keep both databases connected.',
      'Let the cache hold 5,000 items, so that more profiles fit in.',
    ],
    lesson: 'Most websites read much more than they write. And people want to read the same things. A cache keeps these answers in memory, so your database works only once. When a profile changes, the server deletes the old one from the cache.',
    really: {
      text: 'In 2005, they put a cache called Memcache in front of their databases. It worked so well that it grew for many years. In 2013, they wrote that it answers more than a thousand million requests each second.',
      links: [{ title: 'Facebook: TAO, the power of the graph', url: 'https://engineering.fb.com/2013/06/25/core-data/tao-the-power-of-the-graph/' }, { title: 'NSDI 2013: Scaling Memcache at Facebook', url: 'https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala' }],
    },
    facts: { users: { rps: 1000, staticPct: 30, readPct: 90, keys: 10000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 20 } },
    enter: (c) => c,
    solve: (c) => c.add('cache', 'cache', 'Cache', { size: 5000 }).link('app>cache'),
  },
  {
    id: 'first-photos', level: 'Beginner', title: 'Show me your photos', year: '2005',
    stage: 0, income: 20000, customers: 6000000,
    story: 'People want to show more than one photo. So from today, everybody can add as many photos as they like. All photos lie on one web host. But your people live in many cities, and a photo needs a long time to come to them. The page is there, and the photos are not.',
    win: 'Photos now open fast in every city. Everybody looks at them, even your mother.',
    goals: { success: 0.99, p95: 300, cost: 280 },
    hints: [
      'A photo is the same for everybody who looks at it. Does it have to come from far away each time?',
      'You need copies of the photos in many cities. Look under Traffic.',
      'Add a CDN. Connect your name to it. Then connect the CDN to the web hosting and to the app server.',
      'Remove the old lines from your name to the web hosting and to the app server.',
    ],
    lesson: 'A photo is much bigger than a text, and it never changes. So keep copies near the people. A CDN does this for you, in many cities. Your own machines then only send a photo when the CDN does not have it.',
    really: {
      text: 'In October 2005, people got photo albums with room for as many pictures as they wanted. At that time, other websites allowed only a few. For years, most photos came from the CDNs of other companies.',
      links: [{ title: 'The Harvard Crimson, 2005: Smile, you are on Facebook', url: 'https://thecrimson.com/article/2005/10/25/smile-youre-on-facebook-procrastinators-on' }, { title: 'Facebook: Needle in a haystack', url: 'https://engineering.fb.com/2009/04/30/core-infra/needle-in-a-haystack-efficient-storage-of-billions-of-photos/' }],
    },
    facts: { users: { rps: 1200, staticPct: 60, readPct: 90, keys: 10000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 20 }, storage: { latency: 400 }, cdn: { hitPct: 97 } },
    enter: (c) => c.add('storage', 'host', 'Photos').link('name>host'),
    solve: (c) => c.add('cdn', 'cdn').cut('name>host', 'name>app').link('name>cdn', 'cdn>host', 'cdn>app'),
  },
  {
    id: 'friends-news', level: 'Intermediate', title: 'What is new?', year: '2006',
    stage: 1, income: 90000, customers: 9000000,
    story: 'Until now, people had to open the page of each friend to see if there is something new. Today you give them one page with the news of all friends. Everybody likes it. But to make one such page, your databases must look for the posts of many friends. This is 12 times more work than a profile.',
    win: 'One page shows everything that is new. People open it many times a day.',
    goals: { success: 0.99, p95: 300, cost: 420 },
    hints: [
      'A cache does not help here, because everybody has other friends. So each page is different.',
      'What if the newest posts were not spread over the databases, but lay ready in one place that is made for this?',
      'Look under Speed for the part that keeps the newest posts ready to read.',
      'Add a Feed store, and connect the app server to it. The databases stay, because they keep the old posts.',
    ],
    lesson: 'Some questions are slow for a normal database, because the answer is in many places. Then build a second store that is made for one question. It has a copy of the data in another form. This costs memory and some extra work for each new post, but reading is fast.',
    really: {
      text: 'The News Feed came on 6 September 2006. At first, many people were angry about it, and wanted the old website back. But they also used it much more than before. In 2012, this system answered 10 thousand million requests each day, in 60 ms on average.',
      links: [{ title: 'Wikipedia: Feed', url: 'https://en.wikipedia.org/wiki/Feed_(Facebook)' }, { title: 'Facebook: How the feed servers work', url: 'https://engineering.fb.com/2015/03/10/production-engineering/serving-facebook-multifeed-efficiency-performance-gains-through-redesign/' }],
    },
    facts: { users: { rps: 1300, staticPct: 55, readPct: 90, feedPct: 40, keys: 10000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 20 }, storage: { latency: 120 }, cdn: { hitPct: 97 } },
    enter: (c) => c,
    solve: (c) => c.add('feed', 'feed').link('app>feed'),
  },
  {
    id: 'open-door', level: 'Intermediate', title: 'Everybody may come in', year: '2006',
    stage: 1, income: 400000, customers: 12000000,
    story: 'Until today, only students could join. Now everybody can, if they are 13 or older. Three times more requests arrive. You already have the biggest computer that you can rent, and it is full. A second one would help, but nobody would send people to it.',
    win: 'Parents, teachers and grandmothers joined. Your students are not sure about this.',
    goals: { success: 0.99, p95: 300, cost: 680 },
    hints: [
      'There is no bigger computer. So you need more of them. But who shares the work between them?',
      'Look under Traffic for the part that shares requests between servers.',
      'Put a load balancer between the CDN and the app server. Then give the app server 3 copies.',
    ],
    lesson: 'One machine always has a limit. Many machines do not. For this, each server must be able to help each person. So a server keeps nothing for itself: all data is in the databases and in the cache. Then you can add a server at any time.',
    really: {
      text: 'On 26 September 2006, the website opened for everybody who was 13 or older. Two years later, it had 100 million people. Today, their own load balancer is called Katran. Everybody can look at its program and use it for free.',
      links: [{ title: 'AP: Key dates in the history of Facebook', url: 'https://phys.org/news/2014-02-timeline-key-dates-facebook-year.pdf' }, { title: 'Facebook: Open-sourcing Katran', url: 'https://engineering.fb.com/2018/05/22/open-source/open-sourcing-katran-a-scalable-network-load-balancer/' }],
    },
    facts: { users: { rps: 4500, staticPct: 60, readPct: 92, feedPct: 30, keys: 10000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 10 }, storage: { latency: 120 }, cdn: { hitPct: 97 }, lb: { algorithm: 'round' } },
    enter: (c) => c,
    solve: (c) => c.add('lb', 'lb').before('app', 'lb').set('app', { copies: 3 }),
  },
  {
    id: 'say-hello', level: 'Intermediate', title: 'Hello, are you there?', year: '2008',
    stage: 1, income: 2000000, customers: 70000000,
    story: 'Friends want to talk to each other on your website. So you build a chat. But a phone does not know when a new message comes. So every 3 seconds, it asks your servers: "Is there something new?" 15,000 people have the chat open. Nearly always, the answer is no.',
    win: 'Messages arrive at once. "Hello" was the first one, and "Who is this?" was the second.',
    goals: { success: 0.99, p95: 300, cost: 830 },
    hints: [
      '15,000 phones ask every 3 seconds. That is 5,000 questions a second, for nothing.',
      'It is better when nobody has to ask. Your side could call the phone when there is a message.',
      'Look under Speed for the part that keeps a line open to every phone. Connect your name to it, and connect it to a database.',
      'One machine keeps 10,000 lines open. You have 15,000 people in the chat, so you need 2 machines.',
    ],
    lesson: 'For a normal page, people ask and you answer. For a chat, this is the wrong way round. So the phone opens one line and keeps it open (a WebSocket). When a message comes, you send it through this line. An open line needs very little work, but you need room for all of them.',
    really: {
      text: 'The first version of the chat was made in one night in January 2007. Before it opened, they made a secret test: the pages of real people already sent chat requests, but nobody could see a chat. This is called a dark launch. In April 2008, all 70 million people got the chat within a few weeks.',
      links: [{ title: 'Facebook: Facebook Chat', url: 'https://engineering.fb.com/2008/05/13/web/facebook-chat/' }],
    },
    facts: { users: { rps: 4600, staticPct: 60, readPct: 92, feedPct: 30, keys: 10000, watchers: 15000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 10 }, storage: { latency: 120 }, cdn: { hitPct: 97 }, lb: { algorithm: 'round' } },
    enter: (c) => c,
    solve: (c) => c.add('live', 'live', 'Real-time server', { copies: 2 }).link('name>live', 'live>db'),
  },
  {
    id: 'photo-mountain', level: 'Intermediate', title: 'A mountain of photos', year: '2009',
    stage: 1, income: 9000000, customers: 200000000,
    story: 'You have billions of photos now. The CDN only keeps the popular ones. But people also open old photos, from a birthday three years ago, and those come from your own web hosting. Each photo is a small file. To find one, the disk must look in several places: Where is the list? Where is the file? How big is it?',
    win: 'Even the oldest photo opens fast. Some people would like to delete theirs now.',
    goals: { success: 0.99, p95: 400, cost: 830 },
    hints: [
      'Look at your photos while the test runs. How many can it find in one second, and how many do people ask for?',
      'The slow thing is not sending a photo. It is finding it. What if the disk had to look only once?',
      'You do not need a new part. Select the web hosting with the photos, and look at its settings.',
      'Turn on "Pack small files together".',
    ],
    lesson: 'A disk is good at reading one big file, and bad at finding many small ones. So put a million photos into one big file. Then keep a small list in memory that says where each photo begins. Now one look on the disk is enough. This is a good trick for every system with many small files.',
    really: {
      text: 'In April 2009, they had 15 thousand million photos, each in four sizes. In the busiest moments, people looked at 550,000 of them each second. The old system needed several looks on the disk for one photo. So they built a new one, called Haystack. It puts many photos into one big file, as in this chapter.',
      links: [{ title: 'Facebook: Needle in a haystack', url: 'https://engineering.fb.com/2009/04/30/core-infra/needle-in-a-haystack-efficient-storage-of-billions-of-photos/' }],
    },
    facts: { users: { rps: 5500, staticPct: 68, readPct: 92, feedPct: 30, keys: 10000, watchers: 15000 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 10 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    enter: (c) => c,
    solve: (c) => c.set('host', { packed: true }),
  },
  {
    id: 'the-repair', level: 'Advanced', title: 'The machine that wanted to help', year: '2010',
    stage: 2, income: 40000000, customers: 500000000,
    story: 'Your servers have a clever helper. When they get a wrong value, they ask the database again and again, until it is right. After 20 seconds, somebody saves a wrong value by mistake. He corrects it 5 seconds later. But now all servers ask, and ask, and ask. The databases are so busy that they can answer nobody. So the servers do not stop asking.',
    win: 'The databases got a moment of silence, and then everything worked again.',
    goals: { success: 0.94, p95: 400, cost: 830 },
    hints: [
      'The mistake was corrected after 5 seconds. So why does the website not come back? Look at how many questions arrive at the databases.',
      'A database that has too much to do does not need more questions. It needs a pause.',
      'You do not need a new part. Select the app server, and open all settings.',
      'Turn on "Circuit breaker". When half of the questions fail, the server stops asking for 5 seconds.',
    ],
    lesson: 'It is good to try again when something fails. But when everybody tries again at the same moment, the help becomes the problem. This is called a retry storm. So a system that repairs itself also needs a brake. A circuit breaker is such a brake: it stops asking for a short time, and then it tries once, carefully.',
    really: {
      text: 'On 23 September 2010, the website was down for about two and a half hours. A program looked for wrong values and replaced them. Then somebody saved a wrong value, and all servers wanted to repair it at the same time. The databases got hundreds of thousands of questions each second. In the end, they had to turn off the whole website, and let people come back slowly.',
      links: [{ title: 'Facebook: More details on today\'s outage', url: 'https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/' }],
    },
    facts: { users: { rps: 5600, staticPct: 68, readPct: 92, feedPct: 30, keys: 10000, watchers: 15000 }, server: { ms: 60, slots: 100, depTimeout: 300 }, db: { slots: 5, readMs: 7 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    events: [
      { at: 20, kind: 'cache', id: 'cache', action: 'restart', say: 'Somebody saved a wrong value' },
      { at: 20, kind: 'db', id: 'db', action: 'wrong', say: 'The servers ask for the right value' },
      { at: 20, kind: 'db', id: 'db2', action: 'wrong', say: 'And they ask again' },
      { at: 25, kind: 'db', id: 'db', action: 'noErrors', say: 'He corrects his mistake' },
      { at: 25, kind: 'db', id: 'db2', action: 'noErrors', say: 'The value is right again. But listen to the databases' },
    ],
    enter: (c) => c.set('app', { repair: true, breaker: false }),
    solve: (c) => c.set('app', { breaker: true }),
  },
  {
    id: 'the-star', level: 'Advanced', title: 'Two million followers', year: '2012',
    stage: 2, income: 120000000, customers: 1000000000,
    story: 'Your Feed store writes each new post into the news page of every friend. With 200 friends, this is quick. But now singers and football players join you. A singer has two million followers. She writes "Good morning", and your Feed store has to write this two million times. All other people must wait.',
    win: 'She wrote "Good morning" to two million people, and it took one short moment.',
    goals: { success: 0.98, p95: 300, cost: 1000 },
    hints: [
      'Two million people follow her. How many of them will really open their news page in the next minute?',
      'You write the post into two million pages, and nobody looks at most of them. You could also do this work later, and only for the pages that people open.',
      'Select the Feed store. Set "When it makes the page" to "Late: collect when somebody opens it".',
      'Now it has a little more work each time somebody opens the page. If it gets full, give it a second machine.',
    ],
    lesson: 'You can make a news page early or late. Early means: write each post into the page of every follower. Then reading is very fast, but a star costs too much. Late means: collect the posts when somebody opens the page. Both ways are used. Some companies mix them: early for normal people, and late for stars.',
    really: {
      text: 'In 2012, one of their engineers told how they compared the two ways. They chose the late one, and called it Multifeed. Some servers keep the newest posts of everybody in memory. Other servers ask them, collect the posts of your friends, and choose the best ones.',
      links: [{ title: 'Facebook: How the feed servers work', url: 'https://engineering.fb.com/2015/03/10/production-engineering/serving-facebook-multifeed-efficiency-performance-gains-through-redesign/' }, { title: 'Wikipedia: Feed', url: 'https://en.wikipedia.org/wiki/Feed_(Facebook)' }],
    },
    facts: { users: { rps: 6000, staticPct: 68, readPct: 92, feedPct: 30, keys: 10000, watchers: 15000, starPct: 5 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    enter: (c) => c.set('app', { depTimeout: 2000 }),
    solve: (c) => c.set('feed', { how: 'pull', copies: 2 }),
  },
  {
    id: 'friend-map', level: 'Advanced', title: 'The friends of my friends', year: '2013',
    stage: 2, income: 200000000, customers: 1100000000,
    story: 'People always ask the same thing: "Which people do my friends know?" Maybe they find a friend from school. But your databases keep friendships in long lists. To answer, they take your 200 friends. Then they look for the 200 friends of each of them. This is 30 times more work than a profile.',
    win: 'A man found his best friend from school after 30 years. They live in the same street.',
    goals: { success: 0.99, p95: 300, cost: 1180 },
    hints: [
      'This question is not about people. It is about the lines between people. A long list is a bad place for lines.',
      'Draw some people as points, and connect the friends with lines. Now it is easy to go from one to the next. There is a store that works like this.',
      'Look under Speed. Add a Friend map, and connect the app server to it.',
    ],
    lesson: 'Think about the question before you choose the store. For a list of posts, use a feed store. For lines between things, use a graph database. For everything else, a normal database is still the best start. Many big websites have several stores, and each one is good at one thing.',
    really: {
      text: 'In June 2013, they told about a system called TAO. It keeps people, pages and photos as points, and "is a friend of" or "likes" as lines between them. It answers a thousand million questions each second. The data itself is still in MySQL. TAO stands in front of it, and it is a cache that understands lines.',
      links: [{ title: 'Facebook: TAO, the power of the graph', url: 'https://engineering.fb.com/2013/06/25/core-data/tao-the-power-of-the-graph/' }, { title: 'ATC 2013: Facebook\'s distributed data store', url: 'https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson' }],
    },
    facts: { users: { rps: 6100, staticPct: 68, readPct: 92, feedPct: 30, friendsPct: 14, keys: 10000, watchers: 15000, starPct: 5 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    enter: (c) => c.set('feed', { copies: 2 }),
    solve: (c) => c.add('graph', 'graph').link('app>graph'),
  },
  {
    id: 'all-at-once', level: 'Advanced', title: 'All at the same moment', year: '2013',
    stage: 2, income: 260000000, customers: 1150000000,
    story: 'Your cache is very important now. But sometimes the machine must start again, and then it is empty. Today this happens three times. Each time, a thousand people want the same popular profile. It is not in the cache. So all thousand go to the database, and ask the same question at the same moment.',
    win: 'One went to the database, and the others waited a moment for him. It was faster for everybody.',
    goals: { success: 0.97, p95: 300, cost: 1000 },
    hints: [
      'A thousand people want the same thing. How many of them really have to go and get it?',
      'When you go shopping for your family, not everybody has to go. One goes, and the others wait.',
      'You do not need a new part. Select the cache, and look at its settings.',
      'Turn on "Only one asks".',
    ],
    lesson: 'When a popular value is missing in the cache, everybody runs to the database. This is called a cache stampede. The answer is a simple rule: the first one gets a ticket and may ask. The others wait a few milliseconds, and then they find the answer in the cache. This ticket is called a lease.',
    really: {
      text: 'In April 2013, they told how their cache works. When a value is missing, the cache gives a small ticket, called a lease, to one server. Only this server may ask the database. The others wait a moment and try the cache again.',
      links: [{ title: 'NSDI 2013: Scaling Memcache at Facebook', url: 'https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala' }],
    },
    facts: { users: { rps: 6200, staticPct: 68, readPct: 95, feedPct: 25, friendsPct: 10, keys: 300, watchers: 15000, starPct: 5 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 24 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    events: [15, 30, 45].map((at) => ({ at, kind: 'cache' as Kind, id: 'cache', action: 'restart' as const, say: 'The cache started again, and it is empty' })),
    enter: (c) => c,
    solve: (c) => c.set('cache', { oneAsks: true }),
  },
  {
    id: 'far-away', level: 'Advanced', title: 'The other side of the world', year: '2013',
    stage: 2, income: 300000000, customers: 1200000000,
    story: 'Half of your people live on the other side of the world. The CDN already shows them photos from a city near them. But for everything else, each question must travel to you, and the answer must travel back. This takes 250 ms, even when your servers are fast. You cannot make light faster.',
    win: 'In every country, the page now opens as fast as in your own street.',
    goals: { success: 0.99, p95: 300, cost: 1320 },
    hints: [
      'The way is too long, and you cannot make it shorter with a faster server. Something of yours must stand near these people.',
      'Add another app server, for the other side of the world. Select it, and change "Where it stands".',
      'Connect it to the same parts as your first app server: both databases, the cache, the Feed store and the Friend map. Your data is already copied to that place.',
      'Then connect your name (DNS) to the new server. Select your name, and choose "The nearest place".',
    ],
    lesson: 'Nothing is faster than light. So for people far away, you need a second place with servers and a copy of the data. Then most questions stay near the people. Writing is harder: one place must decide what is true, and the others get it a moment later. This is called replication.',
    really: {
      text: 'In June 2013, their first big building for servers outside the USA started to work. It is in Luleå, in the north of Sweden, where the air is cold and cools the machines. Before that, they already had copies of the data in several places in the USA. One of them was the main one, and the others copied it.',
      links: [{ title: 'Facebook: Luleå goes live', url: 'https://about.fb.com/news/2013/06/data-center-update-lulea-goes-live/' }, { title: 'NSDI 2013: Scaling Memcache at Facebook', url: 'https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala' }],
    },
    facts: { users: { rps: 6300, staticPct: 68, readPct: 92, feedPct: 30, friendsPct: 10, keys: 10000, watchers: 15000, starPct: 5, farPct: 50 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' } },
    network: true,
    enter: (c) => c.set('name', { ttl: 5 }),
    solve: (c) => c.add('server', 'app2', 'Far servers', { place: 'far' }).link('app2>db', 'app2>db2', 'app2>cache', 'app2>feed', 'app2>graph', 'name>app2').set('name', { routing: 'near' }),
  },
  {
    id: 'fake-people', level: 'Advanced', title: 'People who do not exist', year: '2018',
    stage: 3, income: 3000000000, customers: 2200000000,
    story: 'Somebody wrote a program that opens accounts. It makes 2,500 people every second, with names, photos and birthdays. None of them exists. They want to sell bad things, and tell lies. Each one also needs a place in your databases. Now real people have to wait behind them.',
    win: 'Millions of people disappeared today. Nobody misses them.',
    goals: { success: 0.97, p95: 400, cost: 1350 },
    hints: [
      'A program is fast, but it is not a person. What can a person do, and a program cannot do well?',
      'Each of these requests comes from another address. So it does not help to count how often one address asks.',
      'Look under Security for the part that asks each visitor to prove that they are a person.',
      'Add a Robot check. Put it between the CDN and the load balancer.',
    ],
    lesson: 'Fake accounts look like normal ones. So you check them at several places. At the door, you ask for a proof that this is a person. Later, you look at what the account does: a person does not write to 1,000 strangers in one hour. No check finds all of them, and each check also stops a few real people.',
    really: {
      text: 'In the first three months of 2018, they closed about 583 million fake accounts. Most of them were closed within minutes after somebody opened them. In the same time, they deleted 837 million pieces of spam.',
      links: [{ title: 'Facebook: How much we take down, and how much we miss', url: 'https://about.fb.com/news/2018/05/enforcement-numbers/' }],
    },
    facts: { users: { rps: 6400, staticPct: 68, readPct: 92, feedPct: 30, friendsPct: 10, keys: 10000, watchers: 15000, starPct: 5, farPct: 50 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' }, attacker: { attack: 'fake', rps: 2500, addresses: 10000, delay: 5 } },
    network: true,
    enter: (c) => c.add('attacker', 'robots', 'Fake people'),
    solve: (c) => c.add('captcha', 'captcha').before('lb', 'captcha'),
  },
  {
    id: 'what-first', level: 'Advanced', title: 'What do I see first?', year: '2021',
    stage: 3, income: 7000000000, customers: 2800000000,
    story: 'Your friends and groups write 2,000 new things for you each day. You have time for 100 of them. Which ones? A photo of your sister\'s baby is more important than the lunch of an old colleague. But your servers only know the time of each post. No part can guess what is important for you.',
    win: 'The baby came first. The lunch came later, much later.',
    goals: { success: 0.99, p95: 500, cost: 3100 },
    hints: [
      'No database can answer this, because the answer is not saved anywhere. Some part must guess it, from what this person liked before.',
      'Look under AI. A model that you rent is slow, and you pay for each question. You have hundreds of questions a second, all day.',
      'You can run a model on your own machines. Add your own AI server. Connect the app server to it, and also the far servers.',
      'One machine works on 24 lists at the same time. If lists are waiting, add a machine.',
    ],
    lesson: 'This is called ranking. The model gives a number to each post: how much will this person like it? Then the highest numbers come first. But be careful what you ask for. If you only count clicks, people get what makes them angry, because angry people click a lot.',
    really: {
      text: 'In January 2021, they told how the ranking works. For each person, there are more than a thousand posts that could be shown. Several models guess what you will do with each one: like it, write something about it, or hide it. All of this happens in the short moment before the page opens.',
      links: [{ title: 'Facebook: How machine learning ranks the News Feed', url: 'https://engineering.fb.com/2021/01/26/core-infra/news-feed-ranking/' }],
    },
    facts: { users: { rps: 6500, staticPct: 68, readPct: 92, feedPct: 30, friendsPct: 10, askPct: 30, keys: 60000, watchers: 15000, starPct: 5, farPct: 50 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' }, gpu: { ms: 150 }, model: { limit: 0, errorPct: 0 } },
    network: true,
    enter: (c) => c,
    solve: (c) => c.add('gpu', 'gpu', 'Own AI server', { copies: 2, slots: 24 }).link('app>gpu', 'app2>gpu'),
  },
  {
    id: 'lost-name', level: 'Advanced', title: 'The day you disappeared', year: '2021',
    stage: 3, income: 9000000000, customers: 2900000000,
    story: 'Your servers are fast, and your data is safe. After 20 seconds, a tired colleague types one wrong command. It changes your name (DNS), everywhere at the same time. Now nobody can find you. It is as if your website was never there. Even your own staff cannot get in, because their door cards ask the same name.',
    win: 'The wrong command reached a few people, and then it was gone. Nobody had to break a door.',
    goals: { success: 0.95, p95: 500, cost: 3100 },
    hints: [
      'Everything works, but nobody can find it. The change went to everybody at the same moment, and nobody tried it first.',
      'Look under "Keeping it alive" for the part that brings out a change step by step. It also works for your name.',
      'Add a Release pipeline, and connect it to your name (DNS).',
      'Let new versions go first to one in ten people. Then turn on "Go back when it breaks".',
    ],
    lesson: 'A program is not the only thing that can be broken by a change. A setting can be wrong too, and often nobody tests it. So treat every change in the same way: try it in one small place, look at it, and then go on. And keep a second way in, for the day when your own tools do not work.',
    really: {
      text: 'On 4 October 2021, the real website was gone for about six hours. During normal work, somebody ran a command, and it cut the lines between all of their buildings. A program should have stopped this command, but it had a mistake. Then their DNS servers took themselves off the internet. Staff could not use their tools, and some of them had problems to get into the buildings.',
      links: [{ title: 'Facebook: More details about the October 4 outage', url: 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/' }],
    },
    facts: { users: { rps: 6600, staticPct: 68, readPct: 92, feedPct: 30, friendsPct: 10, askPct: 30, keys: 60000, watchers: 15000, starPct: 5, farPct: 50 }, server: { ms: 60, slots: 100 }, db: { slots: 5, readMs: 5 }, storage: { latency: 60, disk: 300 }, cdn: { hitPct: 80 }, lb: { algorithm: 'round' }, gpu: { ms: 150 }, dns: { ttl: 5 }, model: { limit: 0, errorPct: 0 } },
    network: true,
    events: [{ at: 20, kind: 'dns', id: 'name', action: 'badRelease', say: 'Somebody typed one wrong command' }],
    enter: (c) => c,
    solve: (c) => c.add('release', 'pipe', 'Release pipeline', { firstTo: '10', rollback: true }).link('pipe>name'),
  },
];

const at = (id: string) => STORIES.findIndex((s) => s.id === id);
/** These settings are part of a chapter. Before it, nobody sees them. */
const LATER: [from: string, kind: Kind, cfg: Config][] = [
  ['photo-mountain', 'storage', { packed: false }], ['the-repair', 'server', { repair: false }], ['the-star', 'feed', { how: 'push' }],
  ['all-at-once', 'cache', { oneAsks: false }], ['far-away', 'server', { place: 'home' }], ['far-away', 'dns', { routing: 'simple' }],
];
/** Every database keeps its size in this story, so the answer is never "buy more of the same". */
const readied: Story[] = STORIES.map((s, i) => {
  const facts: Story['facts'] = { ...s.facts, db: { replicas: 0, ...s.facts.db } };
  for (const [from, kind, cfg] of LATER) if (i < at(from)) facts[kind] = { ...facts[kind], ...cfg };
  return { door: 'name', says: WORDS, ...s, facts };
});

/** What each chapter cannot do without, from the chapter after the one that brings it. */
const NEEDS: [from: string, ...ids: string[]][] = [
  ['many-schools', 'name', 'app', 'db'], ['same-profiles', 'db2'], ['first-photos', 'cache'], ['friends-news', 'host', 'cdn'], ['open-door', 'feed'], ['say-hello', 'lb'], ['photo-mountain', 'live'],
  ['all-at-once', 'graph'], ['fake-people', 'app2'], ['lost-name', 'gpu'],
];
export const FRIENDS: Challenge[] = chaptersOf('friendbook', readied, (i) => [MAIN_USERS, ...NEEDS.filter(([from]) => i >= at(from)).flatMap(([, ...ids]) => ids)]);

import { chaptersOf, type Challenge, type Stage, type Story } from './challenges';
import { MAIN_USERS } from './growth';
import type { Config, Kind } from '../engine/types';

/**
 * The story of LetterBox, an app for messages that never existed. Its problems did: every chapter follows something
 * that happened at WhatsApp or Telegram, and ends with what they really did. The numbers in the game are examples.
 */
export const LETTER_STAGES: Stage[] = [
  { name: 'You and your grandmother', about: 'Two phones, one server, and a grandmother who types with one finger.', building: 10 },
  { name: 'All your friends', about: 'Nobody pays for messages any more. So everybody writes.', building: 2 },
  { name: 'Many countries', about: 'Families with sixty uncles, and phones in every pocket.', building: 3 },
  { name: 'The whole world', about: 'Good words and bad words travel at the same speed.', building: 4 },
];

const WORDS: [RegExp, string][] = [
  [/look up a price/g, 'look for new messages'], [/keep an order/g, 'keep a message'], [/take an order/g, 'take a message'],
  [/Price look-?ups/g, 'Looks for new messages'], [/price look-?ups/g, 'looks for new messages'], [/price lookup/g, 'look for new messages'], [/prices, orders/g, 'messages'], [/Orders and prices/g, 'Messages'],
  [/friend suggestions/g, 'phone book searches'], [/Friend suggestions/g, 'Phone book searches'], [/friend suggestion/g, 'phone book search'],
  [/Map updates/g, 'Questions for news'], [/map updates/g, 'questions for news'], [/map update/g, 'question for news'], [/people are watching/g, 'phones wait for news'], [/live map/g, 'new messages'],
  [/pages and photos/g, 'photos'], [/Pages and photos/g, 'Photos'], [/page and photo/g, 'photo'], [/pages, photos/g, 'photos'],
  [/Accounts and data stolen/g, 'Messages in wrong hands'], [/secrets get out/g, 'messages from criminals arrive'], [/Nothing is stolen/g, 'No stranger reads a message'],
  [/Every write reaches the outside service/g, 'Every message rings the other phone'],
  [/new orders/g, 'new messages'], [/\borders\b/g, 'messages'], [/\bOrders\b/g, 'Messages'], [/an order\b/g, 'a message'], [/\border\b(?! of the| to)/g, 'message'],
  [/customers/g, 'people'], [/Customers/g, 'People'],
];
/** The word "order" also means which one comes first, and that one has to stay. */
const SAFE: [RegExp, string][] = [[/wrong order\b/g, 'wrong turn'], [/its order\b/g, 'its turn'], ...WORDS, [/wrong turn\b/g, 'wrong order'], [/its turn\b/g, 'its order']];

const GROWTH = { title: 'High Scalability: How WhatsApp grew to 500 million users', url: 'https://highscalability.com/how-whatsapp-grew-to-nearly-500-million-users-11000-cores-an/' };
const DESIGN = { title: 'High Scalability: The WhatsApp architecture', url: 'https://highscalability.com/the-whatsapp-architecture-facebook-bought-for-19-billion/' };

const SERVER = { ms: 60, slots: 50 };
const BELL = { latency: 120, errorPct: 0, limit: 0 };

const STORIES: Story[] = [
  {
    id: 'first-letter', level: 'Beginner', title: 'The first letter', year: '2009',
    stage: 0, income: 60, customers: 60,
    story: 'A text message costs ten cents, and your grandmother likes to talk. So you write an app: it sends letters over the internet, for free. It works on your phone, and it works on her phone. But the two phones cannot find each other. A phone has no fixed address, because it changes all the time. Somebody in the middle must take your letter and bring it to her.',
    win: 'Your grandmother sent her first letter: "Eat more." You sent back a photo of rice. No, wait. Photos do not work yet.',
    goals: { success: 0.99, p95: 300, cost: 40 },
    hints: [
      'Both phones know one thing: the name of your app. So the one in the middle must stand behind this name.',
      'Look under Basics for the part that runs your code.',
      'Add an app server, and connect your name to it.',
    ],
    lesson: 'Two phones nearly never talk to each other directly. Both of them talk to a server, and the server stands always at the same address. It is like a post office: you do not need to know where your grandmother is today. The post office knows.',
    really: {
      text: 'In 2009, Jan Koum started WhatsApp in California. First, it was not for messages at all. You only wrote one line next to your name, such as "I am at the gym". But friends began to answer each other with these lines. So he saw what people really wanted.',
      links: [{ title: 'App Institute: How WhatsApp started', url: 'https://appinstitute.com/whatsapp-before-they-were-famous' }],
    },
    facts: { users: { rps: 20, readPct: 55 }, server: { ...SERVER, slots: 25 } },
    memory: true,
    enter: (c) => c.add('users', 'users', 'People').add('dns', 'name', 'Your name (DNS)').link('users>name'),
    solve: (c) => c.add('server', 'app', 'App server', { slots: 25 }).link('name>app'),
  },
  {
    id: 'phone-was-off', level: 'Beginner', title: 'The phone was off', year: '2009',
    stage: 0, income: 160, customers: 400,
    story: 'Your grandmother switches off her phone at night, "because it also must sleep". You write to her at ten in the evening: "I am coming tomorrow!" Your server wants to bring the letter, but nobody opens the door. So it throws the letter away. The next day, you stand in front of her house, and she is at the market. One of five letters goes to a phone that is off.',
    win: 'At six in the morning, she switched on her phone, and nine letters fell out. She read all of them aloud.',
    goals: { success: 0.99, p95: 300, cost: 120, lost: 0 },
    hints: [
      'The server can only do one thing with a letter: bring it now. What does a post office do, when nobody is at home?',
      'Look under Speed. One part keeps things for phones that are not there.',
      'Add the Waiting room, and connect the app server to it.',
    ],
    lesson: 'First keep it, then bring it, and forget it only when it has arrived. This is called store and forward. It works for letters, for messages, and for every machine that is not always there. The sender does not have to wait, and the other one gets everything later.',
    really: {
      text: 'WhatsApp did exactly this. The server keeps a message in a line until the phone comes back. When the phone has it, the server deletes it. So they did not have to keep old messages of millions of people. This made the system small and cheap.',
      links: [DESIGN],
    },
    facts: { users: { rps: 40, readPct: 55, offPct: 20 }, server: { ...SERVER, slots: 25 } },
    memory: true,
    enter: (c) => c,
    solve: (c) => c.add('inbox', 'room', 'Waiting room').link('app>room'),
  },
  {
    id: 'ring-ring', level: 'Beginner', title: 'Nobody looks', year: '2009',
    stage: 0, income: 260, customers: 3000,
    story: 'The letters arrive now. But people only see them when they open the app, and they forget to open it. Your friend wrote "The house is on fire", and you saw it on Thursday. When an app is closed, the phone does not let it do anything. Only the company that made the phone can wake it up. They have a service for this, and you can send a message to it.',
    win: 'Ring! Your phone jumped on the table. It was your grandmother: "Why does it ring?"',
    goals: { success: 0.99, p95: 400, cost: 120 },
    hints: [
      'You cannot build this part yourself. It belongs to the companies that make the phones.',
      'Look for the part that you do not own, but that you can call.',
      'Add the Outside service, and connect the app server to it.',
    ],
    lesson: 'A closed app cannot listen, because this would make the battery empty. So each phone keeps only one line, to the company that made it. You give your news to this company, and it wakes the phone. This is called a push notification. You use the work of somebody else, but you cannot repair it when it breaks.',
    really: {
      text: 'In June 2009, Apple opened such a service for the iPhone. WhatsApp used it at once: when somebody changed the line next to his name, all friends got a ring. People began to use it like a chat. So the second version of WhatsApp was made for messages, and it soon had 250,000 users.',
      links: [{ title: 'CNBC: From a failed app to a giant', url: 'https://nbclosangeles.com/news/business/money-report/how-whatsapp-grew-from-near-failed-app-to-metas-next-monetization-push/2967383' }, { title: 'Cult of Mac: How Apple helped by accident', url: 'https://www.cultofmac.com/news/apple-accidentally-helped-create-19-billion-app' }],
    },
    facts: { users: { rps: 60, readPct: 55, offPct: 20 }, server: { ...SERVER, slots: 25 }, external: BELL },
    needsExternal: true,
    enter: (c) => c,
    solve: (c) => c.add('external', 'bell', 'Phone companies').link('app>bell'),
  },
  {
    id: 'who-is-here', level: 'Beginner', title: 'Who else is here?', year: '2010',
    stage: 0, income: 500, customers: 20000,
    story: 'New people open the app and see an empty page. They ask: "Which of my friends are here?" Every phone already has the answer in its phone book: 300 names, and 300 numbers. So the app sends these numbers to you, and asks which ones you know. But you do not know anybody. You have a room for letters, and no list of people.',
    win: 'People open the app, and eleven friends are already there. Nobody had to invite anybody.',
    goals: { success: 0.99, p95: 400, cost: 170 },
    hints: [
      'Letters come and go. But the number of a person stays for years. Where do you keep things that stay?',
      'Look under Basics for the part that saves things and can search in them.',
      'Add a database, and connect the app server to it.',
    ],
    lesson: 'An app for friends is empty without friends. The phone book solved this: it is a list of friends that everybody already has. But be careful with it. These are the numbers of people who never said yes to you. Ask first, send as little as possible, and do not keep what you do not need.',
    really: {
      text: 'WhatsApp used the phone number as the name of a person: no password, no user name, and no search for friends. If somebody was in your phone book, he was in your list. Later, this was also criticised, because WhatsApp got numbers of people who never used it. In 2024, they told how they save contacts now, so that they cannot read them.',
      links: [DESIGN, { title: 'Meta: Privacy-preserving storage for contacts', url: 'https://engineering.fb.com/tag/whatsapp/' }],
    },
    facts: { users: { rps: 80, readPct: 55, offPct: 20, friendsPct: 25 }, server: { ...SERVER, slots: 25 }, external: BELL, db: { slots: 10, readMs: 1 } },
    needsExternal: true,
    enter: (c) => c,
    solve: (c) => c.add('db', 'db', 'Phone numbers', { slots: 10 }).link('app>db'),
  },
  {
    id: 'anything-new', level: 'Intermediate', title: 'Anything new?', year: '2010',
    stage: 1, income: 1500, customers: 250000,
    story: 'A letter must arrive at once, or it is not a talk. So each open app asks your server every 3 seconds: "Anything new for me?" 24,000 people have the app open at this moment. This makes 8,000 questions a second, and nearly always the answer is "no". Your server says "no" all day long, and has no time for the letters.',
    win: 'Your friend is typing, and you see it. Now you also see when he stops typing, and this is worse.',
    goals: { success: 0.99, p95: 400, cost: 420 },
    hints: [
      'The phones ask because they cannot know. What if your side could speak first?',
      'For this, a line must stay open between the phone and you, also when nobody says anything.',
      'Look under Speed for the part that keeps lines open. Connect your name to it, and connect it to the Waiting room.',
      'One machine keeps 10,000 lines open. You need 3 machines.',
    ],
    lesson: 'There are two ways to get news: ask again and again, or keep a line open and wait. For a chat, the open line is better in every way. It is faster, it costs less, and it saves the battery. Most of these lines are silent, and this is fine. Silence costs nearly nothing.',
    really: {
      text: 'WhatsApp keeps one line open for each phone. They began with a program for chats that is free for everybody, called ejabberd, and changed it more and more. It is written in Erlang, a language that was made for telephone companies, where millions of calls happen at the same time.',
      links: [{ title: 'ProcessOne: It all started with ejabberd', url: 'https://process-one.net/blog/whatsapp-facebook-erlang-and-realtime-messaging-it-all-started-with-ejabberd' }, DESIGN],
    },
    facts: { users: { rps: 150, readPct: 55, offPct: 20, friendsPct: 15, watchers: 24000 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 } },
    needsExternal: true,
    enter: (c) => c.set('app', { slots: 50 }),
    solve: (c) => c.add('live', 'live', 'Real-time server', { copies: 3 }).link('name>live', 'live>room'),
  },
  {
    id: 'in-the-lift', level: 'Intermediate', title: 'In the lift', year: '2011',
    stage: 1, income: 3000, customers: 1000000,
    story: 'A man writes to his wife: "Do you want to marry me again?" She is in a lift, and the lift has thick walls. Your server sends the letter into the open line. The line is dead, but nobody told the server. It thinks: "Sent!", and forgets the letter. He waits for an answer the whole evening. 6 of 100 letters disappear like this, and nobody sees an error.',
    win: 'She said yes. She said it after 40 seconds, when the lift was up.',
    goals: { success: 0.99, p95: 400, cost: 460, lost: 0 },
    hints: [
      'The server believes that "sent" and "arrived" are the same. They are not. Who is the only one who knows that a letter has arrived?',
      'You do not need a new part. The phone of the wife must say something back.',
      'Select the app server, and turn on "Wait until the phone says I have it".',
    ],
    lesson: 'On the internet, silence means nothing. It can be good or bad. So the other side must say "I have it". This is called an acknowledgement. Without it, you send again. And because the same letter can then come twice, each letter has a number, and the phone throws the second one away.',
    really: {
      text: 'These are the small ticks in WhatsApp. When the phone of your friend has the message, it tells the server, and the server tells you. Then you see the second tick. Many people think that two ticks mean "he read it". They only mean "his phone has it". In 2014, the ticks also got blue, for "he read it", and not everybody was happy.',
      links: [DESIGN, { title: 'The Next Web, 2014: The blue ticks', url: 'https://thenextweb.com/news/whatsapp-finally-now-tells-messages-read' }],
    },
    facts: { users: { rps: 250, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 10, watchers: 24000 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 } },
    needsExternal: true,
    enter: (c) => c,
    solve: (c) => c.set('app', { ack: true }),
  },
  {
    id: 'wrong-order', level: 'Intermediate', title: 'First the answer, then the question', year: '2011',
    stage: 1, income: 9000, customers: 3000000,
    story: 'So many people write now that one server is not enough. You have three, and a load balancer gives each letter to another one. Then somebody reads on his phone: "Yes!" And after it: "Do you want to break up?" And after that: "Pizza today?" He sent them in another order. One of your servers was a little faster than the others.',
    win: 'Pizza first, then "Yes!". They are still together.',
    goals: { success: 0.99, p95: 500, cost: 480, mixed: 0 },
    hints: [
      'All letters could wait in one long line. But then a million people wait for each other. Who must really wait for whom?',
      'Two letters of different chats have nothing to do with each other. Only inside one chat, the order is important.',
      'You do not need a new part. Select the app server, and turn on "One line for each chat".',
    ],
    lesson: 'When many machines work at the same time, "first" and "second" get lost. To keep the order everywhere is slow. So find the smallest thing that needs it. Here, it is one chat. Inside a chat, everything goes one after the other. Between the chats, everything goes at the same time. Kafka and other systems have the same idea, and call it a partition key.',
    really: {
      text: 'WhatsApp uses this idea in many places. Everything that belongs to one record goes to the same small process, and this process does one thing after the other. So they need no locks, and nothing can overtake. At the same time, there are millions of such processes, and they do not wait for each other.',
      links: [GROWTH],
    },
    facts: { users: { rps: 900, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, chats: 80 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' } },
    needsExternal: true,
    enter: (c) => c.add('lb', 'lb').cut('name>app').link('name>lb', 'lb>app').set('app', { copies: 3 }),
    solve: (c) => c.set('app', { inOrder: true }),
  },
  {
    id: 'baby-photo', level: 'Intermediate', title: 'Look at this baby', year: '2011',
    stage: 1, income: 25000, customers: 9000000,
    story: 'You can send photos now. Your cousin has a new baby, and she sends 40 photos of it. In each one, it sleeps. A letter is as small as a grain of rice, but a photo is as big as a house. All photos go through the same servers as the letters. Seven of ten requests are photos now, and the letters wait behind the baby.',
    win: 'Everybody has seen the baby. It is still sleeping.',
    goals: { success: 0.99, p95: 500, cost: 450 },
    hints: [
      'Your servers do not look at the photos. They only carry them from one door to the other. Must they do this?',
      'The photo can lie in another place. Then the letter only says where it is.',
      'Look under Basics for the part that only keeps files. It is very cheap.',
      'Add File storage, and connect your name to it. The phones bring the photos there, and get them there.',
    ],
    lesson: 'Do not send big things on the way that is made for small things. The phone puts the photo into a file storage first, and gets back an address. Then it sends a small letter with this address. The other phone gets the photo itself. Your servers never touch it. Nearly every big system does this.',
    really: {
      text: 'WhatsApp works like this: the phone sends the photo to a server that is only for files. Then it sends a message with the link and a very small picture. So you see something blurry at once, and the real photo a moment later. On New Year\'s Eve 2013, people downloaded two billion photos. One of them was downloaded 32 million times.',
      links: [DESIGN, GROWTH],
    },
    facts: { users: { rps: 2600, staticPct: 70, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, chats: 80 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }),
    solve: (c) => c.add('storage', 'photos', 'File storage').link('name>photos'),
  },
  {
    id: 'sixty-uncles', level: 'Intermediate', title: 'Sixty uncles', year: '2012',
    stage: 2, income: 80000, customers: 25000000,
    story: 'Families make groups now. Your uncle writes "Happy New Year!" to a group of sixty people. For him, it is one letter. For you, it is sixty: sixty waiting rooms, and sixty phones that must ring. So a postman does this work now. But at midnight, all uncles write at the same time. The postman has no free hand, and your server must say no to the next uncle.',
    win: 'Sixty uncles said "Happy New Year!" to sixty uncles. This makes 3,600 letters, and all of them arrived.',
    goals: { success: 0.995, p95: 500, cost: 540, jobsLeft: 600 },
    hints: [
      'The uncle does not wait until the last cousin has the letter. He only wants to know that you took it.',
      'The letters could lie on a pile, and the postman takes one after the other. When there is much to do, the pile gets higher.',
      'Add a queue. Connect the app server to the queue, and the queue to the postman.',
      'Then remove the direct line from the app server to the postman.',
    ],
    lesson: 'One message to many people is called fan-out. It is small for the sender and big for you. So say "I have it" at once, and do the big work later. A queue makes a high mountain into a long, flat hill: the postman always has the same speed, and nobody is sent away.',
    really: {
      text: 'WhatsApp has groups since 2011. On New Year\'s Eve, there is always a new record. In 2014, 19 billion messages came in each day, but 40 billion went out, because one message to a group goes to many people. Their engineers watched the length of all lines inside of their system, and a growing line was the first sign of trouble.',
      links: [GROWTH],
    },
    facts: { users: { rps: 3200, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, chats: 80, groupPct: 30, pattern: 'spike' }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).add('worker', 'post', 'Postman', { copies: 2, slots: 28 }).cut('app>bell').link('app>post', 'post>room', 'post>bell'),
    solve: (c) => c.add('queue', 'orders', 'Pile of letters').link('app>orders', 'orders>post').cut('app>post'),
  },
  {
    id: 'million-lines', level: 'Advanced', title: 'A line for everybody', year: '2012',
    stage: 2, income: 250000, customers: 80000000,
    story: 'Every phone in the world wants an open line to you, day and night. You have 250,000 phones now, and one machine keeps 10,000 lines open. So you need 25 machines, and next month 50. But look at one of these lines: nearly all the time, nobody says anything. Why does a line that sleeps need so much room?',
    win: 'The same three machines keep all lines now. Your team ate the cake that was for the new machines.',
    goals: { success: 0.99, p95: 500, cost: 700 },
    hints: [
      'You can rent at most 12 of these machines. That is not enough. So one machine must do more.',
      'A sleeping line only needs a very small place in the memory. What else does it have with it?',
      'You do not need a new part. Select the Real-time server, and turn on "Very small lines".',
    ],
    lesson: 'Normally, it is cheaper to buy a machine than to pay people who make the program faster. But sometimes one number is everything. When you have millions of sleeping lines, and you save a little on each one, you save whole buildings. So first find out which number is important, and then work only on this one.',
    really: {
      text: 'This is the most famous thing that WhatsApp did. In the beginning, one server kept 200,000 lines open. Their goal was one million. They measured, repaired what was slow, and measured again. In January 2012, they wrote in their blog: "1 million is so 2011", and showed a machine with more than two million lines. So a team of about 50 people was enough for 450 million users.',
      links: [{ title: 'WhatsApp: 1 million is so 2011', url: 'https://blog.whatsapp.com/196/1-million-is-so-2011' }, DESIGN],
    },
    facts: { users: { rps: 3300, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, phones: 250000, chats: 80, groupPct: 20 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }),
    solve: (c) => c.set('live', { light: true }),
  },
  {
    id: 'burning-room', level: 'Advanced', title: 'Smoke in the waiting room', year: '2013',
    stage: 2, income: 700000, customers: 200000000,
    story: 'Your waiting room has two machines now, and each one keeps the letters of half of the people. After 30 seconds, one of them makes a sound like a frog, and then there is smoke. Thousands of letters waited there for phones that are off. For the sender, they had one tick: "The server has it." Now nobody has it.',
    win: 'Another machine burned. The twin went on, and nobody noticed it, only the cleaner.',
    goals: { success: 0.98, p95: 500, cost: 1000, lost: 0 },
    hints: [
      'There are two machines, but they are not copies. Each letter is on only one of them. What if one burns?',
      'Every letter should be in two places, before you say "I have it" to the sender.',
      'You do not need a new part. Select the Waiting room, and turn on "Each machine has a twin".',
    ],
    lesson: 'When you say "I have it", you make a promise. From this moment, the letter is your problem. So keep it in two places first, and say it then. More machines and copies are two different things: more machines help when there is much work, and copies help when one of them dies. Often you need both.',
    really: {
      text: 'In 2014, WhatsApp told how they do it: their machines stand in pairs, a first one and a second one. When one of them stops, the other does the work of both. They made these groups as small as possible, so a problem in one pair does not hurt the others.',
      links: [GROWTH],
    },
    facts: { users: { rps: 3400, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, phones: 250000, chats: 80, groupPct: 20 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    events: [{ at: 30, kind: 'inbox', id: 'room', action: 'killOne', say: 'One machine of the waiting room burns' }],
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }),
    solve: (c) => c.set('room', { twin: true }),
  },
  {
    id: 'all-come-back', level: 'Advanced', title: 'Everybody comes back', year: '2014',
    stage: 2, income: 2000000, customers: 450000000,
    story: 'After 15 seconds, somebody pulls the wrong cable, and your load balancer is gone. After 15 more seconds, the cable is back. Everything should be fine now. But it is not. All phones lost their connection, and each one tries again every second. When the door opens, all of them stand there at the same moment. Your servers fall down, the phones try again, and it never ends.',
    win: 'The cable was out for fifteen seconds. After it, the people came back one by one, like after a film.',
    goals: { success: 0.99, p95: 500, cost: 900 },
    hints: [
      'The cable is not the problem any more. Look at the number of requests after the cable is back. Who makes them?',
      'Ten thousand people cannot go through one door in one second. But they can in one minute.',
      'The app on the phones is also your program. It should wait a little, then longer, and each phone another time.',
      'Select the app server, and turn on "Phones wait before they try again".',
    ],
    lesson: 'After a break, the way back is often harder than the break. When all clients try again at the same time, they attack you, and they do not know it. So a good app waits: one second, two, four, eight. This is called backoff. And it adds a random time, so that not everybody comes in the same moment. This is called jitter.',
    really: {
      text: 'On 22 February 2014, only three days after Facebook said that it buys WhatsApp, WhatsApp was dark for 210 minutes. A router had a problem, and many machines lost each other and came back at the same time. The system went into a state that they had never seen: one line grew from zero to four million messages in seconds. In the end, they had to stop everything and start again.',
      links: [GROWTH, { title: 'TechCrunch, 2014: WhatsApp is down', url: 'https://techcrunch.com/?p=962136' }],
    },
    facts: { users: { rps: 3400, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, watchers: 24000, phones: 250000, chats: 80, groupPct: 20, stubborn: true }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    events: [{ at: 15, kind: 'lb', id: 'lb', action: 'kill', say: 'Somebody pulled the wrong cable' }, { at: 30, kind: 'lb', id: 'lb', action: 'restore', say: 'The cable is back' }],
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }),
    solve: (c) => c.set('app', { calm: true }),
  },
  {
    id: 'big-channel', level: 'Advanced', title: 'Will it rain today?', year: '2015',
    stage: 3, income: 5000000, customers: 700000000,
    story: 'An old man writes every morning if it will rain. He is nearly always right. So two million people follow him now. For this, you made channels: one person writes, and everybody can read. But when he writes "No rain", your waiting room makes two million copies, one for each reader. While it writes, all other letters must wait. And he is not the only one.',
    win: '"Rain at four o\'clock." Two million people read the same line, and you wrote it only once.',
    goals: { success: 0.99, p95: 500, cost: 1000 },
    hints: [
      'The two million copies all say the same: "No rain".',
      'A letter goes to the house of one person. But news for everybody can hang on one wall, and people come to look.',
      'You do not need a new part. Select the Waiting room, and look at "A message for very many people".',
      'Choose "One copy for everybody".',
    ],
    lesson: 'For a small group, write a copy for each person. Then reading is very easy. For millions of readers, write one copy, and let everybody read the same one. The phone only remembers: "I have read until number 812." Many systems do both, and choose by the size of the group.',
    really: {
      text: 'In September 2015, Telegram started channels, for as many readers as you want. New readers can also see all old messages, because there is only one list, and everybody reads it. Big groups work in the same way, and can have 200,000 people. Small groups are built differently.',
      links: [{ title: 'Telegram: Channels', url: 'https://telegram.org/blog/channels' }, { title: 'Telegram: Channels, big groups and small groups', url: 'https://core.telegram.org/api/channel' }],
    },
    facts: { users: { rps: 3500, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, starPct: 1, watchers: 24000, phones: 250000, chats: 80, groupPct: 20 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }),
    solve: (c) => c.set('room', { how: 'one' }),
  },
  {
    id: 'nobody-reads', level: 'Advanced', title: 'The man who reads your letters', year: '2016',
    stage: 3, income: 10000000, customers: 1000000000,
    story: 'A newspaper writes about the love letters of a famous singer. They were sent with your app. Somebody inside your building read them, with a real key and a real password. You could give fewer keys to people. But there is always somebody with a key: a worker, a thief, or the police of some country. In your building, every letter is open, like a postcard.',
    win: 'The newspaper got a new letter of the singer. It says: "x9$kT#q2". They printed it anyway.',
    goals: { success: 0.99, p95: 500, cost: 1000, stolen: 0 },
    hints: [
      'The man has a real key. So a better door does not help. What if he gets in, and there is nothing to read?',
      'Must your servers read the letters? They only carry them. Only two phones must understand them.',
      'You do not need a new part. Select the app server, and turn on "Only the two phones have the key".',
    ],
    lesson: 'With HTTPS, a letter is locked on the way to you, and on the way from you. But in your building, it is open. With end-to-end encryption, the first phone locks it, and only the other phone can open it. You cannot give away what you do not have. But it has a price: you cannot search in old letters for people, and when they lose the phone and the key, nobody can help them.',
    really: {
      text: 'On 5 April 2016, WhatsApp finished this work: every message, photo and call of a billion people was locked by default, also in groups. They used the Signal protocol, which another team had made. They still can see who writes to whom, and when. In Telegram, only the "secret chats" and calls work like this. Normal chats are on their servers, so that you can open them on every device.',
      links: [{ title: 'WhatsApp: End-to-end encryption', url: 'https://blog.whatsapp.com/end-to-end-encryption' }, { title: 'Signal: The work with WhatsApp is complete', url: 'https://signal.org/blog/whatsapp-complete/' }],
    },
    facts: { users: { rps: 3600, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, starPct: 1, watchers: 24000, phones: 250000, chats: 80, groupPct: 20 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 }, attacker: { attack: 'peek', rps: 4, addresses: 3, delay: 5 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }).add('attacker', 'reader', 'A man with a key'),
    solve: (c) => c.set('app', { sealed: true }),
  },
  {
    id: 'the-rumour', level: 'Advanced', title: 'Send this to all your friends', year: '2018',
    stage: 3, income: 20000000, customers: 1500000000,
    story: '"Tomorrow, the sun will not rise. Send this to all your friends!" It is not true. But one person in seven sends it on, to twenty chats, with one finger. So one letter becomes three, then nine, then twenty-seven. After half a minute, your servers carry nearly only this letter. You cannot read it, and you do not want to be the one who says what is true. But people are afraid now, and in some villages this gets dangerous.',
    win: 'The rumour went to three people, and then nobody could be bothered. The sun rose at 5:48.',
    goals: { success: 0.99, p95: 500, cost: 1000 },
    hints: [
      'More servers? Then the rumour also gets to more people. Why does it grow?',
      'Count: twenty chats, and one person in seven does it. This makes about three new letters from each one. What if it makes less than one?',
      'You do not need a new part. Make it a little harder to send on a letter that somebody else wrote.',
      'Select the app server, and look at "Send on the same message to".',
    ],
    lesson: 'A rumour grows like an illness. When each person gives it to more than one other person, it explodes. When it is less than one, it dies alone. So you do not have to stop everything. You only have to make this one number a little smaller. A small stone in the way is often enough: people think for a second, and do not press the button.',
    really: {
      text: 'In 2018, false rumours on WhatsApp led to attacks on innocent people in India, and people died. WhatsApp could not read the messages, so it changed the button. In India, you could send on a message to only five chats, and in 2019 this came for the whole world. In April 2020, messages that had already travelled far could go to only one chat. After it, such messages dropped by 70%.',
      links: [{ title: 'WhatsApp: More changes to forwarding', url: 'https://blog.whatsapp.com/more-changes-to-forwarding' }, { title: 'TechCrunch, 2020: The new limit works', url: 'https://techcrunch.com/2020/04/27/whatsapps-new-limit-cuts-virality-of-highly-forwarded-messages-by-70' }],
    },
    facts: { users: { rps: 3700, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, starPct: 1, watchers: 24000, phones: 250000, chats: 80, groupPct: 20, rumours: 8 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }),
    solve: (c) => c.set('app', { forward: 'one' }),
  },
  {
    id: 'the-prince', level: 'Advanced', title: 'The prince with the gold', year: '2025',
    stage: 3, income: 40000000, customers: 3000000000,
    story: '"Hello dear, I am a prince. I have 40 million dollars in gold. I only need $200 for the taxi." Your grandmother already looks for her bank card. Behind the prince is a house full of people with a thousand phones, and they write to strangers all day. You locked all letters, so you cannot read them. And this is good. But how can you find somebody whose words you cannot see?',
    win: 'The prince is gone. Your grandmother was a little sad, because he wrote so nicely.',
    goals: { success: 0.99, p95: 500, cost: 1100, stolen: 200 },
    hints: [
      'You cannot see the words. But you can see that a phone is one hour old, and writes to 500 people who do not know it.',
      'Look under Security for the part that watches what people do, and notices strange things.',
      'Add Threat detection, and connect it to the app server.',
      'It first watches for 10 seconds. Set "Acts after" to 3 seconds.',
    ],
    lesson: 'You can protect people without reading their letters. Look at the outside: how old is the account, how fast does it write, how many people block it? A normal person does not write to 500 strangers. And let people help you: a button "Block and report" gives you the letter, because they decide it, not you.',
    really: {
      text: 'In the first half of 2025, WhatsApp closed 6.8 million accounts that belonged to scam centres. Many of these centres are in Southeast Asia, also in Cambodia, and some people who work there are victims too, because they are forced. The app now shows a warning when somebody you do not know adds you to a group. The messages stay locked.',
      links: [{ title: 'Meta, 2025: New tools against scams', url: 'https://about.fb.com/news/2025/08/new-whatsapp-tools-tips-beat-messaging-scams/' }],
    },
    facts: { users: { rps: 3800, staticPct: 65, readPct: 55, offPct: 20, dropPct: 6, friendsPct: 5, starPct: 1, watchers: 24000, phones: 250000, chats: 80, groupPct: 20, rumours: 8 }, server: SERVER, external: BELL, db: { slots: 10, readMs: 1 }, lb: { algorithm: 'round' }, storage: { latency: 60 }, worker: { ms: 12 }, attacker: { attack: 'spam', rps: 30, addresses: 1000, delay: 5 } },
    needsExternal: true,
    enter: (c) => c.set('app', { copies: 3 }).set('post', { copies: 2, slots: 60 }).set('live', { copies: 3 }).set('room', { copies: 2 }).add('attacker', 'prince', 'A thousand princes'),
    solve: (c) => c.add('detect', 'detect', 'Threat detection', { after: 3 }).link('detect>app'),
  },
];

const at = (id: string) => STORIES.findIndex((s) => s.id === id);
/** These settings are part of a chapter. Before it, nobody sees them. */
const LATER: [from: string, kind: Kind, cfg: Config][] = [
  ['in-the-lift', 'server', { ack: false }], ['wrong-order', 'server', { inOrder: false }], ['million-lines', 'live', { light: false }], ['burning-room', 'inbox', { twin: false }],
  ['all-come-back', 'server', { calm: false }], ['big-channel', 'inbox', { how: 'each' }], ['nobody-reads', 'server', { sealed: false }], ['the-rumour', 'server', { forward: 'all' }],
];
/** Every machine keeps its size in this story, so the answer is never "buy more of the same". */
const readied: Story[] = STORIES.map((s, i) => {
  const facts: Story['facts'] = { ...s.facts, ...(s.facts.db && { db: { replicas: 0, ...s.facts.db } }) };
  for (const [from, kind, cfg] of LATER) if (i < at(from)) facts[kind] = { ...facts[kind], ...cfg };
  return { door: 'name', says: SAFE, ...s, facts };
});

/** What each chapter cannot do without, from the chapter after the one that brings it. */
const NEEDS: [from: string, ...ids: string[]][] = [
  ['phone-was-off', 'name', 'app'], ['ring-ring', 'room'], ['who-is-here', 'bell'], ['anything-new', 'db'], ['in-the-lift', 'live'], ['baby-photo', 'lb'], ['sixty-uncles', 'photos'], ['million-lines', 'post', 'orders'],
];
export const LETTERS: Challenge[] = chaptersOf('letterbox', readied, (i) => [MAIN_USERS, ...NEEDS.filter(([from]) => i >= at(from)).flatMap(([, ...ids]) => ids)]);

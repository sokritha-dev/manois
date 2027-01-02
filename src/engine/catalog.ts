import type { Attack, Config, Design, DesignNode, Kind } from './types';

export type Family = 'traffic' | 'edge' | 'compute' | 'data' | 'async' | 'outside' | 'guard' | 'threat' | 'network' | 'ai' | 'operations' | 'web3';

interface FieldBase {
  key: string;
  label: string;
  help: string;
  /** Hidden until the person asks for all settings. */
  advanced?: boolean;
  /** Belongs to one chapter of a story. The other chapters do not show it. */
  special?: boolean;
  /** Only shown when this other setting has this value. */
  when?: { key: string; is: string | boolean };
}
export type Field =
  | (FieldBase & { type: 'number'; min: number; max: number; step: number; unit?: string; log?: boolean })
  | (FieldBase & { type: 'toggle' })
  | (FieldBase & { type: 'choice'; options: { value: string; label: string; /** Belongs to one story. The others do not show it. */ special?: boolean }[] });

export interface Part {
  kind: Kind;
  label: string;
  family: Family;
  /** One line for the parts list. */
  short: string;
  what: string;
  use: string;
  careful: string;
  /** Which parts it may send requests to. */
  sendsTo: Kind[];
  defaults: Config;
  fields: Field[];
}

const APP: Kind[] = ['cdn', 'waf', 'shield', 'captcha', 'gateway', 'lb', 'server', 'function'];
/** Parts that work on other parts. No request ever goes through them. */
export const TOOLS: Kind[] = ['monitor', 'backup', 'release', 'vault', 'login', 'vpn', 'certs', 'detect', 'wallet', 'multisig', 'monkey'];
const HTTPS: Field = { key: 'https', type: 'toggle', label: 'HTTPS', help: 'Encrypts what visitors send, with a certificate. It matters on the first part they reach. Without it, anyone on the same Wi-Fi can read their passwords.' };

export const CATALOG: Record<Kind, Part> = {
  users: {
    kind: 'users',
    label: 'Users',
    family: 'traffic',
    short: 'Sends requests',
    what: 'The people and apps that use your system. All traffic starts here.',
    use: 'Every design needs one. Change how much traffic arrives, and what it asks for.',
    careful: 'Users give up when an answer takes too long, but your servers keep doing the work they no longer want.',
    sendsTo: ['dns', ...APP, 'storage', 'live', 'box'],
    defaults: {
      rps: 200, pattern: 'steady', readPct: 90, staticPct: 0, timeout: 3000, retries: 0, backoff: true, keys: 10000, askPct: 0, watchers: 0, chainPct: 0, sendPct: 10, filmPct: 0, feedPct: 0, friendsPct: 0, starPct: 0, farPct: 0, nearPct: 0, placePct: 0, reportPct: 0, historyPct: 0, rides: false, offPct: 0, dropPct: 0, chats: 0, groupPct: 0, phones: 0, rumours: 0, stubborn: false,
    },
    fields: [
      { key: 'rps', type: 'number', label: 'Requests per second', min: 1, max: 10000, step: 1, log: true, help: 'How much traffic arrives at the busiest moment of the pattern.' },
      {
        key: 'pattern', type: 'choice', label: 'Traffic pattern', help: 'How traffic changes over time.',
        options: [
          { value: 'steady', label: 'Steady' },
          { value: 'ramp', label: 'Growing' },
          { value: 'spike', label: 'Sudden spikes' },
          { value: 'wave', label: 'Day and night' },
          { value: 'once', label: 'One big rush' },
        ],
      },
      { key: 'staticPct', type: 'number', label: 'Pages, images and files', min: 0, max: 100, step: 1, unit: '%', help: 'Share of all requests that ask for a file that rarely changes.' },
      { key: 'readPct', type: 'number', label: 'Reads', min: 0, max: 100, step: 1, unit: '%', help: 'Of the remaining requests, the share that only load data. The rest change data.' },
      { key: 'askPct', type: 'number', label: 'Questions for AI', min: 0, max: 100, step: 1, unit: '%', help: 'Of the requests that are not files, the share that ask an AI assistant something. They need an AI model.' },
      { key: 'chainPct', type: 'number', label: 'Digital cards', min: 0, max: 100, step: 1, unit: '%', help: 'Of the other requests, the share that is about a digital card. They need a blockchain.' },
      { key: 'sendPct', type: 'number', label: 'Cards sent', min: 0, max: 100, step: 1, unit: '%', advanced: true, help: 'Of those, the share that gives a card to somebody else. The rest only ask who owns it.' },
      { key: 'filmPct', type: 'number', label: 'Films', min: 0, max: 100, step: 1, unit: '%', help: 'Share of all requests that ask for the next few seconds of a film. They are very heavy.' },
      { key: 'feedPct', type: 'number', label: 'News pages', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of the requests that are not files, the share that opens a page with the newest posts of all friends.' },
      { key: 'friendsPct', type: 'number', label: 'Friends of friends', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of the other requests, the share that asks: which people do my friends know?' },
      { key: 'starPct', type: 'number', label: 'Posts by stars', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of everything that is written, the share that comes from somebody with millions of followers.' },
      { key: 'farPct', type: 'number', label: 'People far away', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'The share of people who live on the other side of the world. Each question of theirs travels for 250 ms.' },
      { key: 'historyPct', type: 'number', label: 'Old orders', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of the requests that only read, the share that opens the page with the last twenty orders.' },
      { key: 'reportPct', type: 'number', label: 'Reports', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of the requests that only read, the share that opens a page with a report.' },
      { key: 'nearPct', type: 'number', label: 'Who is near me?', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'Of the requests that are not files, the share that asks which drivers are close.' },
      { key: 'placePct', type: 'number', label: 'I am here', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'The share of requests in which the phone of a driver only says where it is.' },
      { key: 'rides', type: 'toggle', label: 'Every order needs a driver', special: true, help: 'A driver can only do one ride at a time.' },
      { key: 'offPct', type: 'number', label: 'Phones that are off', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'The share of messages to somebody whose phone is off, or has no signal.' },
      { key: 'dropPct', type: 'number', label: 'Lines that break', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'The share of messages that disappear on the way, for example in a lift. Nobody gets an error.' },
      { key: 'chats', type: 'number', label: 'Chats at the same time', min: 0, max: 10000, step: 10, special: true, help: 'How many chats go on right now. Inside each one, the order of the messages is important. 0 means that nobody cares.' },
      { key: 'groupPct', type: 'number', label: 'Messages to a group', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'The share of messages that go to a big family group. Each one must be brought to every member.' },
      { key: 'phones', type: 'number', label: 'Phones with an open line', min: 0, max: 1000000, step: 1000, special: true, help: 'Most of them say nothing for a long time. But each one needs a line.' },
      { key: 'stubborn', type: 'toggle', label: 'Phones never stop trying', special: true, help: 'When a phone finds no connection, it tries again, until it works.' },
      { key: 'rumours', type: 'number', label: 'New rumours', min: 0, max: 100, step: 1, unit: '/s', special: true, help: 'Messages that people want to send on to everybody they know.' },
      { key: 'watchers', type: 'number', label: 'People watching a live map', min: 0, max: 50000, step: 500, help: 'Each of them wants to see every change at once. Without a real-time server, their phones ask again every 3 seconds.' },
      { key: 'timeout', type: 'number', label: 'Gives up after', min: 200, max: 30000, step: 100, unit: 'ms', help: 'How long a user waits before giving up.' },
      { key: 'retries', type: 'number', label: 'Retries', min: 0, max: 5, step: 1, help: 'How many times a failed request is sent again.' },
      { key: 'backoff', type: 'toggle', label: 'Wait between retries', advanced: true, help: 'Waits longer after each failure, with some randomness. Without it, retries hit a struggling system at once.' },
      { key: 'keys', type: 'number', label: 'Different items', min: 100, max: 100000, step: 100, log: true, advanced: true, help: 'How many products, posts or profiles exist. A few are very popular and most are rarely asked for.' },
    ],
  },
  cdn: {
    kind: 'cdn', label: 'CDN', family: 'edge', short: 'Serves files near users',
    what: 'A network of servers around the world that keeps copies of photos and files close to users.',
    use: 'Put it in front when a large share of requests ask for images, video or scripts.',
    careful: 'It only answers for files. Reads and writes pass straight through.',
    sendsTo: ['waf', 'shield', 'captcha', 'gateway', 'lb', 'server', 'function', 'storage'],
    defaults: { hitPct: 95, latency: 8, room: 0, https: true },
    fields: [
      HTTPS,
      { key: 'hitPct', type: 'number', label: 'Files already copied', min: 0, max: 100, step: 1, unit: '%', help: 'How often the CDN already has the file. Otherwise it fetches the original.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 100, step: 1, unit: 'ms', advanced: true, help: 'Time to answer from a nearby copy.' },
      { key: 'room', type: 'number', label: 'Pieces of film it can send', min: 0, max: 20000, step: 100, unit: '/s', advanced: true, help: 'What the company behind it has room for. 0 means no limit. You pay for each piece.' },
    ],
  },
  gateway: {
    kind: 'gateway', label: 'API gateway', family: 'edge', short: 'Limits traffic at the door',
    what: 'A front door that checks each request and turns away traffic above a limit.',
    use: 'Use it to protect what is behind it. Refusing some requests quickly is better than failing all of them slowly.',
    careful: 'Refused requests still count as failures for those users. Set the limit just below what your system can handle.',
    sendsTo: ['lb', 'server', 'function', 'live'],
    defaults: { limit: 1000, burst: 200, latency: 2, perVisitor: 0, https: true },
    fields: [
      HTTPS,
      { key: 'perVisitor', type: 'number', label: 'Limit per visitor', min: 0, max: 100, step: 1, unit: '/s', help: 'The most requests a second from one address. It stops a few addresses from trying again and again. 0 means no limit.' },
      { key: 'limit', type: 'number', label: 'Allowed requests per second', min: 10, max: 20000, step: 10, log: true, help: 'Requests above this rate get "too many requests" straight away.' },
      { key: 'burst', type: 'number', label: 'Burst size', min: 1, max: 5000, step: 1, log: true, advanced: true, help: 'How many extra requests may arrive at once before the limit applies (a token bucket).' },
      { key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time the gateway adds to every request.' },
    ],
  },
  lb: {
    kind: 'lb', label: 'Load balancer', family: 'edge', short: 'Spreads requests over servers',
    what: 'Shares requests between several servers and stops sending to ones that are down.',
    use: 'You need one as soon as you run more than one copy of a server.',
    careful: 'It takes a moment to notice a dead server. Until the next health check, some requests still go there and fail.',
    sendsTo: ['server', 'gateway', 'function', 'live'],
    defaults: { algorithm: 'least', health: 2, https: true },
    fields: [
      HTTPS,
      {
        key: 'algorithm', type: 'choice', label: 'How it chooses', help: 'Fewest busy copes best when some requests are slow.',
        options: [
          { value: 'round', label: 'Take turns' },
          { value: 'least', label: 'Fewest busy' },
          { value: 'random', label: 'Random' },
        ],
      },
      { key: 'health', type: 'number', label: 'Health check delay', min: 1, max: 30, step: 1, unit: 's', advanced: true, help: 'How long it takes to notice that a server is down.' },
    ],
  },
  server: {
    kind: 'server', label: 'App server', family: 'compute', short: 'Runs your code',
    what: 'Runs your application code. Each copy handles a fixed number of requests at once, and the rest wait in line.',
    use: 'Every design needs at least one. Add copies behind a load balancer to handle more.',
    careful: 'A request holds its slot while it waits for the database. Slow databases make servers look full.',
    sendsTo: ['server', 'lb', 'gateway', 'cache', 'db', 'queue', 'stream', 'worker', 'storage', 'nat', 'external', 'model', 'gpu', 'vector', 'guard', 'rpc', 'indexer', 'chain', 'feed', 'graph', 'geo', 'inbox'],
    defaults: {
      copies: 1, slots: 50, ms: 20, line: 200, autoscale: false, maxCopies: 6, target: 70, boot: 6,
      depTimeout: 5000, breaker: false, crash: true, safeQueries: true, twoStep: false, leastAccess: true, private: false, https: true, place: 'home', repair: false, hold: false, payOnce: false, surge: false, supply: 0, ack: false, inOrder: false, calm: false, sealed: false, forward: 'all', runs: 'all', names: 'each',
    },
    fields: [
      {
        key: 'runs', type: 'choice', label: 'What runs here', special: true, help: 'Your program can stay in one piece, or a team can take one job out of it. A load balancer looks at the address of the page, such as /reports, and sends it to the right server.',
        options: [{ value: 'all', label: 'The whole shop' }, { value: 'reports', label: 'Only the reports' }, { value: 'products', label: 'Only the products', special: true }],
      },
      {
        key: 'names', type: 'choice', label: 'Names for the page "My orders"', special: true, when: { key: 'runs', is: 'all' }, help: 'An order only knows the numbers of its products. A copy of the names is quick, but somebody has to tell it when a name changes.',
        options: [{ value: 'each', label: 'Ask for each name' }, { value: 'list', label: 'Ask once for all names' }, { value: 'copy', label: 'Keep a copy of the names here' }],
      },
      { key: 'copies', type: 'number', label: 'Copies', min: 1, max: 12, step: 1, help: 'How many of the same server are always on. More than one needs a load balancer in front.' },
      { key: 'slots', type: 'number', label: 'Requests at once', min: 5, max: 200, step: 5, help: 'How many requests one copy works on at the same time. Bigger servers cost more.' },
      { key: 'ms', type: 'number', label: 'Own work per request', min: 1, max: 1000, step: 1, unit: 'ms', log: true, help: 'Time your code needs, without waiting for other parts.' },
      { key: 'autoscale', type: 'toggle', label: 'Add copies automatically', help: 'Starts more copies when busy and removes them when quiet.' },
      { key: 'maxCopies', type: 'number', label: 'Most copies', min: 1, max: 12, step: 1, when: { key: 'autoscale', is: true }, help: 'Autoscaling never goes above this.' },
      { key: 'target', type: 'number', label: 'Scale when busier than', min: 20, max: 95, step: 5, unit: '%', when: { key: 'autoscale', is: true }, advanced: true, help: 'Lower means more spare room and a higher cost.' },
      { key: 'boot', type: 'number', label: 'Start-up time', min: 1, max: 60, step: 1, unit: 's', when: { key: 'autoscale', is: true }, advanced: true, help: 'How long a new copy needs before it takes traffic.' },
      {
        key: 'place', type: 'choice', label: 'Where it stands', special: true, help: 'A question to the other side of the world, and back, takes about 250 ms.',
        options: [{ value: 'home', label: 'At home' }, { value: 'far', label: 'On the other side of the world' }],
      },
      { key: 'hold', type: 'toggle', label: 'Hold the driver first', special: true, help: 'Puts a lock on the driver before it does anything else. Until the ride is saved, nobody else can get this driver.' },
      { key: 'surge', type: 'toggle', label: 'Price goes up when drivers are few', special: true, help: 'Then some people wait or walk, and more drivers come out. When there are enough drivers again, the price goes down (surge pricing).' },
      { key: 'supply', type: 'number', label: 'Rides the drivers can take', min: 0, max: 5000, step: 10, unit: '/s', special: true, help: 'How many new rides the drivers in the city can begin. 0 means that there are always enough.' },
      { key: 'payOnce', type: 'toggle', label: 'One number for each payment', special: true, help: 'Every payment gets a number of its own (an idempotency key). When the bank sees the same number again, it does not take the money a second time.' },
      { key: 'ack', type: 'toggle', label: 'Wait until the phone says "I have it"', special: true, help: 'The phone answers when a message has arrived (an acknowledgement). When no answer comes, the message is sent again.' },
      { key: 'inOrder', type: 'toggle', label: 'One line for each chat', special: true, help: 'Messages of the same chat go one after the other. Other chats do not have to wait for them.' },
      { key: 'calm', type: 'toggle', label: 'Phones wait before they try again', special: true, help: 'You write the app too. When it finds no connection, each phone waits a little, then longer, and each one another time (backoff with jitter).' },
      { key: 'sealed', type: 'toggle', label: 'Only the two phones have the key', special: true, help: 'The first phone locks the message, and only the other phone can open it (end-to-end encryption). Your servers carry it, but they cannot read it.' },
      {
        key: 'forward', type: 'choice', label: 'Send on the same message to', special: true, help: 'How many chats somebody can choose, when they send on a message that they got.',
        options: [{ value: 'all', label: 'As many chats as you want' }, { value: 'five', label: 'Five chats' }, { value: 'one', label: 'One chat' }],
      },
      { key: 'repair', type: 'toggle', label: 'Repairs wrong values by itself', special: true, help: 'When it cannot get a good value from the database, it asks again and again until the value is right.' },
      { key: 'safeQueries', type: 'toggle', label: 'Safe database queries', help: 'Keeps text from visitors apart from database commands (parameterized queries). Without it, an attacker can type a command and read your data.' },
      { key: 'twoStep', type: 'toggle', label: 'Two-step sign-in', help: 'Asks for a second proof, such as a code. A guessed password is then not enough.' },
      { key: 'leastAccess', type: 'toggle', label: 'Staff see only their own work', help: 'Each account can open only what that job needs (least privilege). Without it, every staff password opens everything.' },
      HTTPS,
      { key: 'private', type: 'toggle', label: 'Private subnet', help: 'A closed part of your own network (VPC). Only your own parts can reach it. To call outside services from here, it needs a NAT gateway.' },
      { key: 'line', type: 'number', label: 'Waiting line', min: 0, max: 5000, step: 10, advanced: true, help: 'How many requests may wait per copy. When it is full, new ones are refused.' },
      { key: 'depTimeout', type: 'number', label: 'Stops waiting after', min: 50, max: 30000, step: 50, unit: 'ms', log: true, advanced: true, help: 'How long it waits for a database or another service before it gives up.' },
      { key: 'breaker', type: 'toggle', label: 'Circuit breaker', advanced: true, help: 'When half of recent calls to a part fail, stops calling it for 5 seconds and fails fast.' },
      { key: 'crash', type: 'toggle', label: 'Crashes when overloaded', advanced: true, help: 'If the waiting line stays full for 5 seconds the copy crashes, then restarts after 8 seconds.' },
    ],
  },
  cache: {
    kind: 'cache', label: 'Cache', family: 'data', short: 'Remembers recent answers',
    what: 'Keeps recent answers in memory, so the database is not asked the same thing twice.',
    use: 'Best when many people read the same items. Connect the server to both the cache and the database.',
    careful: 'It starts empty. After a restart, every read goes to the database at once.',
    sendsTo: [],
    defaults: { size: 2000, ttl: 60, latency: 1, oneAsks: false },
    fields: [
      { key: 'oneAsks', type: 'toggle', label: 'Only one asks', special: true, help: 'When a value is missing, only the first one may get it from the database. The others wait a moment for the same answer (a lease).' },
      { key: 'size', type: 'number', label: 'Items it can hold', min: 100, max: 100000, step: 100, log: true, help: 'When full, it forgets the item that was used longest ago.' },
      { key: 'ttl', type: 'number', label: 'Keeps items for', min: 1, max: 600, step: 1, unit: 's', log: true, help: 'After this time the item is loaded from the database again.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 20, step: 1, unit: 'ms', advanced: true, help: 'Time for one lookup.' },
    ],
  },
  db: {
    kind: 'db', label: 'Database', family: 'data', short: 'Stores your data',
    what: 'Stores data safely. It handles a limited number of queries at once, one per connection.',
    use: 'Add read replicas when reads are the problem. Connect a server to two databases to split the data between them.',
    careful: 'A second Database is not a copy. It takes a part of the data. For a copy, use "Read replicas". Replicas only help reads. Every write still goes to the main database.',
    sendsTo: [],
    defaults: { slots: 20, readMs: 10, writeMs: 20, replicas: 0, line: 500, lag: 100, private: true },
    fields: [
      { key: 'slots', type: 'number', label: 'Connections', min: 5, max: 100, step: 5, help: 'How many queries run at the same time on each database machine.' },
      { key: 'replicas', type: 'number', label: 'Read replicas', min: 0, max: 5, step: 1, help: 'Extra copies that share the reads. One takes over if the main database dies.' },
      { key: 'readMs', type: 'number', label: 'Read time', min: 1, max: 500, step: 1, unit: 'ms', log: true, help: 'A missing index can turn a 5 ms read into 200 ms.' },
      { key: 'writeMs', type: 'number', label: 'Write time', min: 1, max: 500, step: 1, unit: 'ms', log: true, help: 'Writes usually take longer than reads.' },
      { key: 'private', type: 'toggle', label: 'Private subnet', help: 'A closed part of your own network (VPC). Only your own parts can reach it. A database that is open to the internet will be found and copied.' },
      { key: 'line', type: 'number', label: 'Waiting line', min: 0, max: 5000, step: 10, advanced: true, help: 'How many queries may wait for a connection.' },
      { key: 'lag', type: 'number', label: 'Replica delay', min: 0, max: 5000, step: 50, unit: 'ms', advanced: true, help: 'How far replicas run behind. Reading an item just after it changed can return old data.' },
    ],
  },
  queue: {
    kind: 'queue', label: 'Queue', family: 'async', short: 'Holds work for later',
    what: 'Holds jobs so the user gets an answer now and the work happens later.',
    use: 'Use it for slow work such as payments, emails and reports. Workers take jobs from it at their own pace.',
    careful: 'If jobs arrive faster than workers finish them, the queue grows without end.',
    sendsTo: ['worker'],
    defaults: { capacity: 10000, latency: 2, attempts: 3 },
    fields: [
      { key: 'capacity', type: 'number', label: 'Jobs it can hold', min: 100, max: 100000, step: 100, log: true, help: 'When full, new jobs are refused.' },
      { key: 'attempts', type: 'number', label: 'Tries per job', min: 1, max: 10, step: 1, advanced: true, help: 'After this many failures, a job is set aside as a dead job.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time to accept a job.' },
    ],
  },
  worker: {
    kind: 'worker', label: 'Worker', family: 'async', short: 'Does slow work later',
    what: 'Takes jobs from a server or a queue, and does the slow work in the background.',
    use: 'Connect a server or a queue to it, then connect it to the database or outside service it needs.',
    careful: 'A server only asks once, so a busy worker says no. With a queue in between, jobs wait. And users do not see problems here, so watch the length of the queue.',
    sendsTo: ['db', 'nat', 'external', 'cache', 'storage', 'rpc', 'inbox'],
    defaults: { copies: 1, slots: 10, ms: 30, depTimeout: 10000, private: false },
    fields: [
      { key: 'copies', type: 'number', label: 'Copies', min: 1, max: 12, step: 1, help: 'Workers need no load balancer. Each takes the next job when it is free.' },
      { key: 'slots', type: 'number', label: 'Jobs at once', min: 1, max: 100, step: 1, help: 'How many jobs one copy works on at the same time.' },
      { key: 'ms', type: 'number', label: 'Own work per job', min: 1, max: 5000, step: 1, unit: 'ms', log: true, help: 'Time the job needs, without waiting for other parts.' },
      { key: 'private', type: 'toggle', label: 'Private subnet', advanced: true, help: 'A closed part of your own network (VPC). To call outside services from here, it needs a NAT gateway.' },
      { key: 'depTimeout', type: 'number', label: 'Stops waiting after', min: 50, max: 30000, step: 50, unit: 'ms', log: true, advanced: true, help: 'How long it waits for a database or outside service.' },
    ],
  },
  storage: {
    kind: 'storage', label: 'File storage', family: 'data', short: 'Hosts pages and photos',
    what: 'Keeps pages, photos and other files, and hands them out as they are. It can host a simple website on its own, for about a dollar a month.',
    use: 'Use it alone for a page that is the same for everyone. When you grow, put a CDN in front, so your app servers never touch the files.',
    careful: 'It cannot run code. It cannot take an order, sign someone in or remember anything about a visitor.',
    sendsTo: [],
    defaults: { latency: 60, disk: 0, packed: false },
    fields: [
      { key: 'packed', type: 'toggle', label: 'Pack small files together', special: true, help: 'Puts many small photos into one big file, and keeps in memory where each one begins. Then it can find a photo with one look instead of several.' },
      { key: 'disk', type: 'number', label: 'Photos it can find', min: 0, max: 5000, step: 10, unit: '/s', special: true, help: 'How many photos it can look for each second. 0 means no limit.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 5, max: 500, step: 5, unit: 'ms', help: 'Time to fetch one file.' },
    ],
  },
  external: {
    kind: 'external', label: 'Outside service', family: 'outside', short: 'Payments, email, maps',
    what: 'Something you do not control, such as a payment company or an email service. It is called for every write.',
    use: 'Call it from a worker when users do not need the result at once.',
    careful: 'It will be slow or down one day. Plan for it with short timeouts and a circuit breaker.',
    sendsTo: [],
    defaults: { latency: 300, errorPct: 1, limit: 0, lostPct: 0 },
    fields: [
      { key: 'lostPct', type: 'number', label: 'Answers that get lost', min: 0, max: 100, step: 1, unit: '%', special: true, help: 'It does the work, but its answer never arrives.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 10, max: 10000, step: 10, unit: 'ms', log: true, help: 'How long it usually takes to answer.' },
      { key: 'errorPct', type: 'number', label: 'Error rate', min: 0, max: 100, step: 1, unit: '%', help: 'How often it answers with an error.' },
      { key: 'limit', type: 'number', label: 'Its rate limit', min: 0, max: 5000, step: 10, unit: '/s', advanced: true, help: 'Calls above this rate are refused. 0 means no limit.' },
    ],
  },
  attacker: {
    kind: 'attacker', label: 'Attacker', family: 'threat', short: 'Tries to break in',
    what: 'Someone who wants to take your system down, steal accounts or read your data.',
    use: 'Add one to a system you think is safe. It goes to the same front door as your users.',
    careful: 'One defence is never enough. Each kind of attack needs a different answer.',
    sendsTo: ['dns', ...APP, 'db', 'chain'],
    defaults: { attack: 'flood', rps: 1500, addresses: 2000, delay: 0 },
    fields: [
      {
        key: 'attack', type: 'choice', label: 'Kind of attack', help: 'What the attacker is after.',
        options: [
          { value: 'flood', label: 'Flood of traffic' },
          { value: 'password', label: 'Guess passwords' },
          { value: 'inject', label: 'Trick the database' },
          { value: 'listen', label: 'Listen on public Wi-Fi' },
          { value: 'trick', label: 'Trick the AI' },
          { value: 'insider', label: 'Use a stolen staff password' },
          { value: 'key', label: 'Use a leaked secret key' },
          { value: 'ransom', label: 'Lock the data for ransom' },
          { value: 'drain', label: 'Empty the blockchain vault' },
          { value: 'fake', label: 'Open fake accounts' },
          { value: 'ghost', label: 'Get paid for fake rides' },
          { value: 'peek', label: 'Read other people\'s messages' },
          { value: 'spam', label: 'Write to people to get their money' },
        ],
      },
      { key: 'rps', type: 'number', label: 'Requests per second', min: 1, max: 10000, step: 1, log: true, help: 'How hard the attacker pushes.' },
      { key: 'addresses', type: 'number', label: 'Different addresses', min: 1, max: 10000, step: 1, log: true, help: 'How many computers the attack comes from. Many addresses make each one look like a normal visitor.' },
      { key: 'delay', type: 'number', label: 'Starts after', min: 0, max: 60, step: 1, unit: 's', advanced: true, help: 'Quiet time before the attack begins.' },
    ],
  },
  dns: {
    kind: 'dns', label: 'DNS', family: 'network', short: 'Turns your name into an address',
    what: 'The phone book of the internet. It turns a name like pineapple.example into the address of a server.',
    use: 'Use your own name, and you can change what is behind it without telling a single customer. With two places behind it, it can send people to the one that works.',
    careful: 'Visitors remember the answer for a while (the TTL). After a change, some still go to the old address until they forget it.',
    sendsTo: [...APP, 'live', 'storage', 'box'],
    defaults: { routing: 'simple', ttl: 300, latency: 20 },
    fields: [
      {
        key: 'routing', type: 'choice', label: 'When there are several places', help: 'The first place you connected is the main one.',
        options: [
          { value: 'simple', label: 'Take turns' },
          { value: 'failover', label: 'Main, then spare' },
          { value: 'share', label: 'Share, skip broken' },
          { value: 'near', label: 'The nearest place', special: true },
        ],
      },
      { key: 'ttl', type: 'number', label: 'Visitors remember it for', min: 1, max: 3600, step: 1, unit: 's', log: true, help: 'The TTL, or time to live. Short means changes arrive quickly. Long means fewer lookups.' },
      { key: 'latency', type: 'number', label: 'Lookup time', min: 1, max: 200, step: 1, unit: 'ms', advanced: true, help: 'Only the first request waits for this. After that, visitors remember the address.' },
    ],
  },
  nat: {
    kind: 'nat', label: 'NAT gateway', family: 'network', short: 'The way out of a private subnet',
    what: 'A door that only opens outwards. Private machines use it to call services on the internet, and nobody can come in through it.',
    use: 'Put it between private servers or workers and an outside service.',
    careful: 'It is one more part that can fail, and it is not free. Leave out what does not need the internet.',
    sendsTo: ['external', 'model'],
    defaults: { latency: 1 },
    fields: [{ key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time it adds to every call.' }],
  },
  waf: {
    kind: 'waf', label: 'Firewall', family: 'guard', short: 'Stops attacks at the door',
    what: 'Looks at every request and stops the ones that look like an attack (a web application firewall).',
    use: 'Put it in front of everything that visitors can reach.',
    careful: 'It recognises patterns, so some attacks get through, and strict rules stop real users too. Your own code must be safe as well.',
    sendsTo: ['shield', 'captcha', 'cdn', 'gateway', 'lb', 'server'],
    defaults: { strict: 'medium', latency: 3, https: true },
    fields: [
      HTTPS,
      {
        key: 'strict', type: 'choice', label: 'How strict', help: 'Stricter rules stop more attacks, and more real users by mistake.',
        options: [
          { value: 'low', label: 'Relaxed' },
          { value: 'medium', label: 'Balanced' },
          { value: 'high', label: 'Strict' },
        ],
      },
      { key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time it needs to look at a request.' },
    ],
  },
  function: {
    kind: 'function', label: 'Serverless function', family: 'compute', short: 'Code without a server',
    what: 'You only upload your code. The cloud company starts as many copies as it needs, and you pay for each call.',
    use: 'Best for work that comes rarely, or in one big rush. When nobody calls, it costs nothing.',
    careful: 'The first call after a quiet time has to wait for a copy to start (a cold start). With steady heavy traffic, a server is cheaper.',
    sendsTo: ['cache', 'db', 'queue', 'stream', 'storage', 'external', 'model', 'gpu', 'vector', 'guard', 'rpc', 'indexer'],
    defaults: { ms: 20, cold: 800, depTimeout: 10000, private: false, https: true },
    fields: [
      { key: 'ms', type: 'number', label: 'Own work per request', min: 1, max: 1000, step: 1, unit: 'ms', log: true, help: 'Time your code needs, without waiting for other parts.' },
      { key: 'cold', type: 'number', label: 'Cold start', min: 0, max: 5000, step: 50, unit: 'ms', help: 'How long a new copy needs before it can work. A copy stays warm for about 15 seconds after its last call.' },
      { key: 'depTimeout', type: 'number', label: 'Stops waiting after', min: 50, max: 30000, step: 50, unit: 'ms', log: true, advanced: true, help: 'How long it waits for a database or another service before it gives up.' },
    ],
  },
  stream: {
    kind: 'stream', label: 'Event stream', family: 'async', short: 'One message, many readers',
    what: 'A long list of everything that happened, such as "order 1284 was paid". Each worker you connect reads the whole list at its own speed.',
    use: 'Use it when several teams or programs must hear about the same thing. A new reader needs no change in your server.',
    careful: 'It is not a queue. In a queue each job goes to one worker, in a stream every reader gets everything.',
    sendsTo: ['worker'],
    defaults: { capacity: 20000, latency: 3, attempts: 3 },
    fields: [
      { key: 'capacity', type: 'number', label: 'Messages it keeps', min: 100, max: 100000, step: 100, log: true, help: 'How far behind a reader may fall before messages are refused.' },
      { key: 'attempts', type: 'number', label: 'Tries per message', min: 1, max: 10, step: 1, advanced: true, help: 'After this many failures, a reader sets the message aside.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time to accept a message.' },
    ],
  },
  live: {
    kind: 'live', label: 'Real-time server', family: 'edge', short: 'Sends news at once',
    what: 'Keeps a line open to every phone (a WebSocket) and sends the news as soon as there is some. Nobody has to ask again and again.',
    use: 'Use it for live maps, chats and games. Connect your users to it, and connect it to the place where the news is.',
    careful: 'Each open line takes a little memory, even when nothing happens. One machine holds about 10,000 of them.',
    sendsTo: ['db', 'cache', 'geo', 'inbox'],
    defaults: { copies: 1, latency: 5, light: false },
    fields: [
      { key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'Each one keeps 10,000 lines open.' },
      { key: 'light', type: 'toggle', label: 'Very small lines', special: true, help: 'Your team throws away everything that a sleeping line does not need. Then one machine keeps 100,000 lines open instead of 10,000.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 100, step: 1, unit: 'ms', advanced: true, help: 'Time to send one update.' },
    ],
  },
  monitor: {
    kind: 'monitor', label: 'Monitoring', family: 'operations', short: 'Watches, and wakes you up',
    what: 'Collects numbers and logs from the parts you connect it to. When one stops working, it calls the person on duty, who repairs it.',
    use: 'Connect it to every part that would hurt when it fails.',
    careful: 'An alarm that rings for every small thing is soon ignored. An alarm that waits too long comes after your customers have called.',
    sendsTo: ['server', 'db', 'lb', 'gateway', 'waf', 'shield', 'captcha', 'cdn', 'cache', 'queue', 'worker', 'live', 'stream', 'dns', 'nat', 'gpu', 'box', 'feed', 'graph', 'geo', 'inbox'],
    defaults: { alertAfter: 30 },
    fields: [{ key: 'alertAfter', type: 'number', label: 'Alarm after', min: 2, max: 60, step: 1, unit: 's', help: 'How long a part must be down before the alarm rings. After that, a person needs about 4 seconds to repair it. In real life these are minutes.' }],
  },
  box: {
    kind: 'box', label: 'Video box', family: 'edge', short: 'Your films, next door to viewers',
    what: 'A machine full of films that you put inside the building of an internet company. At night it gets the new films. In the evening people watch from it, and nothing has to cross the world.',
    use: 'Use it when most of your traffic is video. Connect your visitors to it, and connect it to the place where the other films are.',
    careful: 'It only has films. Sign-in, search and lists still need your servers. And you pay for the machine when nobody watches.',
    sendsTo: ['cdn', 'storage'],
    defaults: { copies: 1, hitPct: 97, latency: 6 },
    fields: [
      { key: 'copies', type: 'number', label: 'Boxes', min: 1, max: 12, step: 1, help: 'Each one sends 2,000 pieces of film a second.' },
      { key: 'hitPct', type: 'number', label: 'Films already inside', min: 0, max: 100, step: 1, unit: '%', help: 'How often the film is in the box. Otherwise it asks the part behind it.' },
      { key: 'latency', type: 'number', label: 'Response time', min: 1, max: 100, step: 1, unit: 'ms', advanced: true, help: 'Time to send one piece.' },
    ],
  },
  feed: {
    kind: 'feed', label: 'Feed store', family: 'data', short: 'The newest posts, ready to read',
    what: 'Keeps the newest posts of everybody in memory. When somebody opens the news page, it gives all posts of their friends in one answer.',
    use: 'Use it when one page shows small pieces from many people, such as news, photos of friends, or a list of followers.',
    careful: 'It only has the newest posts. The database still keeps everything. And think about people with millions of followers.',
    sendsTo: [],
    defaults: { copies: 1, how: 'push' },
    fields: [
      { key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'They share the work by themselves.' },
      {
        key: 'how', type: 'choice', label: 'When it makes the page', help: 'Writing early makes reading very fast, but one post must be written for every follower. Collecting is a little slower to read, and writing is almost free.',
        options: [{ value: 'push', label: 'Early: write into the page of each friend' }, { value: 'pull', label: 'Late: collect when somebody opens it' }],
      },
    ],
  },
  inbox: {
    kind: 'inbox', label: 'Waiting room', family: 'data', short: 'Keeps messages for phones that are off',
    what: 'Keeps each message until the other phone is there. When the phone comes back, it gets everything that waited, and then the message is deleted here.',
    use: 'Use it when somebody sends something to somebody who may not be there: chats, news for an app, commands for a machine far away.',
    careful: 'For some time, this is the only place that has the message. So think about what happens when this machine burns.',
    sendsTo: [],
    defaults: { copies: 1, how: 'each', twin: false },
    fields: [
      { key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'They share the people by themselves. Each person waits on one of them.' },
      { key: 'twin', type: 'toggle', label: 'Each machine has a twin', special: true, help: 'A second machine has the same messages at every moment, and takes over when the first one stops. You pay for both.' },
      {
        key: 'how', type: 'choice', label: 'A message for very many people', special: true, help: 'With one copy, every phone reads the same message when it opens the channel.',
        options: [{ value: 'each', label: 'One copy for each person' }, { value: 'one', label: 'One copy for everybody' }],
      },
    ],
  },
  geo: {
    kind: 'geo', label: 'Map index', family: 'data', short: 'Knows who is near',
    what: 'Cuts the map into squares, and remembers in memory who is in which square. To find somebody near you, it only looks into the squares around you.',
    use: 'Use it when things move all the time, and people ask "What is near me?": drivers, shops, scooters, players in a game.',
    careful: 'It only knows the last place of everybody. After a restart it is empty for some seconds, until all phones have told it again. So the database still keeps the rides.',
    sendsTo: [],
    defaults: { copies: 1, cell: 'area', crowd: 100 },
    fields: [
      { key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'They share the squares by themselves.' },
      {
        key: 'cell', type: 'choice', label: 'Size of the squares', help: 'In a big square, it must look at many drivers. With tiny squares, it must open many of them for each question.',
        options: [{ value: 'city', label: 'One for the whole city' }, { value: 'area', label: 'One for each district' }, { value: 'street', label: 'One for each street' }],
      },
      { key: 'crowd', type: 'number', label: 'Drivers in a district', min: 10, max: 10000, step: 10, log: true, special: true, help: 'How many drivers there are in one part of the city.' },
    ],
  },
  graph: {
    kind: 'graph', label: 'Friend map', family: 'data', short: 'Knows who knows whom',
    what: 'Keeps people as points, and friendships as lines between them (a graph database). It goes from one point to the next very fast.',
    use: 'Use it for questions such as "Which people do my friends know?".',
    careful: 'It is only fast for questions about connections. For a normal list, a database is better and cheaper.',
    sendsTo: [],
    defaults: { copies: 1 },
    fields: [{ key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'They share the questions by themselves.' }],
  },
  monkey: {
    kind: 'monkey', label: 'Chaos monkey', family: 'operations', short: 'Switches off your machines on purpose',
    what: 'A small program that switches off one of your machines at random, again and again, while real people use your website. Each machine comes back after about 12 seconds.',
    use: 'Connect it to parts that have several copies. If nobody notices the monkey, nobody will notice a real failure.',
    careful: 'Start it when your team is awake. And only after you believe that your system can take it.',
    sendsTo: ['server', 'worker', 'db', 'live', 'gpu', 'box'],
    defaults: { every: 8 },
    fields: [{ key: 'every', type: 'number', label: 'Switches one off every', min: 2, max: 60, step: 1, unit: 's', help: 'In real life this is hours.' }],
  },
  backup: {
    kind: 'backup', label: 'Backup', family: 'operations', short: 'Older copies of your data',
    what: 'Makes a copy of a database again and again, and keeps the old ones. After a mistake you can go back to the last good copy.',
    use: 'Every database that matters needs one. Replicas do not replace it, because they copy each mistake at once.',
    careful: 'Everything that was saved after the last copy is lost. More copies lose less, and cost more. A backup that nobody ever tried to restore is only a hope.',
    sendsTo: ['db'],
    defaults: { every: 60, locked: false },
    fields: [{ key: 'every', type: 'number', label: 'Makes a copy every', min: 2, max: 60, step: 1, unit: 's', help: 'In real life this is minutes or hours. More often means less is lost.' },
      { key: 'locked', type: 'toggle', label: 'Locked copies', help: 'Nobody can change or delete an old copy for some time, not even you (an immutable backup). It costs $15 more.' }],
  },
  shield: {
    kind: 'shield', label: 'DDoS protection', family: 'guard', short: 'Swallows floods of fake visitors',
    what: 'A very big network that stands in front of yours. When thousands of computers send fake requests at once (a DDoS attack), it takes them, so your own parts never see them.',
    use: 'Put it at the very front, before the CDN or the load balancer.',
    careful: 'It only stops floods. A thief who sends a few clever requests walks right through.',
    sendsTo: ['waf', 'captcha', 'cdn', 'gateway', 'lb', 'server'],
    defaults: { latency: 1, https: true },
    fields: [HTTPS, { key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time it adds to every request.' }],
  },
  captcha: {
    kind: 'captcha', label: 'Robot check', family: 'guard', short: 'Lets people in, and keeps robots out',
    what: 'Asks each visitor to prove that they are a person, for example with "I am not a robot" (a CAPTCHA). Programs that guess passwords or send fake requests stop here.',
    use: 'Put it in front of the part that takes sign-ins and orders.',
    careful: 'A few real people fail the test and leave. And it does nothing against a real person with bad plans.',
    sendsTo: ['waf', 'shield', 'cdn', 'gateway', 'lb', 'server'],
    defaults: { latency: 5, https: true },
    fields: [HTTPS, { key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 50, step: 1, unit: 'ms', advanced: true, help: 'Time it adds to every request.' }],
  },
  login: {
    kind: 'login', label: 'Sign-in service', family: 'guard', short: 'One safe sign-in for all servers',
    what: 'Checks who somebody is, in one place for all of your servers. It always asks for a second proof, such as a code on the phone, so a guessed or stolen password is not enough.',
    use: 'Connect it to every server that people sign in to.',
    careful: 'It knows who you are, but not what you may see. A server that you forget still has its own weak sign-in.',
    sendsTo: ['server', 'function'],
    defaults: {},
    fields: [],
  },
  vpn: {
    kind: 'vpn', label: 'Staff VPN', family: 'guard', short: 'A private tunnel for your team',
    what: 'A private tunnel into your network. The pages for your staff only open for computers that come through it, so a stolen password from somewhere else opens nothing.',
    use: 'Connect it to the servers where your staff work.',
    careful: 'It protects staff pages only. Your customers never use it, so attacks on the shop go on. And one stolen laptop is inside.',
    sendsTo: ['server', 'function'],
    defaults: {},
    fields: [],
  },
  certs: {
    kind: 'certs', label: 'Certificate manager', family: 'guard', short: 'HTTPS that never runs out',
    what: 'Gets a certificate for your website, and a new one before the old one ends. Every door it is connected to speaks HTTPS, so nobody on the way can read along.',
    use: 'Connect it to the first part that your visitors reach.',
    careful: 'It protects messages on their way. What happens inside your server is another story.',
    sendsTo: ['cdn', 'waf', 'shield', 'captcha', 'gateway', 'lb', 'server', 'function'],
    defaults: {},
    fields: [],
  },
  detect: {
    kind: 'detect', label: 'Threat detection', family: 'guard', short: 'Notices thieves who are inside',
    what: 'Watches for strange behaviour, such as one account that opens a hundred orders a minute. After a short time it is sure, and locks the thief out.',
    use: 'Connect it to your servers and databases, as the last layer.',
    careful: 'It only acts after something was stolen. It makes the damage small, but it does not close the hole.',
    sendsTo: ['server', 'function', 'db'],
    defaults: { after: 10 },
    fields: [{ key: 'after', type: 'number', label: 'Acts after', min: 2, max: 60, step: 1, unit: 's', help: 'How long it watches before it is sure. In real life these are minutes or hours. Faster costs more.' }],
  },
  vault: {
    kind: 'vault', label: 'Secret store', family: 'guard', short: 'Keeps keys, and changes them',
    what: 'Keeps passwords and secret keys out of your code. Parts ask it for the key when they start, and it replaces the key again and again (key rotation).',
    use: 'Connect it to every part that runs your code.',
    careful: 'The old key can only be switched off when nobody uses it any more. One forgotten part keeps it alive.',
    sendsTo: ['server', 'worker', 'function'],
    defaults: { every: 60 },
    fields: [{ key: 'every', type: 'number', label: 'New key every', min: 2, max: 60, step: 1, unit: 's', help: 'In real life this is days or hours. A stolen key works until the next change. More changes cost more.' }],
  },
  release: {
    kind: 'release', label: 'Release pipeline', family: 'operations', short: 'Brings out new versions safely',
    what: 'Tests each new version of your code and puts it on the servers. It can start with a few customers and go back by itself when something breaks (a canary release).',
    use: 'Connect it to the servers that get new versions. It can also try out changes to your DNS.',
    careful: 'Tests find the mistakes you thought of. Real customers find the others, so let only a few of them try first.',
    sendsTo: ['server', 'function', 'dns'],
    defaults: { firstTo: '100', rollback: false },
    fields: [
      {
        key: 'firstTo', type: 'choice', label: 'New versions go first to', help: 'The others stay on the old version for a while. After 10 seconds without a stop, everyone gets the new one.',
        options: [{ value: '100', label: 'Everyone at once' }, { value: '50', label: 'Half of the customers' }, { value: '10', label: 'One in ten customers' }, { value: '1', label: 'One in a hundred' }],
      },
      { key: 'rollback', type: 'toggle', label: 'Go back when it breaks', help: 'Puts the old version back by itself when the new one makes too many errors.' },
    ],
  },
  model: {
    kind: 'model', label: 'AI model', family: 'ai', short: 'Answers questions, rented',
    what: 'A large language model from an AI company. You send it a text, it writes an answer, and you pay for every question.',
    use: 'Connect the server that talks to your customers to it. Connect a second model, and the server asks that one when the first fails.',
    careful: 'It is slow, it costs money each time, and it sounds sure even when it is wrong. Give it facts with a vector database.',
    sendsTo: [],
    defaults: { size: 'large', limit: 500, errorPct: 0 },
    fields: [
      {
        key: 'size', type: 'choice', label: 'Which model', help: 'The large one takes about 2.4 seconds and $12 for 1,000 questions. The small one takes 0.7 seconds and 60 cents, but makes more mistakes.',
        options: [{ value: 'small', label: 'Small and quick' }, { value: 'large', label: 'Large and clever' }],
      },
      { key: 'limit', type: 'number', label: 'Its rate limit', min: 0, max: 5000, step: 10, unit: '/s', advanced: true, help: 'Questions above this rate are refused. 0 means no limit.' },
      { key: 'errorPct', type: 'number', label: 'Error rate', min: 0, max: 100, step: 1, unit: '%', advanced: true, help: 'How often it answers with an error.' },
    ],
  },
  chain: {
    kind: 'chain', label: 'Blockchain', family: 'web3', short: 'A list that nobody owns',
    what: 'A shared list that thousands of computers keep together. Everybody can read it, and nobody can quietly change what is written, not even you.',
    use: 'Use it when people who do not trust each other must share one list, such as who owns what. Reach it through a blockchain node.',
    careful: 'It is slow and expensive compared with a database, and a mistake stays there forever. When everybody already trusts you, a database is better.',
    sendsTo: [],
    defaults: { network: 'main', audited: false },
    fields: [
      {
        key: 'network', type: 'choice', label: 'Network', help: 'The main network writes a page every 12 seconds and is expensive. A layer 2 collects many changes, and writes them down together. All numbers are examples.',
        options: [{ value: 'main', label: 'Main network' }, { value: 'layer2', label: 'Layer 2 (faster, cheaper)' }],
      },
      { key: 'audited', type: 'toggle', label: 'Checked by strangers', help: 'Other experts read your program before it goes online (a smart contract audit). After that, nobody can repair it any more.' },
    ],
  },
  rpc: {
    kind: 'rpc', label: 'Blockchain node', family: 'web3', short: 'Your door to the blockchain',
    what: 'A computer that follows the blockchain. Your servers ask it who owns a card, and give it new changes to send out.',
    use: 'Put it between your servers and the blockchain.',
    careful: 'It answers a limited number of requests a second. And it finds one card at a time, so long lists take forever.',
    sendsTo: ['chain'],
    defaults: { limit: 150 },
    fields: [{ key: 'limit', type: 'number', label: 'Requests per second', min: 50, max: 2000, step: 50, log: true, help: 'How much you may ask. More costs more.' }],
  },
  indexer: {
    kind: 'indexer', label: 'Indexer', family: 'web3', short: 'Makes the blockchain quick to search',
    what: 'Reads every new page of the blockchain, and keeps a copy in order, like the index at the back of a book. "Which cards does Dara have?" then takes milliseconds.',
    use: 'Connect your servers to it for look-ups, and connect it to a blockchain node.',
    careful: 'It is a few seconds behind. And it only reads: sending a card still goes through the node.',
    sendsTo: ['rpc'],
    defaults: { latency: 15 },
    fields: [{ key: 'latency', type: 'number', label: 'Response time', min: 1, max: 200, step: 1, unit: 'ms', advanced: true, help: 'Time for one look-up.' }],
  },
  wallet: {
    kind: 'wallet', label: 'Wallet sign-in', family: 'web3', short: 'Customers sign with their own key',
    what: 'Lets customers prove who they are with a key on their own phone, instead of a password on your server. Only the owner of a card can sign to send it.',
    use: 'Connect it to the servers that send cards.',
    careful: 'You cannot reset a key. A customer who loses the phone and the secret words loses the cards.',
    sendsTo: ['server', 'function'],
    defaults: {},
    fields: [],
  },
  multisig: {
    kind: 'multisig', label: 'Shared key', family: 'web3', short: 'Needs three people to say yes',
    what: 'A lock with several keys (a multisig). The company vault on the blockchain only opens when three of five people sign, so one stolen key opens nothing.',
    use: 'Connect it to the blockchain.',
    careful: 'It protects against a stolen key, not against a mistake in your program. And find the three people before you need them.',
    sendsTo: ['chain'],
    defaults: {},
    fields: [],
  },
  gpu: {
    kind: 'gpu', label: 'Own AI server', family: 'ai', short: 'Your own model on a GPU',
    what: 'A machine with a graphics card (GPU) that runs an open model for you. You pay for the machine, not for each question.',
    use: 'It pays off when you have many questions all day, when data may not leave your company, or as a spare for a rented model.',
    careful: 'It costs the same when nobody asks anything. It answers a fixed number of questions at once, and the rest wait.',
    sendsTo: [],
    defaults: { copies: 1, slots: 24, ms: 1200, line: 200 },
    fields: [
      { key: 'copies', type: 'number', label: 'Machines', min: 1, max: 12, step: 1, help: 'They share the questions by themselves.' },
      { key: 'slots', type: 'number', label: 'Questions at once', min: 8, max: 64, step: 8, help: 'How many answers one machine writes at the same time. This needs a bigger graphics card, which costs more.' },
      { key: 'ms', type: 'number', label: 'Time per answer', min: 100, max: 10000, step: 50, unit: 'ms', log: true, help: 'How long one answer takes to write.' },
      { key: 'line', type: 'number', label: 'Waiting line', min: 0, max: 5000, step: 10, advanced: true, help: 'How many questions may wait for each machine.' },
    ],
  },
  vector: {
    kind: 'vector', label: 'Vector database', family: 'ai', short: 'Finds facts by meaning',
    what: 'Keeps your own texts, such as prices and delivery rules, and finds the ones that fit a question, even when the words are different.',
    use: 'The server looks here first and sends the facts to the model with the question. This is called RAG (retrieval-augmented generation).',
    careful: 'It is only as good as the texts in it. An old price list gives an old price.',
    sendsTo: [],
    defaults: { latency: 40 },
    fields: [{ key: 'latency', type: 'number', label: 'Response time', min: 5, max: 500, step: 5, unit: 'ms', help: 'Time to find the best texts.' }],
  },
  guard: {
    kind: 'guard', label: 'AI guard', family: 'ai', short: 'Stops trick questions',
    what: 'Reads every question before the model does, and every answer before the customer does. It stops texts that try to trick the model (prompt injection).',
    use: 'Put it between your server and the model.',
    careful: 'It misses a few. Never let the assistant see or do anything that would hurt when it is tricked.',
    sendsTo: ['model', 'gpu'],
    defaults: { latency: 60 },
    fields: [{ key: 'latency', type: 'number', label: 'Added delay', min: 0, max: 500, step: 5, unit: 'ms', help: 'Time it needs to read the question and the answer.' }],
  },
};

/** What one call of a function costs. An example, like all prices here. */
export const FUNCTION_PRICE = 0.000003;
/** What a CDN asks for one piece of film, and how many pieces a normal file host and one video box can send each second. Examples again. */
export const FILM_PRICE = 0.00002;
export const HOST_FILMS = 60;
export const BOX_FILMS = 2000;
/** One news page needs the posts of many friends, and "friends of friends" many more look-ups. This is how much heavier they are for a normal database than one simple question. */
export const FEED_LOOKUPS = 12;
export const FRIEND_LOOKUPS = 30;
/** How long a feed store works on one page or one post, in ms. A star has so many followers that one post is a long list of work. */
export const FEED_MS = { push: { read: 4, write: 25, star: 40000 }, pull: { read: 22, write: 2, star: 2 } };
export const GRAPH_MS = 12;
/** "Who is near me?" in a normal database: it must look at every driver. */
export const NEAR_LOOKUPS = 15;
/** How long a map index works on one question, in ms: some time for each driver in the squares, and some for each square that it opens. */
export const nearMs = (cell: string, crowd: number): number => (cell === 'city' ? 1 + crowd * 0.1 : cell === 'street' ? 12 + crowd * 0.001 : 2 + crowd * 0.01);
export const PLACE_MS = 1;
/** How long the waiting room works on one message, one look, and one message for millions of people. */
export const INBOX_MS = { read: 2, write: 4, star: { each: 40000, one: 6 } };
/** How many lines one machine keeps open when they are very small. */
export const LIGHT_LINES = 100000;
/** To how many chats people send on a rumour, for each setting, if everybody did it. Only some people do. */
export const FORWARDS: Record<string, number> = { all: 20, five: 5, one: 1 };
export const BELIEVES = 0.15;
/** How many things one machine of a feed store or a friend map does at once. */
export const STORE_SLOTS = 20;
/** How many more photos a file host finds when small files are packed together. */
export const PACKED = 4;
/** To the other side of the world and back, in ms. */
export const FAR_MS = 250;
/** How many phones one real-time server can keep a line open to. */
export const CONNECTIONS = 10000;
/** How long people need to repair something after the alarm. */
export const REPAIR_SECONDS = 4;

/** Two sizes of rented AI model. Prices are per question, about 1,000 words in and 200 out. All numbers are examples. */
export const MODELS: Record<string, { ms: number; price: number; wrong: number; grounded: number }> = {
  small: { ms: 700, price: 0.0006, wrong: 0.25, grounded: 0.03 },
  large: { ms: 2400, price: 0.012, wrong: 0.12, grounded: 0.005 },
};
/** Two kinds of blockchain network: the time between two pages, how many changes fit in a second, and what each one costs. All numbers are examples. */
export const NETWORKS: Record<string, { block: number; perSecond: number; fee: number }> = {
  main: { block: 12000, perSecond: 15, fee: 0.3 },
  layer2: { block: 2000, perSecond: 400, fee: 0.002 },
};
/** A model that runs on your own machines is about as clever as a small rented one. */
export const OWN_MODEL = { wrong: 0.25, grounded: 0.03 };
/** The test shows the busiest hour of the day. A month has thirty of those, and we count only them. */
export const BUSY_SECONDS = 30 * 3600;

/** Share of each attack a firewall stops, and share of real requests it stops by mistake. */
export const FIREWALL: Record<string, Record<Attack | 'mistake', number>> = {
  low: { flood: 0.6, password: 0.2, inject: 0.75, listen: 0, trick: 0.1, insider: 0, key: 0, ransom: 0, drain: 0, fake: 0, ghost: 0, peek: 0, spam: 0, mistake: 0 },
  medium: { flood: 0.9, password: 0.5, inject: 0.93, listen: 0, trick: 0.2, insider: 0, key: 0, ransom: 0, drain: 0, fake: 0.1, ghost: 0, peek: 0, spam: 0, mistake: 0.002 },
  high: { flood: 0.98, password: 0.75, inject: 0.99, listen: 0, trick: 0.35, insider: 0.02, key: 0, ransom: 0, drain: 0, fake: 0.2, ghost: 0, peek: 0, spam: 0, mistake: 0.03 },
};

/** The same for the two other guards at the door. They have one job each, and no settings for it. */
export const DOOR_GUARDS: Record<'shield' | 'captcha', Record<Attack | 'mistake', number>> = {
  shield: { flood: 0.995, password: 0, inject: 0, listen: 0, trick: 0, insider: 0, key: 0, ransom: 0, drain: 0, fake: 0, ghost: 0, peek: 0, spam: 0, mistake: 0 },
  captcha: { flood: 0.9, password: 0.97, inject: 0.4, listen: 0, trick: 0.3, insider: 0, key: 0, ransom: 0, drain: 0, fake: 0.96, ghost: 0, peek: 0, spam: 0, mistake: 0.003 },
};

export const KINDS = Object.keys(CATALOG) as Kind[];

/** Explains why a connection is not allowed, or returns null when it is. */
export function whyNotConnect(design: Design, from: string, to: string): string | null {
  const a = design.nodes.find((n) => n.id === from);
  const b = design.nodes.find((n) => n.id === to);
  if (!a || !b) return 'That part no longer exists.';
  if (from === to) return 'A part cannot send requests to itself.';
  if (design.edges.some((e) => e.from === from && e.to === to)) return 'These two are already connected.';
  const allowed = CATALOG[a.kind].sendsTo;
  if (!allowed.includes(b.kind)) {
    const target = CATALOG[b.kind].label.toLowerCase();
    if (TOOLS.includes(b.kind)) return `${b.name} works on other parts. Start the connection there.`;
    if (TOOLS.includes(a.kind)) return `${CATALOG[a.kind].label} has nothing to do with a ${target}.`;
    if (b.kind === 'users' || b.kind === 'attacker') return `${b.name} only sends requests. Start the connection there.`;
    if (allowed.length === 0) {
      return `${CATALOG[a.kind].label} only answers requests. Start the connection from the part that uses it.`;
    }
    if (b.kind === 'worker') return 'Workers take jobs from a server, a queue or an event stream. Connect one of those to this worker.';
    if (a.kind === 'users' && ['db', 'cache', 'queue', 'external', 'model', 'gpu', 'vector', 'guard', 'stream', 'feed', 'graph', 'geo', 'inbox'].includes(b.kind)) {
      return `Users should never reach a ${target} directly. Put an app server in between.`;
    }
    return `${CATALOG[a.kind].label} cannot send requests to ${target}.`;
  }
  if (reaches(design, to, from)) return 'That would send requests around in a circle.';
  return null;
}

/**
 * Two parts, and the side of the first one where the player began. The right side sends, the left side receives.
 * When that way round is impossible but the other way works, the other way is what the player means.
 */
export function wayToConnect(design: Design, first: string, second: string, out: boolean): { from: string; to: string } | { why: string } {
  const ways = [[first, second], [second, first]];
  if (!out) ways.reverse();
  const problems = ways.map(([from, to]) => whyNotConnect(design, from, to));
  const good = problems.indexOf(null);
  if (good >= 0) return { from: ways[good][0], to: ways[good][1] };
  if (ways.some(([from, to]) => design.edges.some((e) => e.from === from && e.to === to))) return { why: 'These two are already connected.' };
  const sends = ways.findIndex(([from]) => (CATALOG[design.nodes.find((n) => n.id === from)?.kind ?? 'db'].sendsTo.length ?? 0) > 0);
  return { why: problems[Math.max(0, sends)]! };
}

function reaches(design: Design, start: string, goal: string): boolean {
  const seen = new Set<string>();
  const todo = [start];
  while (todo.length) {
    const id = todo.pop()!;
    if (id === goal) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const e of design.edges) if (e.from === id) todo.push(e.to);
  }
  return false;
}

/** Fills in missing settings and keeps every number inside its allowed range. */
export function cleanConfig(kind: Kind, cfg: Config): Config {
  const part = CATALOG[kind];
  const out: Config = { ...part.defaults };
  for (const field of part.fields) {
    const value = cfg[field.key];
    if (field.type === 'number' && typeof value === 'number' && Number.isFinite(value)) {
      out[field.key] = Math.min(field.max, Math.max(field.min, value));
    } else if (field.type === 'toggle' && typeof value === 'boolean') {
      out[field.key] = value;
    } else if (field.type === 'choice' && field.options.some((o) => o.value === value)) {
      out[field.key] = value;
    }
  }
  return out;
}

export function makeNode(kind: Kind, id: string, x: number, y: number, cfg: Config = {}, name?: string): DesignNode {
  return { id, kind, name: name ?? CATALOG[kind].label, x, y, cfg: cleanConfig(kind, cfg) };
}

/** Example monthly prices. They are made up, but keep the same order as real ones. */
export function monthlyCost(kind: Kind, cfg: Config, machines: number): number {
  const n = (key: string) => Number(cfg[key]);
  switch (kind) {
    case 'server': return machines * (n('slots') / 50) * 40;
    case 'worker': return machines * (10 + n('slots') * 1.5);
    case 'db': return machines * (n('slots') / 20) * 100;
    case 'cache': return 25 + (n('size') / 10000) * 20;
    case 'cdn': return 30;
    case 'gateway': return 25;
    case 'waf': return 35;
    case 'rpc': return Math.round(20 + n('limit') * 5);
    case 'indexer': return 90;
    case 'wallet': return 10;
    case 'multisig': return 15;
    case 'shield': return 60;
    case 'captcha': return 25;
    case 'login': return 45;
    case 'vpn': return 30;
    case 'certs': return 5;
    case 'detect': return Math.round(20 + 200 / n('after'));
    case 'dns': return 1;
    case 'nat': return 30;
    case 'monitor': return 30;
    case 'backup': return Math.round(10 + 300 / n('every')) + (cfg.locked ? 15 : 0);
    case 'vault': return Math.round(20 + 200 / n('every'));
    case 'release': return 20;
    case 'stream': return 60;
    case 'live': return machines * 45;
    case 'box': return machines * 250;
    case 'monkey': return 5;
    case 'feed': return machines * 120;
    case 'graph': return machines * 140;
    case 'geo': return machines * 90;
    case 'inbox': return machines * 80 * (cfg.twin ? 2 : 1);
    case 'gpu': return machines * (300 + n('slots') * 25);
    case 'vector': return 90;
    case 'guard': return 200;
    case 'lb': return 20;
    case 'queue': return 15;
    case 'storage': return 1;
    default: return 0;
  }
}

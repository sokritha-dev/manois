import { IDEAS } from './again';
import type { Challenge } from './challenges';
import { findChapter, taleOf } from './tales';

/** One card: what a developer sees at work, why it happens, and what helped in the chapter. */
export interface Note {
  /** What people call it at work. */
  name: string;
  see: string;
  why: string;
  helped: string;
}

/** The cards stand together by what you see, because that is what you know when you have a problem. */
export const NOTEBOOK: { title: string; notes: Record<string, Note> }[] = [
  { title: 'The first parts', notes: {
    'static-page': { name: 'Static page', see: 'A page that looks the same for everyone, and a bill for a server', why: 'Nothing has to be worked out. It is only a file.', helped: 'Web hosting, which only gives out files' },
    'open-the-shop': { name: 'App server', see: 'People press a button, and nothing happens', why: 'Web hosting gives out files. It cannot do work.', helped: 'An app server next to the web hosting' },
    'forgetful-server': { name: 'Saving data', see: 'After a restart, the data is gone', why: 'The data was only in the memory of the server.', helped: 'A database' },
    'moving-day': { name: 'DNS', see: 'The name of the website does not open anything', why: 'Nobody told the computers where this name should go.', helped: 'DNS, which turns the name into an address' },
  } },
  { title: 'It is slow, or too busy', notes: {
    'bigger-server': { name: 'Vertical scaling', see: 'The server is full, and requests wait in line', why: 'It can work on only a few requests at the same time.', helped: 'A bigger machine' },
    'growing-line': { name: 'Horizontal scaling', see: 'The biggest machine is full too', why: 'One machine always has an end.', helped: 'More copies of the server, and a load balancer in front' },
    'photos': { name: 'CDN', see: 'Photos and files are slow for people who live far away', why: 'Every file comes from one place, and the way is long.', helped: 'A CDN, which keeps copies near the visitors' },
    'same-page': { name: 'Caching', see: 'The database is full, and always with the same questions', why: 'Each visitor makes the server ask for the same answer again.', helped: 'A cache, which remembers the answer' },
    'slow-checkout': { name: 'Background job', see: 'Everything is slow since one slow step was added', why: 'The servers wait for the slow step, and have no place for others.', helped: 'A worker, which does the slow step in the background' },
    'lunch-bell': { name: 'Queue', see: 'Many jobs come at once, and some are refused', why: 'The worker is full for a few seconds, and has nothing to do later.', helped: 'A queue, where jobs wait for their turn' },
    'month-end': { name: 'Serverless', see: 'Heavy work comes only sometimes, and then it slows down everybody', why: 'New servers start too slowly for a short rush.', helped: 'A serverless function for this work only' },
    'too-many-writes': { name: 'Sharding', see: 'The database is full, and most of the work is saving', why: 'A cache or a replica does not help, because every copy must save everything.', helped: 'A second database, with half of the data in each' },
    'flash-sale': { name: 'Load shedding', see: 'A big rush comes, and nearly nobody gets an answer', why: 'The servers begin too many requests, and finish only a few.', helped: 'A lower limit at the API gateway, to say no early' },
    'live-driver': { name: 'WebSocket', see: 'Phones ask "Any news?" all the time, and the answer is mostly no', why: 'Each question costs work, also when nothing has changed.', helped: 'A real-time server, which keeps a line open' },
    'opening-night': { name: 'Finding the bottleneck', see: 'All parts are there, but the busiest day is too much', why: 'The smallest part decides how much the whole system can do.', helped: 'Looking at each part, and growing the ones that are full' },
  } },
  { title: 'Something stopped, or data is gone', notes: {
    'machine-dies': { name: 'Single point of failure', see: 'One machine breaks, and the whole site stops', why: 'There was only one of this part.', helped: 'Always at least two copies' },
    'in-the-dark': { name: 'Monitoring', see: 'Customers find the problem before you do', why: 'Nobody looks at the numbers.', helped: 'Monitoring, with an alarm' },
    'friday-release': { name: 'Canary release', see: 'A new version comes out, and everything breaks', why: 'All servers got the mistake at the same moment.', helped: 'A release pipeline that tries it with a few people first' },
    'database-dies': { name: 'Replica and failover', see: 'The database stops, and everything stops with it', why: 'All data was in one machine.', helped: 'A replica, which takes over' },
    'wrong-button': { name: 'Backup', see: 'Somebody deleted the wrong data, and the replica deleted it too', why: 'A replica copies mistakes at once.', helped: 'A backup, which is an older copy' },
    'friend-in-trouble': { name: 'Circuit breaker', see: 'A service of another company is slow, and now your site is slow too', why: 'Your servers wait for it, and have no place for others.', helped: 'A short timeout, and a circuit breaker' },
    'three-teams': { name: 'Publish and subscribe', see: 'Only one of the teams hears about each order', why: 'A queue gives each message to one reader.', helped: 'An event stream, where every reader gets every message' },
    'second-city': { name: 'Availability zones', see: 'A whole building stops', why: 'All servers were in the same place.', helped: 'Servers in a second building, and DNS that sends people there' },
    'one-big-program': { name: 'Microservices', see: 'A mistake in a page that few people use stops everything', why: 'All the code is one program (a monolith), so it stops together.', helped: 'A server of its own for this one job' },
    'my-orders': { name: 'N+1 problem', see: 'A page with a list is slow, and it stops when another service stops', why: 'It asks the other service once for each line of the list.', helped: 'A copy of the names, which hears about changes from the event stream' },
  } },
  { title: 'Somebody attacks', notes: {
    'guessed-passwords': { name: 'Two-step sign-in', see: 'Somebody tries thousands of passwords', why: 'Sooner or later, one of them is right.', helped: 'Two-step sign-in, so that a password is not enough' },
    'price-copier': { name: 'Rate limit', see: 'A few computers send most of the requests', why: 'A program never gets tired, and nobody stops it.', helped: 'A limit for each visitor, at the API gateway' },
    'cafe-wifi': { name: 'HTTPS', see: 'The browser says "not secure"', why: 'Everybody on the way can read the messages.', helped: 'HTTPS, which makes them secret' },
    'dangerous-search': { name: 'SQL injection', see: 'Strange commands come in through a text box', why: 'The database reads the text as a command.', helped: 'Safe queries in the code. A firewall helps too' },
    'master-key': { name: 'Least privilege', see: 'One stolen staff password opens everything', why: 'Every account was allowed to do everything.', helped: 'Each person may do only what the job needs' },
    'leaked-key': { name: 'Secret store', see: 'A secret key was in the code, and somebody found it', why: 'A key in the code is copied wherever the code goes.', helped: 'A secret store, which also changes the keys often' },
    'jealous-rival': { name: 'DDoS attack', see: 'Thousands of computers send requests, and real people cannot get in', why: 'The fake requests take all the places.', helped: 'Stopping them at the front, with a firewall or DDoS protection' },
    'back-door': { name: 'Private subnet', see: 'Attackers go around the front door, straight to your servers', why: 'The servers have an address that everybody can reach.', helped: 'A private subnet, and a NAT gateway for calls to the outside' },
    'ransom-note': { name: 'Ransomware', see: 'All data is locked, and the backups too', why: 'Somebody who got in could also change the backups.', helped: 'A backup that nobody can change, and closing the way in' },
  } },
  { title: 'The bill is too high', notes: {
    'day-and-night': { name: 'Autoscaling', see: 'You pay for many servers at night, when nobody comes', why: 'The number of servers is made for the busiest hour.', helped: 'Autoscaling, which starts and stops servers by itself' },
    'first-ai-bill': { name: 'Cost of AI', see: 'The bill for AI grows with every question', why: 'You pay for each answer, also for the same question.', helped: 'A cache for common questions, and a smaller model' },
  } },
  { title: 'AI', notes: {
    'mango-expert': { name: 'AI model', see: 'People ask questions in their own words, and nobody can answer all of them', why: 'A normal server only does what the code says.', helped: 'An AI model, which you pay for each question' },
    'slow-thinker': { name: 'Bulkhead', see: 'The chat is slow, and now orders are slow too', why: 'Slow and fast work use the same places on the same servers.', helped: 'Servers of its own for the slow work' },
    'made-up-price': { name: 'RAG', see: 'The AI gives wrong facts, and sounds very sure', why: 'It does not know your data, so it invents an answer.', helped: 'A vector database, which finds the right facts first' },
    'trick-question': { name: 'Prompt injection', see: 'A normal sentence makes the AI give away secrets', why: 'The AI cannot tell a question from a command.', helped: 'An AI guard, and letting the AI see less data' },
    'own-brain': { name: 'Running your own model', see: 'The AI company stops, and so do you', why: 'An important part belonged to somebody else.', helped: 'Your own AI servers' },
  } },
  { title: 'Blockchain', notes: {
    'club-card': { name: 'Blockchain', see: 'Several companies share a list, but do not trust each other', why: 'If one of them keeps the list, it can change it.', helped: 'A blockchain, and a node to talk to it' },
    'card-gift': { name: 'Wallet', see: 'Somebody must prove that a thing is theirs, without your password', why: 'The others do not trust your server.', helped: 'A wallet, which signs each change with a secret key' },
    'slow-pages': { name: 'Pending and confirmed', see: 'People wait many seconds for a change on the blockchain, and leave', why: 'Many computers must agree first.', helped: 'Saying "On its way" at once, and a worker for the rest' },
    'network-fees': { name: 'Layer 2', see: 'Each change costs too much, and there are too many', why: 'The main network saves every small change one by one.', helped: 'A layer 2, which puts many changes together' },
    'card-search': { name: 'Indexer', see: 'Looking something up on the blockchain is very slow', why: 'The node must read through everything.', helped: 'An indexer, which is a fast copy for searching' },
    'open-vault': { name: 'Audit and multisig', see: 'Somebody takes the money out of your program', why: 'Everybody could read the mistake in it, and one key opened everything.', helped: 'An audit by experts, and a lock that needs several people' },
  } },
];

export const noteOf = (id: string): Note | undefined => NOTEBOOK.map((g) => g.notes[id]).find(Boolean);

/** Other chapters that this player solved with the same idea. */
export function alsoIn(chapter: Challenge, solved: string[]): Challenge[] {
  return (IDEAS.find((i) => i.includes(chapter.id)) ?? []).filter((id) => id !== chapter.id && solved.includes(id)).map((id) => findChapter(id)!).filter((c) => taleOf(c) !== taleOf(chapter));
}

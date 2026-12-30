/** Technical words, each with a small explanation. The longest match wins, so "load balancer" comes before "server". */
const WORDS: [term: string, means: string, also?: string[]][] = [
  ['Request', 'one question from a phone or a computer to your website, like "show me the page"', ['requests']],
  ['Server', 'a computer that does the work for your website', ['servers', 'app server', 'app servers']],
  ['Database', 'the part that writes everything down and remembers it', ['databases']],
  ['Web hosting', 'a cheap service that only hands out finished files, like pages and photos'],
  ['Load balancer', 'stands in front of several servers and shares the requests between them', ['load balancers']],
  ['DNS', 'the phone book of the internet: it turns a name into an address'],
  ['CDN', 'keeps copies of your files in many cities, so they arrive faster'],
  ['Cache', 'a fast, short memory for answers that people ask for again and again'],
  ['API gateway', 'a guard at the door who lets only so many requests in', ['gateway']],
  ['HTTPS', 'turns messages into a secret code while they travel'],
  ['Queue', 'a list of jobs that are done later'],
  ['Worker', 'takes jobs from a list and does them, one after another', ['workers']],
  ['Serverless function', 'your code on somebody else\'s computers. You only pay when it is used', ['serverless functions']],
  ['Health check', 'a regular question to a server: are you alive?', ['health checks']],
  ['Monitoring', 'collects numbers from your parts, and calls you when one stops'],
  ['Firewall', 'looks at every request and stops the ones that look dangerous'],
  ['DDoS protection', 'a very big network that takes floods of fake requests, so you do not have to'],
  ['Robot check', 'the "I am not a robot" test that keeps programs out', ['CAPTCHA']],
  ['Sign-in service', 'one safe sign-in for all of your servers'],
  ['VPN', 'a private tunnel into your network, for your team only', ['Staff VPN']],
  ['Threat detection', 'notices strange behaviour and locks the thief out'],
  ['Version', 'your website after a change', ['versions', 'new version']],
  ['Canary release', 'showing a new version to a few people first'],
  ['Replica', 'a second database that always copies the first one', ['replicas', 'read replica', 'read replicas']],
  ['Backup', 'an older copy, kept in case something goes wrong', ['backups']],
  ['Secret key', 'a very long password that your parts use to open your data'],
  ['Secret store', 'a safe for keys that can also change them'],
  ['GitHub', 'a website where developers keep and share their code'],
  ['Circuit breaker', 'stops asking a part that keeps failing, like the fuse in your house'],
  ['Sensor', 'a small machine that measures something', ['sensors']],
  ['Event stream', 'a list of news that many readers can read, each at its own speed'],
  ['Burst', 'how many extra requests may come at the same moment'],
  ['Real-time server', 'keeps a line open to every phone, so it can send news at once'],
  ['Private subnet', 'a closed room in your own network. Nobody from the internet can enter'],
  ['NAT gateway', 'a door that only opens outwards: your servers can call out, but nobody comes in'],
  ['TTL', 'how long phones remember an address before they ask again'],
  ['AI model', 'a program that has read a lot of text and can write answers'],
  ['Vector database', 'keeps your texts and finds the ones that fit a question'],
  ['AI guard', 'reads each question first, and stops the ones that want to trick the assistant'],
  ['Blockchain', 'a list that many computers keep together. Everybody can read it, and nobody can change it alone'],
  ['Blockchain node', 'your door to the blockchain: it reads the list and sends your changes'],
  ['Wallet', 'an app on your phone that keeps your own secret key', ['wallet sign-in']],
  ['Layer 2', 'a faster and cheaper network that writes a short summary on the main one'],
  ['Indexer', 'keeps an ordered copy of the blockchain, so searching is quick'],
  ['Smart contract', 'a program that lives on a blockchain'],
  ['Video box', 'a machine full of films that stands inside an internet company, close to the viewers', ['video boxes']],
  ['Chaos monkey', 'a program that switches off your machines on purpose, to see if anybody notices'],
  ['Feed store', 'keeps the newest posts of everybody, so a page with news from many people opens fast'],
  ['Waiting room', 'keeps messages for phones that are off, and gives them out when the phone is back'],
  ['Map index', 'cuts the map into squares and remembers who is in which one, so it finds things near you fast'],
  ['Friend map', 'a store that knows who is a friend of whom, and finds friends of friends fast', ['graph database']],
  ['Cloud', 'computers of another company that you rent, for as long as you need them'],
  ['Region', 'a group of buildings full of computers in one part of the world', ['regions']],
  ['GPU', 'a graphics card. It is also very good at AI work'],
];

export interface Word { term: string; means: string }
const byName = new Map<string, Word>();
for (const [term, means, also = []] of WORDS) for (const name of [term, ...also]) byName.set(name.toLowerCase(), { term, means });
const names = [...byName.keys()].sort((a, b) => b.length - a.length);
const finder = () => new RegExp(`(?<![\\w-])(${names.join('|')})(?![\\w-])`, 'gi');

/** Cuts a text into plain pieces and words that have an explanation. Each word is explained once. */
export function pieces(text: string): (string | (Word & { said: string }))[] {
  const out: (string | (Word & { said: string }))[] = [];
  const seen = new Set<string>();
  let from = 0;
  for (const m of text.matchAll(finder())) {
    const word = byName.get(m[0].toLowerCase())!;
    if (seen.has(word.term)) continue;
    seen.add(word.term);
    out.push(text.slice(from, m.index), { ...word, said: m[0] });
    from = m.index + m[0].length;
  }
  return [...out, text.slice(from)].filter((x) => x !== '');
}

/** The words in a text that need an explanation. */
export const wordsIn = (text: string): Word[] => pieces(text).filter((x) => typeof x !== 'string').map(({ term, means }) => ({ term, means }));

/** Leaves out words that at least two earlier texts have explained. */
export const newWords = (text: string, earlier: string[]): Word[] => wordsIn(text).filter((w) => earlier.filter((t) => wordsIn(t).some((x) => x.term === w.term)).length < 2);

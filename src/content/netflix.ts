import type { Design, Kind } from '../engine/types';
import type { RealSite } from './today';

/** What does this job at Netflix, from what they told in public, and what a small team can use. */
export const AT_NETFLIX: Partial<Record<Kind, { name: string; text: string; yours: string }>> = {
  dns: { name: 'DNS, over several regions', text: 'Their service runs in more than one region of Amazon\'s cloud. When one has a problem, DNS sends people to another.', yours: 'Any DNS service. One region is enough for a long time.' },
  storage: { name: 'Amazon S3', text: 'The original films and all their pieces need a place to live before they go to the boxes.', yours: 'Amazon S3, Cloudflare R2, or any other object storage.' },
  cdn: { name: 'Open Connect', text: 'At first, companies such as Akamai carried the films. Then they built a CDN of their own.', yours: 'Cloudflare, Amazon CloudFront or Fastly. Nobody builds their own at the start.' },
  box: { name: 'Open Connect boxes', text: 'Machines full of films, inside the buildings of internet companies in many countries.', yours: 'You do not need one. A normal CDN does this for you.' },
  gateway: { name: 'Zuul', text: 'The front door for every phone and television. It checks who comes, refuses too much traffic, and finds the right service.', yours: 'NGINX, Kong, or the gateway of your cloud.' },
  lb: { name: 'Amazon\'s load balancers', text: 'They stand in front of each group of servers. Between their own services, Netflix shares the work with its own code.', yours: 'NGINX, or the load balancer of your cloud.' },
  server: { name: 'Hundreds of small services on Amazon EC2', text: 'Not one app server, but more than 500 small programs already in 2015. Each does one job. A circuit breaker called Hystrix protected one from another. Today people use newer tools for that, such as Resilience4j.', yours: 'One program. Cut it into pieces only when many teams work on it.' },
  external: { name: 'One of hundreds of small services', text: 'The stars are only one example. One slow service must never stop the others.', yours: 'Set a short time limit on every call to another service.' },
  db: { name: 'Apache Cassandra', text: 'It spreads what people watched over many machines, by itself. Other kinds of data live in other databases.', yours: 'PostgreSQL or MySQL. One database goes much further than most people think.' },
  cache: { name: 'EVCache', text: 'Memory on many machines, with copies in several buildings. The front page comes out of it.', yours: 'Redis or Valkey.' },
  queue: { name: 'Cosmos', text: 'A platform that keeps the list of work for each new film, and starts the machines that do it.', yours: 'BullMQ, RabbitMQ or Amazon SQS.' },
  worker: { name: 'Hundreds of machines at the same time', text: 'Each makes one piece of one film in one size. Other workers read the list of news.', yours: 'A small program with FFmpeg, which cuts films for free.' },
  stream: { name: 'Keystone, with Apache Kafka inside', text: 'Each press of a button is one message. In 2016 there were about 500 billion a day.', yours: 'Start without one. When three teams need the same news, try Kafka or Amazon Kinesis.' },
  monitor: { name: 'Atlas', text: 'It collects more than a billion numbers about their systems, and wakes people up.', yours: 'Grafana with Prometheus, or the tool of your cloud. Do this early.' },
  backup: { name: 'Copies of Cassandra in Amazon S3', text: 'A small helper called Priam stands next to each database and copies its data away.', yours: 'The daily backup of your cloud. Try once if you can really bring the data back.' },
  monkey: { name: 'Chaos Monkey', text: 'It still has the same idea: switch off one machine while everybody is awake.', yours: 'Switch off one server yourself, on a quiet Tuesday morning.' },
  gpu: { name: 'Their own recommendation models', text: 'For years there were many small models. Since 2025 they tell about one large model that helps all the others.', yours: 'Begin with "People who liked this also liked". That is one database question.' },
};

/** The jobs of the final page, in the order in which a film travels. */
export const JOBS: { job: string; kinds: Kind[]; simpler: string }[] = [
  { job: 'Find the way', kinds: ['dns'], simpler: 'You have two regions, and one of them only waits. They let all of them work, all the time.' },
  { job: 'Bring the films', kinds: ['box', 'cdn', 'storage'], simpler: 'Your boxes hold every film. Theirs must guess which films people want tomorrow, and get them at night.' },
  { job: 'Open the door', kinds: ['gateway', 'lb'], simpler: 'Your door only counts. Theirs also signs people in and chooses between hundreds of services.' },
  { job: 'Do the thinking', kinds: ['server'], simpler: 'You have one program. They have hundreds, and each has its own team, its own data and its own bad days.' },
  { job: 'Remember', kinds: ['db', 'cache', 'backup'], simpler: 'You share the viewers between two databases by hand. Cassandra does it by itself, over many machines and regions.' },
  { job: 'Prepare new films', kinds: ['queue', 'worker'], simpler: 'Your machine makes every size in the same way. They look for the best sizes for each film, and check the picture.' },
  { job: 'Tell the teams', kinds: ['stream'], simpler: 'Three teams listen to you. Nearly every program at Netflix reads or writes this list.' },
  { job: 'Choose for you', kinds: ['gpu'], simpler: 'In the game, a model just answers. The hard part is to teach it, and to find out if its answers are good.' },
  { job: 'Watch and test', kinds: ['monitor', 'monkey'], simpler: 'Your monkey takes one machine. Theirs learned to take a whole region.' },
];

/** What a real film service also needs, and the game leaves out. */
export const LEFT_OUT: [string, string][] = [
  ['Sign-in and payments', 'Who are you, and did you pay this month?'],
  ['Protection from copying (DRM)', 'Film studios ask for it. The player gets a key for each film.'],
  ['A picture that changes size', 'When your line gets slow, the player takes the smaller pieces.'],
  ['Search', 'Finding "pirate" even when somebody types "pirat".'],
  ['Two versions at once (A/B test)', 'Half of the people see a new button. Do they watch more?'],
];

/** The same idea, small enough for one developer. */
export const BUILD_IT: [string, string][] = [
  ['One server and one PostgreSQL', 'People sign in, and see a list of films.'],
  ['Cut one film with FFmpeg', 'Make three sizes, in pieces of a few seconds. This way of cutting is called HLS. Put them in object storage.'],
  ['A CDN in front, and a player', 'The free player hls.js takes one piece after another, and chooses the size.'],
  ['A queue and one worker', 'Now FFmpeg runs in the background each time you upload a film.'],
  ['Save where people stopped', 'Every ten seconds is enough. Add Redis when the front page gets slow, not before.'],
  ['Monitoring and a backup', 'Before the first person pays you.'],
];

/** What the player has for one kind of work, in words. The workers that read the list of news are the teams, and make no films. */
export function mineFor(design: Design, kind: Kind): string[] {
  const teams = new Set(design.edges.filter((e) => design.nodes.some((n) => n.id === e.from && n.kind === 'stream')).map((e) => e.to));
  return design.nodes.filter((n) => n.kind === kind && !(kind === 'worker' && teams.has(n.id))).map((n) => {
    const copies = Number(n.cfg.copies ?? 1);
    return copies > 1 ? `${n.name} (${copies} copies)` : n.name;
  });
}

export const NETFLIX: RealSite = {
  company: 'Netflix', at: AT_NETFLIX, jobs: JOBS, leftOut: LEFT_OUT, buildIt: BUILD_IT,
  began: 'You began with a room full of discs.',
  enough: 'Stop here. This is enough for your first few thousand viewers. Add the other parts when your own numbers show that you need them, the way you did in the story.',
};

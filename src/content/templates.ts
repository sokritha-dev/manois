import { makeNode } from '../engine/catalog';
import type { Config, Design, Kind } from '../engine/types';
import { place } from './layout';

type Spot = [kind: Kind, column: number, row: number, cfg?: Config, name?: string];

/** Builds a design from a small grid: columns run left to right, rows top to bottom. */
export function build(parts: Record<string, Spot>, ...links: string[]): Design {
  return {
    nodes: Object.entries(parts).map(([id, [kind, column, row, cfg, name]]) => {
      const { x, y } = place(column, row);
      return makeNode(kind, id, x, y, cfg, name);
    }),
    edges: links.map((link) => {
      const [from, to] = link.split('>');
      return { id: `${from}-${to}`, from, to };
    }),
  };
}

export interface Template {
  id: string;
  name: string;
  about: string;
  tryThis: string;
  design: () => Design;
}

export const TEMPLATES: Template[] = [
  {
    id: 'first-app',
    name: 'First web app',
    about: 'One server and one database. Where almost every product starts.',
    tryThis: 'Raise the traffic slowly and see which part fills up first.',
    design: () => build({
      users: ['users', 0, 0, { rps: 150, readPct: 90 }], app: ['server', 1, 0], db: ['db', 2, 0],
    }, 'users>app', 'app>db'),
  },
  {
    id: 'online-shop',
    name: 'Online shop',
    about: 'Product photos come from a CDN, popular products from a cache, and payments run in the background.',
    tryThis: 'Slow down the payment service. Shoppers should not notice.',
    design: () => build({
      users: ['users', 0, 1, { rps: 800, staticPct: 50, readPct: 90 }, 'Shoppers'], cdn: ['cdn', 1, 1], files: ['storage', 2, 0, {}, 'Product photos'],
      lb: ['lb', 2, 1], app: ['server', 3, 1, { copies: 2 }, 'Shop server'], cache: ['cache', 4, 0], db: ['db', 4, 1, { replicas: 1 }],
      queue: ['queue', 3, 2, {}, 'Orders'], worker: ['worker', 4, 2, { slots: 30 }, 'Order worker'], pay: ['external', 5, 2, { latency: 400 }, 'Payment service'],
    }, 'users>cdn', 'cdn>files', 'cdn>lb', 'lb>app', 'app>cache', 'app>db', 'app>queue', 'queue>worker', 'worker>db', 'worker>pay'),
  },
  {
    id: 'social-feed',
    name: 'Social feed',
    about: 'Many people read, few people post. Replicas and a cache share the reads.',
    tryThis: 'Kill the cache and watch the database.',
    design: () => build({
      users: ['users', 0, 1, { rps: 2000, staticPct: 30, readPct: 97, keys: 50000, pattern: 'wave' }, 'Readers'], cdn: ['cdn', 1, 1], lb: ['lb', 2, 1],
      app: ['server', 3, 1, { copies: 2, slots: 60, ms: 15, autoscale: true }, 'Feed server'], cache: ['cache', 4, 0, { size: 10000 }],
      db: ['db', 4, 1, { replicas: 2 }, 'Posts'], files: ['storage', 2, 0, {}, 'Photos'],
    }, 'users>cdn', 'cdn>files', 'cdn>lb', 'lb>app', 'app>cache', 'app>db'),
  },
  {
    id: 'ticket-sale',
    name: 'Ticket sale',
    about: 'Quiet most of the time, then everyone arrives in the same minute.',
    tryThis: 'Remove the gateway and run it again.',
    design: () => build({
      users: ['users', 0, 0, { rps: 2500, readPct: 70, pattern: 'spike', retries: 2 }, 'Fans'], gate: ['gateway', 1, 0, { limit: 1500, burst: 300 }], lb: ['lb', 2, 0],
      app: ['server', 3, 0, { copies: 2, autoscale: true, maxCopies: 6 }, 'Ticket server'], cache: ['cache', 4, 0, { ttl: 5 }], db: ['db', 4, 1, {}, 'Seats'],
      queue: ['queue', 3, 1, {}, 'Bookings'], worker: ['worker', 4, 2, { slots: 15 }, 'Booking worker'],
    }, 'users>gate', 'gate>lb', 'lb>app', 'app>cache', 'app>db', 'app>queue', 'queue>worker', 'worker>db'),
  },
  {
    id: 'under-attack',
    name: 'Under attack',
    about: 'A flood, a password thief and a data thief, against a firewall and a gateway.',
    tryThis: 'Remove the firewall, or turn off "Safe database queries" on the server.',
    design: () => build({
      flood: ['attacker', 0, 0, { attack: 'flood', rps: 3000 }, 'Flood'], users: ['users', 0, 1, { rps: 400 }],
      thief: ['attacker', 0, 2, { attack: 'password', rps: 600, addresses: 40 }, 'Password thief'], spy: ['attacker', 1, 2, { attack: 'inject', rps: 60 }, 'Data thief'],
      wall: ['waf', 1, 1], gate: ['gateway', 2, 1, { limit: 2000, perVisitor: 2 }], lb: ['lb', 3, 1],
      app: ['server', 4, 1, { copies: 2, twoStep: true, private: true }], db: ['db', 5, 1],
    }, 'users>wall', 'flood>wall', 'thief>wall', 'spy>wall', 'wall>gate', 'gate>lb', 'lb>app', 'app>db'),
  },
  {
    id: 'microservices',
    name: 'Small services',
    about: 'One server calls two others for every request, each with its own database.',
    tryThis: 'Slow down only the stock database, and follow the delay back to the users.',
    design: () => build({
      users: ['users', 0, 1, { rps: 300 }], gate: ['gateway', 1, 1, { limit: 2000 }], api: ['server', 2, 1, { ms: 5, slots: 100 }, 'API server'],
      profile: ['server', 3, 0, { ms: 10 }, 'Profile service'], stock: ['server', 3, 2, { ms: 10 }, 'Stock service'],
      pdb: ['db', 4, 0, {}, 'Profile database'], sdb: ['db', 4, 2, {}, 'Stock database'],
    }, 'users>gate', 'gate>api', 'api>profile', 'api>stock', 'profile>pdb', 'stock>sdb'),
  },
  {
    id: 'split-database',
    name: 'Split database',
    about: 'Too many writes for one database, so each one stores half of the items.',
    tryThis: 'Kill one database. Which users are affected?',
    design: () => build({
      users: ['users', 0, 1, { rps: 1200, readPct: 40 }], lb: ['lb', 1, 1], app: ['server', 2, 1, { copies: 3 }],
      a: ['db', 3, 0, {}, 'Database A'], b: ['db', 3, 2, {}, 'Database B'],
    }, 'users>lb', 'lb>app', 'app>a', 'app>b'),
  },
  {
    id: 'ai-assistant',
    name: 'AI assistant',
    about: 'A rented model with facts, a memory, a guard, and an own model as a spare.',
    tryThis: 'Turn off the AI model, or take away the facts and watch the wrong answers.',
    design: () => build({
      users: ['users', 0, 0, { rps: 400, askPct: 20, timeout: 12000 }], lb: ['lb', 1, 0], app: ['server', 2, -1, { copies: 2 }, 'Shop server'], db: ['db', 3, -1],
      chat: ['server', 2, 0, { slots: 200, depTimeout: 12000 }, 'Chat server'], memory: ['cache', 2, 1, { size: 10000, ttl: 600 }, 'Remembered answers'], facts: ['vector', 3, 1, {}, 'Company facts'],
      guard: ['guard', 3, 0], model: ['model', 4, 0], gpu: ['gpu', 4, 1, { copies: 2 }],
    }, 'users>lb', 'lb>app', 'lb>chat', 'app>db', 'chat>memory', 'chat>facts', 'chat>guard', 'guard>model', 'guard>gpu'),
  },
];

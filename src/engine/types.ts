export type Kind =
  | 'users'
  | 'cdn'
  | 'gateway'
  | 'lb'
  | 'server'
  | 'cache'
  | 'db'
  | 'queue'
  | 'worker'
  | 'storage'
  | 'external'
  | 'attacker'
  | 'waf' | 'shield' | 'captcha' | 'login' | 'vpn' | 'certs' | 'detect'
  | 'chain' | 'rpc' | 'wallet' | 'indexer' | 'multisig'
  | 'dns'
  | 'nat'
  | 'model' | 'gpu' | 'vector' | 'guard'
  | 'box' // keeps films inside an internet company
  | 'feed' // keeps the newest posts of everybody, ready to be read
  | 'graph' // knows who is a friend of whom
  | 'geo' // knows who is near a place
  | 'inbox' // keeps messages for phones that are off
  | 'monitor' | 'backup' | 'release' | 'monkey' | 'vault' | 'stream' | 'live' | 'function';

export type ConfigValue = number | string | boolean;
export type Config = Record<string, ConfigValue>;

export interface DesignNode {
  id: string;
  kind: Kind;
  name: string;
  x: number;
  y: number;
  cfg: Config;
}

export interface DesignEdge {
  id: string;
  from: string;
  to: string;
}

export interface Design {
  nodes: DesignNode[];
  edges: DesignEdge[];
}

/** What a request asks for. Static = images and files, read = load data, write = change data, ask = a question for an AI model, watch = is there any news yet? */
/** 'film' is a few seconds of a film. Somebody who watches asks for the next piece again and again. */
/** 'card' asks who owns a digital card, and 'send' gives one to somebody else. Both need a blockchain. */
/** 'near' asks which drivers are close, and 'place' is the phone of a driver that says where it is. */
/** 'feed' is one page with the news of all your friends, and 'friends' asks who the friends of your friends are. */
export type RequestKind = 'static' | 'read' | 'write' | 'ask' | 'watch' | 'card' | 'send' | 'film' | 'feed' | 'friends' | 'near' | 'place';

/** Why a request failed. `ok` means it did not. */
export type Outcome =
  | 'ok'
  | 'timeout' // the caller stopped waiting
  | 'overload' // the waiting line was full
  | 'crashed' // the machine was down
  | 'limited' // a rate limit said no
  | 'error' // the service answered with an error
  | 'breaker' // a circuit breaker failed fast
  | 'unreachable' // nothing was connected
  | 'blocked'; // a security rule said no

/** What an attacker tries. 'fake' opens accounts for people who do not exist, 'ghost' gets paid for rides that never happened, 'peek' reads messages inside your building, and 'spam' writes to people to get their money. An insider signs in with a stolen staff password, a key thief uses your secret key, and ransom locks your data. */
export type Attack = 'flood' | 'password' | 'inject' | 'listen' | 'trick' | 'insider' | 'key' | 'ransom' | 'drain' | 'fake' | 'ghost' | 'peek' | 'spam';

export type FailureReason = Exclude<Outcome, 'ok'>;

/** The exact cause of a failure. The outcome says what happened, the cause says why. */
export type Cause =
  | 'not-connected' // people have nowhere to go
  | 'old-address' // people still know an address that was switched off
  | 'no-chain' // a card lives on a blockchain, and there is no road to one
  | 'no-wallet' // nobody can prove that the card is theirs
  | 'chain-full' // more cards are sent than the blockchain can write
  | 'files-only' // there is only a file host, and it cannot run code
  | 'nothing-behind' // a part that passes requests on has nobody to pass them to
  | 'no-database'
  | 'no-outside' // the outside service that the story needs is not connected
  | 'no-model' // nobody can answer a question
  | 'no-news' // a real-time server that has nothing to tell
  | 'data-lost' // somebody deleted the data
  | 'held-for-ransom' // criminals locked the data
  | 'bad-release' // a new version of the code is broken
  | 'no-names' // a page needs the names of the products, and nobody can tell them
  | 'bad-page' // one page has a mistake, and it stops the whole program that it is in
  | 'no-driver' // more people want a ride than there are free drivers
  | 'photos-full' // a file host cannot look up more photos
  | 'films-full' // a part cannot send more pieces of film
  | 'connections-full'
  | 'no-way-out' // a private machine without a NAT gateway
  | 'private-door' // visitors were sent straight to a private part
  | 'switched-off'
  | 'crashed' // the machine gave up after its waiting line stayed full
  | 'starting'
  | 'line-full'
  | 'queue-full'
  | 'no-hands' // a worker got a job straight from a server, and was busy
  | 'forgotten' // a server kept the orders only in its own memory, and was restarted
  | 'gave-up' // the visitor stopped waiting
  | 'stopped-waiting' // one part stopped waiting for another
  | 'limited'
  | 'visitor-limit'
  | 'service-limit'
  | 'service-error'
  | 'broken' // somebody made this part fail on purpose
  | 'breaker'
  | 'firewall';

/** Failures with the same cause, at the same place, for the same kind of request. */
export interface Failure {
  cause: Cause;
  at: string;
  /** The part that was waiting, when one part stopped waiting for another. */
  from?: string;
  kind: RequestKind;
  count: number;
}

export interface Result {
  outcome: Outcome;
  cause?: Cause;
  from?: string;
  /** The node where the failure happened. */
  at: string;
  /** Only set by a cache lookup. */
  hit?: boolean;
}

export type FaultAction = 'kill' | 'killOne' | 'restore' | 'slow' | 'normalSpeed' | 'errors' | 'noErrors'
  // Only used by the story: a machine that no one can repair, deleted data, and a broken new version.
  // From then on, people only know the name of the shop, so they need a part that looks it up.
  | 'destroy' | 'wipe' | 'badRelease' | 'badPage' | 'newName' | 'restart'
  // Every answer is wrong, until 'noErrors'.
  | 'wrong';

export interface InstanceView {
  state: 'up' | 'booting' | 'down' | 'draining';
  busy: number;
  slots: number;
  waiting: number;
  /** Database only: the instance that takes writes. */
  primary: boolean;
}

export interface NodeStats {
  /** Requests that arrived, per second. */
  rps: number;
  failed: number;
  /** 0 to 1. The share of slots that were busy. 0 for parts without slots. */
  utilization: number;
  waiting: number;
  p50: number;
  p95: number;
  /** Cache and CDN only. Null when nothing was looked up. */
  hitRatio: number | null;
  staleReads: number;
  deadJobs: number;
  /** Requests stopped by a security rule, per second. */
  blocked: number;
  /** Accounts or data stolen here, per second. */
  stolen: number;
  /** Queue only: how long the oldest job has waited. */
  oldestJobMs: number;
  up: number;
  total: number;
  /** What the use of this part costs in a month, on top of its fixed price. */
  spend: number;
  /** Machines that are down because they were overloaded, not because somebody switched them off. */
  crashed: number;
}

export interface Snapshot {
  t: number;
  /** User requests that finished well, per second. */
  okRps: number;
  failedRps: number;
  /** User requests that started, per second, without retries. */
  offeredRps: number;
  /** Every attempt including retries, per second. */
  attemptRps: number;
  p50: number;
  p95: number;
  p99: number;
  reasons: Partial<Record<FailureReason, number>>;
  /** Which node the failures came from. */
  blame: Record<string, number>;
  /** Every failed request, grouped by its exact cause. */
  failures: Failure[];
  /** The same for jobs that a worker could not finish. */
  jobFailures: Failure[];
  answered: Record<RequestKind, number>;
  /** Answers from the assistant that were not true. */
  wrong: number;
  nodes: Record<string, NodeStats>;
  edges: Record<string, { rps: number; failed: number; attacks: number }>;
  cost: number;
  security: Security;
}

export interface Security {
  /** Attack requests that finished, and how many of them were stopped. */
  attacks: number;
  stopped: number;
  /** Accounts taken over by guessing passwords. */
  accounts: number;
  /** Times an attacker read data from a database. */
  leaks: number;
  /** Real users stopped by mistake. */
  mistakes: number;
}

export interface Totals {
  ok: number;
  failed: number;
  /** 0 to 1. */
  successRate: number;
  /** The share of answers from the assistant that were not true, from 0 to 1. */
  wrong: number;
  /** Orders that were saved, and then lost for good. */
  lost: number;
  /** The share of messages that a team never got, from 0 to 1. */
  unheard: number;
  /** Rides that got a driver who already had one. */
  double: number;
  /** Rides that were paid more than once. */
  twice: number;
  /** Messages that never arrived, by the reason. They are also in `lost`. */
  off: number;
  dropped: number;
  burned: number;
  /** Messages that arrived after a newer one from the same chat. */
  mixed: number;
  p50: number;
  p95: number;
  p99: number;
  averageCost: number;
  /** Jobs still waiting in all queues. */
  backlog: number;
  security: Security;
  deadJobs: number;
}

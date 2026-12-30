import type { DesignNode, NodeStats } from '../engine/types';
import { count, ms } from './format';

export type Health = 'idle' | 'ok' | 'warn' | 'bad' | 'down';

export function health(node: DesignNode, s: NodeStats | undefined): Health {
  if (!s) return 'idle';
  if (node.kind === 'attacker') return 'idle';
  if (s.stolen > 0) return 'bad';
  if (node.kind !== 'users' && s.up === 0) return 'down';
  if (s.rps > 0 && s.failed / s.rps > 0.05) return 'bad';
  if (s.utilization > 0.95 && s.waiting > 5) return 'bad';
  if ((node.kind === 'queue' || node.kind === 'stream') && s.oldestJobMs > 15000) return 'bad';
  if (s.utilization > 0.8 || s.up < s.total || (node.kind === 'queue' && s.oldestJobMs > 3000)) return 'warn';
  if (s.rps > 0 && s.failed / s.rps > 0.02) return 'warn';
  return s.rps > 0 || s.waiting > 0 ? 'ok' : 'idle';
}

export const HEALTH_TEXT: Record<Health, string> = { idle: 'Idle', ok: 'Healthy', warn: 'Under pressure', bad: 'In trouble', down: 'Down' };

/** The one number that matters most for this kind of part. */
export function headline(node: DesignNode, s: NodeStats | undefined): string {
  if (!s) return 'Not started';
  if (node.kind !== 'users' && s.up === 0) return 'Down';
  if (s.stolen > 0 && node.kind === 'db') return 'Data stolen';
  if (s.stolen > 0 && node.kind === 'server') return 'Account stolen';
  switch (node.kind) {
    case 'users': return `${count(s.rps)} requests/s`;
    case 'server':
    case 'db':
    case 'worker': return s.waiting > 0 ? `${count(s.waiting)} waiting` : `${Math.round(s.utilization * 100)}% busy`;
    case 'box':
    case 'cache':
    case 'cdn': return s.hitRatio === null ? 'No lookups' : `${Math.round(s.hitRatio * 100)}% found`;
    case 'queue': return s.waiting ? `${count(s.waiting)} jobs waiting` : 'Empty';
    case 'dns': return `${count(s.rps)} visits/s`;
    case 'monitor': return 'Watching';
    case 'backup': return `A copy every ${Number(node.cfg.every)} s`;
    case 'release': return 'Ready';
    case 'monkey': return `Pulls a plug every ${Number(node.cfg.every)} s`;
    case 'vault': return `A new key every ${Number(node.cfg.every)} s`;
    case 'function': return s.rps ? `${count(s.rps)} calls/s` : 'Asleep, costs nothing';
    case 'live': return `${count(s.rps)}/s sent`;
    case 'stream': return s.waiting > 20 ? `${count(s.waiting)} unread` : `${count(s.rps)} messages/s`;
    case 'model': return s.rps ? `Answers in ${ms(s.p50)}` : 'Not used';
    case 'vector': return `${count(s.rps)}/s looked up`;
    case 'guard': return s.blocked >= 1 ? `${count(s.blocked)}/s stopped` : `${count(s.rps)}/s checked`;
    case 'gpu': return s.waiting > 0 ? `${count(s.waiting)} waiting` : `${Math.round(s.utilization * 100)}% busy`;
    case 'feed':
    case 'graph':
    case 'inbox':
    case 'geo': return s.waiting > 0 ? `${count(s.waiting)} waiting` : `${count(s.rps)}/s answered`;
    case 'nat': return `${count(s.rps)}/s going out`;
    case 'attacker': return node.cfg.attack === 'listen' ? 'Listening' : node.cfg.attack === 'ransom' ? 'Inside, waiting' : s.rps ? `${count(s.rps)} attacks/s` : 'Waiting';
    case 'chain': return s.waiting ? `${count(s.waiting)} waiting` : `${count(s.rps)}/s, ${node.cfg.network === 'main' ? 'main network' : 'layer 2'}`;
    case 'indexer': return `${count(s.rps)}/s looked up`;
    case 'wallet': return 'Customers sign themselves';
    case 'multisig': return 'Three people say yes';
    case 'login': return 'Asks for a second proof';
    case 'vpn': return 'Staff only';
    case 'certs': return 'Certificates are fresh';
    case 'detect': return `Acts after ${Number(node.cfg.after)} s`;
    case 'shield':
    case 'captcha':
    case 'waf': return `${count(s.blocked)}/s stopped`;
    case 'gateway': return s.blocked >= 1 ? `${count(s.blocked)}/s stopped` : s.failed >= 1 ? `${count(s.failed)}/s failed` : `${count(s.rps)}/s passed`;
    case 'external': return s.rps ? `Answers in ${ms(s.p50)}` : 'Not used';
    default: return `${count(s.rps)}/s`;
  }
}

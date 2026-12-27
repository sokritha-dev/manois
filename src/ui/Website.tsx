import { retell } from '../content/challenges';
import { TALES } from '../content/tales';
import { Site } from '../shop/Site';
import type { Weather } from '../shop/Shop';
import { companyFrom } from '../state/company';
import { useStore } from '../state/store';

/** What customers feel right now, measured over the last few seconds of the running system. */
function useWeather(): (Weather & { hosted: boolean }) | undefined {
  const sim = useStore((s) => s.sim);
  const design = useStore((s) => s.design);
  useStore((s) => s.beat);
  const recent = sim.history.slice(-4);
  const ok = recent.reduce((a, s) => a + s.okRps, 0);
  const all = recent.reduce((a, s) => a + s.okRps + s.failedRps, 0);
  if (all === 0) return undefined;
  const success = ok / all;
  const p95 = Math.max(0, ...recent.map((s) => s.p95));
  // A page on web hosting keeps loading when the server behind the orders is in trouble.
  const asked = recent.reduce((a, s) => a + s.answered.ask, 0);
  const unanswered = recent.reduce((a, s) => a + s.failures.reduce((b, f) => b + (f.kind === 'ask' ? f.count : 0), 0), 0);
  const model = design.nodes.find((n) => n.kind === 'model' || n.kind === 'gpu');
  const assistant = asked + unanswered > 0
    ? { answered: asked / (asked + unanswered), wrong: asked ? recent.reduce((a, s) => a + s.wrong, 0) / asked : 0, thinking: model ? recent[recent.length - 1].nodes[model.id]?.p50 ?? 900 : 900 }
    : {};
  const users = design.nodes.find((n) => n.kind === 'users');
  // Follow the name to the places behind it.
  const doors = design.nodes.filter((n) => n.kind === 'dns' || n.kind === 'users').map((n) => n.id);
  const host = design.nodes.find((n) => n.kind === 'storage' && design.edges.some((e) => doors.includes(e.from) && e.to === n.id));
  if (!users || !host) return { hosted: false, page: success, orders: success, slow: p95 > 700 && asked === 0, p95, ...assistant };
  const code = 1 - Number(users.cfg.staticPct) / 100;
  const orders = code > 0 ? Math.max(0, 1 - (all - ok) / (all * code)) : 1;
  const works = (recent[recent.length - 1].nodes[host.id]?.up ?? 1) > 0;
  return { hosted: true, page: works ? 1 : 0, orders, slow: false, p95, ...assistant };
}

/** A visit to the shop's website, as a customer. */
export function Website() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.challenge);
  const running = useStore((s) => s.running);
  const weather = useWeather();
  const chapter = open ? TALES[open.tale].chapters.indexOf(open) : companyFrom(progress).next;
  const failing = weather ? Math.round((1 - weather.orders) * 100) : 0;
  const when = running ? 'Right now' : 'At the end of the test';
  const words = !weather ? 'Run the test, then come back here to see what your customers see.'
    : failing >= 1 ? (weather.hosted ? `${when} the page loads, but ${failing} of 100 orders fail.` : `${when}, ${failing} of 100 requests fail.`)
      : (weather.wrong ?? 0) > 0.02 ? `It works, but ${Math.round(weather.wrong! * 100)} of 100 answers from the assistant are wrong.`
        : weather.p95 > 700 ? (weather.answered === undefined ? 'It works, but customers have to wait.' : `It works. The assistant thinks for about ${((weather.thinking ?? 0) / 1000).toFixed(1)} seconds.`) : `It works. 95 of 100 requests are answered within ${Math.round(weather.p95)} ms.`;
  return (
    <div className="visit">
      <p role="status" className={failing >= 5 ? 'bad' : ''}>{open ? retell(open, words) : words}</p>
      <Site tale={progress.tale} name={progress.name} chapter={chapter} weather={weather} />
    </div>
  );
}

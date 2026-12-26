import { useEffect, useRef, useState, type PointerEvent } from 'react';

export interface Series {
  name: string;
  color: string;
  /** Null where there is nothing to show. */
  values: (number | null)[];
  area?: boolean;
}

interface Props {
  title: string;
  series: Series[];
  /** Label for each point, such as "12 s". */
  labels: string[];
  format: (n: number) => string;
  /** Leave room so the line grows from left to right. */
  slots?: number;
  height?: number;
}

function niceTop(max: number): number {
  if (max <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((k) => k * power).find((k) => k >= max * 1.02) ?? power * 10;
}

/** One small line chart with one axis. Hover or touch to read exact values. */
export function Chart({ title, series, labels, format, slots, height = 112 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(120, e.contentRect.width)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const n = labels.length;
  const room = Math.max(2, slots ?? n);
  const top = niceTop(Math.max(0, ...series.flatMap((s) => s.values.map((v) => v ?? 0))));
  const left = 58;
  const x = (i: number) => left + (i / (room - 1)) * (width - left - 6);
  const y = (v: number) => 6 + (1 - Math.min(1, v / top)) * (height - 30);
  /** One list of points for each stretch without gaps. */
  const stretches = (values: Series['values']) => {
    const out: string[][] = [[]];
    values.forEach((v, i) => (v === null ? out.push([]) : out[out.length - 1].push(`${x(i).toFixed(1)} ${y(v).toFixed(1)}`)));
    return out.filter((s) => s.length > 1);
  };
  const say = (v: number | null | undefined) => (v === null || v === undefined ? '–' : format(v));
  const read = (e: PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - b.left - left) / (width - left - 6)) * (room - 1));
    setAt(n ? Math.max(0, Math.min(n - 1, i)) : null);
  };
  const show = at !== null && at < n ? at : n - 1;

  return (
    <figure className="chart">
      <figcaption>
        <b>{title}</b>
        {series.map((s) => (
          <span key={s.name}><i style={{ background: s.color }} /><em>{say(s.values[show])}</em> {s.name}</span>
        ))}
        {at !== null && at < n && <span className="when">at {labels[at]}</span>}
      </figcaption>
      <div ref={box}>
        <svg width={width} height={height} onPointerMove={read} onPointerDown={read} onPointerLeave={() => setAt(null)} role="img" aria-label={`${title}. ${series.map((s) => `${s.name} ${say(s.values[n - 1])}`).join(', ')}`}>
          {[0, 0.5, 1].map((k) => (
            <g key={k}>
              <line className="grid" x1={left} x2={width} y1={y(top * k)} y2={y(top * k)} />
              <text x={left - 8} y={y(top * k) + 5} textAnchor="end">{format(top * k)}</text>
            </g>
          ))}
          <text x={left} y={height - 3}>{labels[0] ?? '0 s'}</text>
          <text x={width - 6} y={height - 3} textAnchor="end">{n >= room ? labels[n - 1] : `${room} s`}</text>
          {n > 1 && series.map((s) => (
            <g key={s.name}>
              {stretches(s.values).map((points) => (
                <g key={points[0]}>
                  {s.area && <path d={`M${points.join('L')}V${y(0)}H${points[0].split(' ')[0]}Z`} fill={s.color} opacity="0.14" />}
                  <path d={`M${points.join('L')}`} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
                </g>
              ))}
            </g>
          ))}
          {at !== null && at < n && (
            <>
              <line className="cross" x1={x(at)} x2={x(at)} y1={4} y2={height - 22} />
              {series.map((s) => s.values[at] !== null && <circle key={s.name} cx={x(at)} cy={y(s.values[at]!)} r="4" fill={s.color} className="point" />)}
            </>
          )}
        </svg>
      </div>
    </figure>
  );
}

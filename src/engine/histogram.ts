const MIN = 0.1;
const STEP = Math.log(1.04);
const BUCKETS = 360; // 0.1 ms up to more than two minutes

/** Counts latencies in log-sized buckets, so any percentile is within about 2% and memory stays fixed. */
export class Histogram {
  private counts = new Uint32Array(BUCKETS);
  total = 0;

  add(ms: number): void {
    const i = ms <= MIN ? 0 : Math.min(BUCKETS - 1, Math.floor(Math.log(ms / MIN) / STEP));
    this.counts[i]++;
    this.total++;
  }

  merge(other: Histogram): void {
    for (let i = 0; i < BUCKETS; i++) this.counts[i] += other.counts[i];
    this.total += other.total;
  }

  percentile(p: number): number {
    if (this.total === 0) return 0;
    const rank = Math.ceil((p / 100) * this.total);
    let seen = 0;
    for (let i = 0; i < BUCKETS; i++) {
      seen += this.counts[i];
      if (seen >= rank) return MIN * Math.exp((i + 0.5) * STEP);
    }
    return MIN * Math.exp(BUCKETS * STEP);
  }

  clear(): void {
    if (this.total === 0) return;
    this.counts.fill(0);
    this.total = 0;
  }
}

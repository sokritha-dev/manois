/** Small seeded generator (mulberry32), so the same design and seed always give the same run. */
export class Random {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(max: number): number {
    return Math.floor(this.next() * max);
  }

  exponential(mean: number): number {
    return -Math.log(1 - this.next()) * mean;
  }

  /** Log-normal with the given mean. Most values sit near it, with a long slow tail, like real services. */
  logNormal(mean: number, sigma = 0.5): number {
    const u = Math.sqrt(-2 * Math.log(1 - this.next()));
    const z = u * Math.cos(2 * Math.PI * this.next());
    return mean * Math.exp(sigma * z - (sigma * sigma) / 2);
  }
}

/** Picks keys so that a few are very popular (Zipf, exponent 1). */
export class PopularKeys {
  private cdf: Float64Array;

  constructor(readonly size: number) {
    this.cdf = new Float64Array(size);
    let sum = 0;
    for (let i = 0; i < size; i++) {
      sum += 1 / (i + 1);
      this.cdf[i] = sum;
    }
    for (let i = 0; i < size; i++) this.cdf[i] /= sum;
  }

  pick(random: Random): number {
    const u = random.next();
    let low = 0;
    let high = this.size - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (this.cdf[mid] < u) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}

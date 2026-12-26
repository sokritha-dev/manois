export const count = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')}M` : n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.0', '')}k` : Math.round(n).toLocaleString('en-US'));
export const ms = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')}M` : n >= 10000 ? `${Math.round(n / 1000)} s` : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${Math.round(n)} ms`);
/** Never rounds up to 100% while something is failing. */
export const share = (n: number): string => (n >= 1 ? '100%' : n >= 0.995 ? `${(Math.floor(n * 10000) / 100).toFixed(2)}%` : `${(n * 100).toFixed(n > 0.9 ? 1 : 0)}%`);
export const money = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;

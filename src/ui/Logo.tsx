/** The sign of Manois, 120 by 120: a pineapple in three diagonal slices. Manois means pineapple in Khmer. */
export const Mark = () => (
  <>
    <path d="M16.0 61.0A44 52 0 0 1 89.8 21.8Z" fill="#ffd640" />
    <path d="M16.7 69.2L94.5 27.8A44 52 0 0 1 103.3 50.8L25.5 92.2A44 52 0 0 1 16.7 69.2Z" fill="#ffab1a" />
    <path d="M104.0 59.0A44 52 0 0 1 30.2 98.2Z" fill="#e87f0c" />
  </>
);
export const Logo = ({ size = 36 }: { size?: number }) => (
  <svg className="logo-mark" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="30" fill="#17171b" /><g transform="translate(18 18) scale(.7)"><Mark /></g></svg>
);
export const Brand = () => <span className="brand-name">Manois<small>System design playground</small></span>;

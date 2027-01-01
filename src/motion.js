// Айнек линзалардын жалпы кыймылы: төмөнкү меню жана абал тандагычтар.
export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Пружина: [абал, ылдамдык]
export const spring = (s, to, stiffness, damping, dt) => {
  s[1] += (stiffness * (to - s[0]) - damping * s[1]) * dt;
  s[0] += s[1] * dt;
};

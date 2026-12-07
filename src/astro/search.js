/** One minute in days: the resolution of every event search. */
export const RESOLUTION = 1 / 1440;

/** Bisect between a (index i0) and b (different index) to the first change. */
export function refine(f, a, b, i0, res = RESOLUTION) {
  while (b - a > res) {
    const m = (a + b) / 2;
    if (Math.floor(f(m)) === i0) a = m; else b = m;
  }
  return b;
}

/**
 * Find the next moment after jd where Math.floor(f(t)) changes.
 * @returns {{jd:number,index:number}|null}
 */
export function findNextChange(f, jd, step, maxDays) {
  const i0 = Math.floor(f(jd));
  for (let t = jd; t < jd + maxDays; t += step) {
    const t2 = t + step;
    if (Math.floor(f(t2)) !== i0) {
      const at = refine(f, t, t2, i0);
      return { jd: at, index: Math.floor(f(at)) };
    }
  }
  return null;
}

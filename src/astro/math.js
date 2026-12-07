// Angle helpers shared by every astronomy module. All angles are in degrees.
export const D2R = Math.PI / 180;
export const R2D = 180 / Math.PI;

/** Normalise an angle into [0, 360). */
export const rev = (x) => ((x % 360) + 360) % 360;
/** Normalise an angle into (-180, 180]. */
export const wrap180 = (x) => { const r = rev(x); return r > 180 ? r - 360 : r; };

export const sind = (x) => Math.sin(x * D2R);
export const cosd = (x) => Math.cos(x * D2R);
export const atan2d = (y, x) => Math.atan2(y, x) * R2D;

/** Solve Kepler's equation E - e·sin E = M (degrees) by Newton iteration. */
export function kepler(M, e) {
  M = rev(M);
  let E = M + e * R2D * sind(M) * (1 + e * cosd(M));
  for (let k = 0; k < 12; k++) {
    const dE = (E - e * R2D * sind(E) - M) / (1 - e * cosd(E));
    E -= dE;
    if (Math.abs(dE) < 1e-7) break;
  }
  return E;
}

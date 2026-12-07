import { rev } from './math.js';

/** Mean lunar ascending node (Rahu), ecliptic of date. Ketu is opposite. */
export const meanRahu = (d) => rev(125.1228 - 0.0529538083 * d);

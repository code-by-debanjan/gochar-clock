// Chart registry: one renderer per chart style. Add a style by adding a renderer here
// and an option in controls/chartSettings.js.
import { renderClock } from './clock.js';
import { renderNorth } from './north.js';
import { renderSouth } from './south.js';
import { renderEast } from './east.js';

export const RENDERERS = { clock: renderClock, north: renderNorth, south: renderSouth, east: renderEast };
export const renderChart = (style, model) => (RENDERERS[style] || renderClock)(model);
export { buildChartModels, chartCaptions, house1Signs } from './models.js';

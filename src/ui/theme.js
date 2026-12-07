// Day/Night theme and Mobile/Tablet/PC layout, both applied as attributes on <html>.
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

export function applyTheme(pref) {
  const theme = pref === 'auto' ? (darkQuery().matches ? 'night' : 'day') : pref;
  document.documentElement.dataset.theme = theme;
}
export const onSystemThemeChange = (fn) => darkQuery().addEventListener('change', fn);

export const BREAKPOINTS = { mobile: 640, tablet: 1024 };
export function layoutFor(pref, width) {
  if (pref !== 'auto') return pref;
  return width < BREAKPOINTS.mobile ? 'mobile' : width < BREAKPOINTS.tablet ? 'tablet' : 'desktop';
}
/** Returns the layout and whether it changed. */
export function applyLayout(pref) {
  const root = document.documentElement;
  const layout = layoutFor(pref, window.innerWidth);
  const changed = root.dataset.layout !== layout;
  root.dataset.layout = layout;
  root.dataset.layoutForced = String(pref !== 'auto');
  return { layout, changed };
}

// Style module: the page's UI design, applied as <html data-style>. The CSS lives in src/styles/designs/.
export const STYLES = [
  ['minimal', 'Minimal'],
  ['neumorphism', 'Neumorphism'],
  ['neubrutalism', 'Neubrutalism'],
  ['glass', 'Glass UI'],
  ['claymorphism', 'Claymorphism'],
];
export const STYLE_IDS = STYLES.map(([id]) => id);

export function applyStyle(id) {
  document.documentElement.dataset.style = STYLE_IDS.includes(id) ? id : STYLE_IDS[0];
}

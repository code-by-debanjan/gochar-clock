// Tiny DOM helpers so components read declaratively without a framework.

/** Create an element. Props: class, text, html, on* listeners, booleans, other attributes. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** A <select> from [value, label] pairs. */
export function selectEl({ id, options, value, onChange }) {
  const s = h('select', { id });
  for (const [v, label] of options) s.append(h('option', { value: v }, label));
  s.value = String(value);
  if (onChange) s.addEventListener('change', () => onChange(s.value));
  return s;
}

/** Labelled form field. */
export const field = (label, control, hint) =>
  h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), control,
    hint ? h('span', { class: 'field-hint' }, hint) : null);

/** Collapsible settings group. */
export const group = (id, title, ...content) =>
  h('details', { class: 'group', id, open: true }, h('summary', {}, title), h('div', { class: 'group-body' }, ...content));

/** Escape text for use inside HTML or SVG strings. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

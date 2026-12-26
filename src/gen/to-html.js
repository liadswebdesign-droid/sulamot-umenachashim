// A tiny static renderer for components without hooks: used by the tests and by the contact sheet, not by the app.
import { Fragment } from 'preact';

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export function toHtml(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(toHtml).join('');
  if (typeof node !== 'object') return esc(node);
  const { type, props: { children, ...props } } = node;
  if (type === Fragment) return toHtml(children);
  if (typeof type === 'function') return toHtml(type(node.props));
  const attrs = Object.entries(props).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
  return `<${type}${attrs}>${toHtml(children)}</${type}>`;
}

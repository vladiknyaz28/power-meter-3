// js/ui/dom.js
export const $ = id => document.getElementById(id);

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'className') {
      node.className = v;
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, v);
    }
  }

  for (const ch of children) {
    if (ch?.nodeType) {
      node.appendChild(ch);
    } else {
      node.appendChild(document.createTextNode(String(ch ?? '')));
    }
  }

  return node;
}
// Draws the hands. Every drawing is put once into a hidden sprite, centred in the same square,
// so that the hands keep their size relative to each other wherever they are shown.

import { HANDS } from './hands';
import { LETTERS } from './letters';

const SVG = 'http://www.w3.org/2000/svg';
const BOX = 580;

export function installSprite(): void {
  const sprite = document.createElementNS(SVG, 'svg');
  sprite.setAttribute('aria-hidden', 'true');
  sprite.setAttribute('class', 'sprite');
  for (const letter of LETTERS) {
    const art = HANDS[letter];
    if (!art) continue;
    const symbol = document.createElementNS(SVG, 'symbol');
    symbol.id = `hand-${letter}`;
    symbol.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`);
    const group = document.createElementNS(SVG, 'g');
    group.setAttribute('transform', `translate(${(BOX - art.w) / 2} ${(BOX - art.h) / 2})`);
    for (const { d, sw } of art.paths) {
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'currentColor');
      if (sw) {
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', String(sw));
      }
      group.append(path);
    }
    symbol.append(group);
    sprite.append(symbol);
  }
  document.body.prepend(sprite);
}

/** A hand for `letter`. With a label it is announced as a picture, without one it is decoration. */
export function hand(letter: string | null, label?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`);
  svg.setAttribute('class', 'hand');
  svg.append(document.createElementNS(SVG, 'use'));
  setHand(svg, letter, label);
  return svg;
}

export function setHand(svg: SVGSVGElement, letter: string | null, label?: string): void {
  const use = svg.querySelector('use');
  if (!use) return;
  if (letter && HANDS[letter]) use.setAttribute('href', `#hand-${letter}`);
  else use.removeAttribute('href');
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.removeAttribute('aria-hidden');
  } else {
    svg.removeAttribute('role');
    svg.removeAttribute('aria-label');
    svg.setAttribute('aria-hidden', 'true');
  }
}

/** Keeps the letters A to Z and single spaces, in capitals. */
export function clean(text: string, max = 28): string {
  return text
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z ]+/g, '')
    .replace(/ +/g, ' ')
    .trimStart()
    .slice(0, max);
}

/** Rewrites a text field to what `clean` keeps, and leaves the caret where it was. */
export function tidy(input: HTMLInputElement, max?: number): string {
  const text = clean(input.value, max);
  if (text !== input.value) {
    const caret = clean(input.value.slice(0, input.selectionStart ?? input.value.length), max).length;
    input.value = text;
    input.setSelectionRange(caret, caret);
  }
  return text;
}

type Child = Node | string | null | undefined | false;

/** A small element builder: el('button.primary', { type: 'button' }, 'Play'). */
export function el<K extends keyof HTMLElementTagNameMap>(
  spec: K | `${K}.${string}`,
  attrs: Record<string, string | boolean | number> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag as K);
  if (classes.length) node.className = classes.join(' ');
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false) continue;
    node.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children) if (child) node.append(child);
  return node;
}

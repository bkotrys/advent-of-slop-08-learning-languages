import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './style.css';

import { alphabetPanel } from './alphabet';
import { el, installSprite } from './hand';
import type { Panel } from './panel';
import { practicePanel } from './practice';
import { spellPanel } from './spell';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

installSprite();

interface Tab {
  id: string;
  button: HTMLButtonElement;
  panel: Panel;
}

let current: Tab | undefined;

/** Keeps the address in step with what is on the page, so that it can be shared. */
function sync(): void {
  if (current) history.replaceState(null, '', `#${current.panel.hash()}`);
}

const tabs: Tab[] = (
  [
    ['spell', 'Spell', spellPanel],
    ['alphabet', 'Alphabet', alphabetPanel],
    ['practice', 'Practice', practicePanel],
  ] as const
).map(([id, label, make]) => {
  const panel = make(() => current?.id === id && sync());
  const button = el('button.tab', { type: 'button', id: `tab-${id}`, 'aria-controls': `panel-${id}` }, label);
  panel.root.id = `panel-${id}`;
  panel.root.setAttribute('aria-labelledby', button.id);
  panel.root.hidden = true;
  return { id, button, panel };
});

function activate(tab: Tab, arg = ''): void {
  if (current && current !== tab) current.panel.close();
  current = tab;
  for (const other of tabs) {
    const selected = other === tab;
    other.button.setAttribute('aria-current', String(selected));
    other.panel.root.hidden = !selected;
  }
  tab.panel.open(arg);
  sync();
}

/** Opens what the address names: #spell=HELLO, #alphabet=K, #practice=words. */
function route(): void {
  const raw = location.hash.slice(1);
  const cut = raw.indexOf('=');
  const id = cut < 0 ? raw : raw.slice(0, cut);
  let arg = '';
  try {
    arg = cut < 0 ? '' : decodeURIComponent(raw.slice(cut + 1));
  } catch {
    // An address that does not decode opens the tab without its word.
  }
  const first = tabs[0];
  const tab = tabs.find((candidate) => candidate.id === id) ?? first;
  if (tab) activate(tab, arg);
}

// Plain buttons, not ARIA tabs: the arrow keys belong to the open section, where they step through the letters.
const tablist = el('nav.tabs', { 'aria-label': 'Sections' }, ...tabs.map((tab) => tab.button));
for (const tab of tabs) tab.button.addEventListener('click', () => current !== tab && activate(tab));
app.append(tablist, ...tabs.map((tab) => tab.panel.root));

// Keys typed anywhere but in a field go to the open section: letters answer a question or pick a letter.
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, textarea, select, advent-badge')) return;
  if (event.key === 'Enter' && target?.closest('button, a')) return;
  if (current?.panel.key(event)) event.preventDefault();
});

window.addEventListener('hashchange', route);
route();

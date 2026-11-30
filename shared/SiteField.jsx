// The website in the bar, typed in like the browser's address: it shows the chosen site (its name, its domain in
// grey). A click anywhere on it selects the text and lists websites under it; typing narrows the list down, picked
// with ↑/↓ and Enter or a click. Escape or leaving the field puts the chosen site back.
import { useRef, useState } from 'react';
import { useT } from 'stellar';
import { suggestSites } from './format.js';

// The browser card's address field and its suggestions (BrowserCard, AddressSuggestions), which panels can't import.
const FIELD = 'relative box-border flex h-[30px] min-w-[60px] flex-[1_1_0] cursor-text items-center gap-1.5 rounded-md border border-border '
  + 'bg-input/30 pr-2 pl-0.5 transition-colors hover:not-data-editing:border-ring/60 data-editing:border-ring';
const INPUT = 'h-full min-w-10 flex-[1_1_0] border-0 bg-transparent px-1.5 text-sm text-inherit outline-none '
  + 'placeholder:text-muted-foreground';
const LIST = 'absolute top-[calc(100%+4px)] right-0 left-0 z-10 flex flex-col rounded-lg border border-border bg-popover p-1 '
  + 'text-popover-foreground shadow-2xl';
const OPTION = 'flex h-8 min-w-0 cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent px-2 text-left text-sm '
  + 'text-foreground aria-selected:bg-accent';

/** Which suggestion ↑/↓ move to: from the typed text (-1) down the list and round again. */
const step = (index, delta, count) => {
  const next = index + delta;
  if (next >= count) return -1;
  return next < -1 ? count - 1 : next;
};

export function SiteField({ host, sites, onPick }) {
  const t = useT();
  const input = useRef(null);
  const site = sites.find((s) => s.domain === host);
  const name = site?.title || host;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [typed, setTyped] = useState(false);
  const [index, setIndex] = useState(-1);
  // From the first click the list is there; typing narrows it down (the site's own name, selected, matches nothing).
  const matches = editing ? suggestSites(sites, typed ? draft : '') : [];

  const pick = (domain) => {
    input.current?.blur();
    if (domain && domain !== host) onPick(domain);
  };
  const onKeyDown = (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches.length) {
      e.preventDefault();
      setIndex((i) => step(i, e.key === 'ArrowDown' ? 1 : -1, matches.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Without typing or choosing, Enter keeps the site that was there.
      pick((matches[index] || (typed ? matches[0] : null))?.domain);
    } else if (e.key === 'Escape') {
      input.current?.blur();
    }
  };

  // A click anywhere on the field (the domain, the room after it) goes into the input, as on the name itself.
  const onFieldMouseDown = (e) => {
    if (e.target === input.current || e.target.closest('[role=listbox]')) return;
    e.preventDefault();
    input.current?.focus();
  };

  return (
    <div className={FIELD} data-editing={editing ? '' : undefined} onMouseDown={onFieldMouseDown}>
      {/* Not editing, the field is as wide as the name, so the domain follows it as in the browser. */}
      <input ref={input} className={`${INPUT} ${editing ? '' : 'max-w-[70%] flex-none field-sizing-content'}`}
        aria-label={t('website')} placeholder={t('searchSites')} spellCheck={false} role="combobox"
        aria-expanded={matches.length > 0} aria-autocomplete="list"
        value={editing ? draft : name}
        onFocus={(e) => { setDraft(name); setTyped(false); setIndex(-1); setEditing(true); e.currentTarget.select(); }}
        onBlur={() => setEditing(false)}
        onChange={(e) => { setDraft(e.target.value); setTyped(true); setIndex(-1); }}
        onKeyDown={onKeyDown} />
      {!editing && site?.title && site.title !== host && <span className="min-w-0 shrink truncate text-sm text-muted-foreground">{host}</span>}
      {matches.length > 0 && (
        <div role="listbox" aria-label={t('website')} className={LIST}>
          {matches.map((s, i) => (
            <button key={s.domain} type="button" role="option" aria-selected={i === index} className={OPTION}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setIndex(i)} onClick={() => pick(s.domain)}>
              <span className="min-w-0 truncate">{s.title || s.domain}</span>
              {s.title && s.title !== s.domain && <span className="ml-auto min-w-0 shrink truncate text-muted-foreground">{s.domain}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

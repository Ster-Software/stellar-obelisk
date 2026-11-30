// A list of the Obelisk panel as a Screen: in its fixed header the title, the view's buttons (`actions`) and a row
// with a search field (when the API can search it) and the view's filters (`filterBar`); under it the rows a page at a
// time with "Meer laden". Each view gives how a row looks (children(item, list)); `notice` goes above the rows (the
// error of an action). `actions` may be a function of the list, to reload it after an action.
import { useState } from 'react';
import { useT } from 'stellar';
import { Button, Empty, Input, List } from 'stellar/ui';
import { Problem } from './Problem.jsx';
import { Screen } from './Screen.jsx';
import { useDebounced, usePaged } from './useCall.js';

/** Two lines in a row: what it is, and below it in grey what goes with it. */
export function TwoLines({ title, sub, badge }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate text-foreground">{title}</span>
        {badge}
      </span>
      {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
    </span>
  );
}

/** `grid`: tiles (media) instead of rows. */
function Paged({ list, empty, grid, children }) {
  const t = useT();
  if (list.error && !list.items) return <Problem error={list.error} onRetry={list.reload} />;
  if (!list.items) return null;
  if (!list.items.length) return <Empty>{empty}</Empty>;
  const rows = list.items.map((item) => children(item, list));
  return (
    <>
      {grid ? <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2 px-2">{rows}</div> : <List>{rows}</List>}
      {list.hasMore && <div className="flex justify-center py-2"><Button size="sm" variant="ghost" onClick={list.more}>{t('loadMore')}</Button></div>}
    </>
  );
}

export function ListView({ title, host, kind, round, filters, searchable = true, filterBar, actions, notice, empty, grid, children }) {
  const t = useT();
  const [text, setText] = useState('');
  const q = useDebounced(text.trim());
  const list = usePaged(host, kind, round, { q, filters });
  const toolbar = (searchable || filterBar) && (
    <>
      {searchable && (
        <div className="min-w-[140px] flex-1">
          <Input size="sm" type="search" placeholder={t('search')} aria-label={t('search')} value={text}
            onChange={(e) => setText(e.target.value)} />
        </div>
      )}
      {filterBar}
    </>
  );
  return (
    <Screen title={title} actions={typeof actions === 'function' ? actions(list) : actions} toolbar={toolbar}>
      {notice}
      <div className="-mx-2">
        <Paged list={list} grid={grid} empty={q ? t('noResults') : empty}>{children}</Paged>
      </div>
    </Screen>
  );
}

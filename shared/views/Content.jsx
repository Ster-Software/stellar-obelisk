// What a website consists of: its pages (a click opens the page with its draft), its media (tiles; a click opens the
// file) and its redirects (added in a small dialog, removed per row).
import { useState } from 'react';
import { useDialog, useStellar, useT } from 'stellar';
import { Badge, Button, Icon, IconButton, Input, Label, ListItem, Switch } from 'stellar/ui';
import { mediaUrl } from '../format.js';
import { ListView, TwoLines } from '../ListView.jsx';
import { Problem } from '../Problem.jsx';
import { useAction } from '../useCall.js';

export function Pages({ host, round, onOpen }) {
  const t = useT();
  return (
    <ListView title={t('pages')} host={host} kind="pages" round={round} empty={t('noPages')}>
      {(p) => {
        const badge = p.is_dynamic ? <Badge>{t('dynamic')}</Badge> : !p.is_published && <Badge tone="warn">{t('notPublished')}</Badge>;
        return (
          <ListItem key={p.id} onClick={() => onOpen('pages', p.id)}>
            <TwoLines title={p.title || p.url} sub={p.url} badge={badge} />
          </ListItem>
        );
      }}
    </ListView>
  );
}

const isImage = (m) => (m.content_type || '').startsWith('image/');

export function Media({ host, round, onOpenUrl }) {
  const t = useT();
  return (
    <ListView title={t('media')} host={host} kind="media" round={round} empty={t('noMedia')} grid>
      {(m) => {
        const url = mediaUrl(host, m.public_url);
        return (
          <button key={m.id} type="button" onClick={() => url && onOpenUrl(url)}
            className="flex min-w-0 cursor-pointer flex-col gap-1 rounded-md border-0 bg-transparent p-1 text-left hover:bg-accent">
            <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-md bg-muted">
              {isImage(m) && url
                ? <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                : <Icon name="File" size={24} className="text-muted-foreground" />}
            </span>
            <span className="truncate text-xs text-muted-foreground">{m.filename || m.new_filename}</span>
          </button>
        );
      }}
    </ListView>
  );
}

/** The dialog for a new redirect (a named export of the panel file, as Stellar's dialogs need). */
export function AddRedirect() {
  const t = useT();
  const { close } = useDialog();
  const [values, setValues] = useState({ source: '', destination: '', permanent: true });
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const ready = values.source.trim() && values.destination.trim();
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (ready) close(values); }}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="redirect-source" className="text-xs text-muted-foreground">{t('redirectFrom')}</Label>
        <Input id="redirect-source" size="lg" placeholder="/oude-pagina" value={values.source} onChange={set('source')} autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="redirect-destination" className="text-xs text-muted-foreground">{t('redirectTo')}</Label>
        <Input id="redirect-destination" size="lg" placeholder="/nieuwe-pagina" value={values.destination} onChange={set('destination')} />
      </div>
      <label className="flex items-center justify-between gap-3">
        <span className="flex flex-col">
          <span>{t('permanent')}</span>
          <span className="text-xs text-muted-foreground">{t('permanentHint')}</span>
        </span>
        <Switch checked={values.permanent} onCheckedChange={(on) => setValues((v) => ({ ...v, permanent: on }))} />
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" size="lg" onClick={() => close()}>{t('cancel')}</Button>
        <Button type="submit" size="lg" variant="default" icon="Plus" disabled={!ready}>{t('add')}</Button>
      </div>
    </form>
  );
}

export function Redirects({ host, round }) {
  const t = useT();
  const stellar = useStellar();
  const action = useAction(host);
  const add = async (list) => {
    const values = await stellar.openDialog(AddRedirect, { title: t('addRedirect'), subtitle: t('addRedirectText') });
    if (values) action.run('addRedirect', values, list.reload);
  };
  return (
    <ListView title={t('redirects')} host={host} kind="redirects" round={round} empty={t('noRedirects')}
      notice={action.error && <Problem error={action.error} />}
      actions={(list) => <Button size="sm" icon="Plus" onClick={() => add(list)}>{t('add')}</Button>}>
      {(r, list) => (
        <ListItem key={r.id} trailing={(
          <IconButton size="sm" icon="Trash2" title={t('delete')} tooltip={false}
            onClick={() => action.run('deleteRedirect', { id: r.id }, list.reload)} />
        )}>
          <TwoLines title={r.source} sub={`→ ${r.destination}`} badge={<Badge>{r.permanent ? '301' : '302'}</Badge>} />
        </ListItem>
      )}
    </ListView>
  );
}

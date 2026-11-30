// What comes in and goes out of a website: its submissions (per form, exportable), its sent mail (the failed ones
// apart) and its subscribers (status changeable, exportable).
import { useState } from 'react';
import { useT } from 'stellar';
import { Badge, Button, IconButton, ListItem, Menu, Select } from 'stellar/ui';
import { shortDate, submissionWho } from '../format.js';
import { ListView, TwoLines } from '../ListView.jsx';
import { Problem } from '../Problem.jsx';
import { useAction, useAnswer, useCall } from '../useCall.js';

const ALL = '';
const selectedClass = (on) => (on ? '[&_button]:bg-accent' : '');

/** Exporting a list to Downloads: `button` (Exporteren, a menu of the file types) and the `error` of the last try. */
function useExport(host, kind) {
  const t = useT();
  const call = useCall();
  const [error, setError] = useState(null);
  const run = (format) => call('export', { host, kind, format }).then(() => setError(null), setError);
  const button = (
    <Menu items={[{ label: 'CSV', onClick: () => run('csv') }, { label: 'Excel', onClick: () => run('xlsx') }]}
      trigger={({ toggle }) => <Button size="sm" icon="Download" onClick={toggle}>{t('export')}</Button>} />
  );
  return { button, error };
}

export function Submissions({ host, round, selected, onOpen }) {
  const t = useT();
  const [form, setForm] = useState(ALL);
  const forms = useAnswer('list', { host, kind: 'forms', page: 1 }, [host]);
  const options = [{ value: ALL, label: t('allForms') }, ...(forms.data?.results || []).map((f) => ({ value: String(f.id), label: f.name }))];
  const exporting = useExport(host, 'submissions');
  return (
    <ListView title={t('submissions')} host={host} kind="submissions" round={round} filters={{ form }} empty={t('noSubmissions')}
      filterBar={options.length > 2 && <Select size="sm" label={t('form')} value={form} onChange={setForm} options={options} />}
      actions={exporting.button} notice={exporting.error && <Problem error={exporting.error} />}>
      {(s) => (
        <ListItem key={s.id} className={selectedClass(selected === `submissions:${s.id}`)}
          trailing={shortDate(s.created_at)} onClick={() => onOpen('submissions', s.id)}>
          <TwoLines title={s.form_name} sub={submissionWho(s)} badge={s.is_probable_spam && <Badge tone="warn">{t('spam')}</Badge>} />
        </ListItem>
      )}
    </ListView>
  );
}

export function Emails({ host, round, selected, onOpen }) {
  const t = useT();
  const [status, setStatus] = useState(ALL);
  return (
    <ListView title={t('emails')} host={host} kind="emails" round={round} filters={{ status }} empty={t('noEmails')}
      filterBar={<Select size="sm" label={t('status')} value={status} onChange={setStatus}
        options={[{ value: ALL, label: t('allMail') }, { value: 'failed', label: t('failedMail') }]} />}>
      {(m) => (
        <ListItem key={m.id} className={selectedClass(selected === `emails:${m.id}`)}
          trailing={shortDate(m.sent_at)} onClick={() => onOpen('emails', m.id)}>
          <TwoLines title={m.subject || t('noSubject')} sub={m.to}
            badge={m.status === 'failed' && <Badge tone="danger">{t('failed')}</Badge>} />
        </ListItem>
      )}
    </ListView>
  );
}

const STATUS_TONE = { subscribed: 'ok', pending: 'warn', unsubscribed: 'default' };

export function Subscribers({ host, round }) {
  const t = useT();
  const action = useAction(host);
  const statuses = ['subscribed', 'pending', 'unsubscribed'];
  const exporting = useExport(host, 'subscribers');
  const error = action.error || exporting.error;
  return (
    <ListView title={t('subscribers')} host={host} kind="subscribers" round={round} empty={t('noSubscribers')}
      actions={exporting.button} notice={error && <Problem error={error} />}>
      {(s, list) => (
        <ListItem key={s.id} trailing={(
          <Menu items={statuses.map((status) => ({
            label: t(`subscriber.${status}`), icon: status === s.status ? 'Check' : undefined,
            onClick: () => status !== s.status && action.run('subscriberStatus', { id: s.id, status }, list.reload),
          }))} trigger={({ toggle }) => (
            <IconButton size="sm" icon="EllipsisVertical" title={t('changeStatus')} tooltip={false} onClick={toggle} />
          )} />
        )}>
          <TwoLines title={s.email} sub={[s.name, shortDate(s.created_at)].filter(Boolean).join(' · ')}
            badge={<Badge tone={STATUS_TONE[s.status]}>{t(`subscriber.${s.status}`)}</Badge>} />
        </ListItem>
      )}
    </ListView>
  );
}

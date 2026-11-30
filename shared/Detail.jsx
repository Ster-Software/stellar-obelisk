// One submission, sent mail or page in the Obelisk panel, each a Screen (back to the list is the bar's back button). A submission
// can go to a new chat; a page shows its draft, to publish or throw away, and opens live or in Obelisk's editor.
import { useState } from 'react';
import { useT } from 'stellar';
import { Badge, Button, IconButton, Menu } from 'stellar/ui';
import { isHtml, longDate, pageUrl, submissionRows } from './format.js';
import { Problem } from './Problem.jsx';
import { Screen } from './Screen.jsx';
import { useAction, useAnswer, useCall } from './useCall.js';

/** Label and value under each other, as in a dialog. */
function Rows({ rows }) {
  return (
    <dl className="m-0 flex flex-col gap-3">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Submission({ host, data }) {
  const t = useT();
  const call = useCall();
  const [error, setError] = useState(null);
  const rows = submissionRows(data);
  if (data.subscriber_email && !rows.some((r) => r.value === data.subscriber_email)) rows.unshift({ label: 'E-mail', value: data.subscriber_email });
  if (data.session_code) rows.push({ label: t('session'), value: data.session_code });
  const chat = () => call('chatAbout', { host, submission: { form_name: data.form_name, created_at: data.created_at }, rows })
    .then(() => setError(null), setError);
  return (
    <Screen title={data.form_name} subtitle={longDate(data.created_at)}
      badges={data.is_probable_spam && <Badge tone="warn">{t('spam')}</Badge>}
      actions={<Button size="sm" icon="Bot" onClick={chat}>{t('chatAbout')}</Button>}>
      {error && <p className="m-0 text-destructive">{error.message}</p>}
      <Rows rows={rows} />
    </Screen>
  );
}

function Email({ data }) {
  const t = useT();
  const rows = [
    [t('from'), data.from_email], [t('to'), data.to], [t('cc'), data.cc], [t('replyTo'), data.reply_to],
    [t('attachments'), (data.attachments || []).map((a) => a.filename).filter(Boolean).join(', ')],
  ].filter(([, value]) => value).map(([label, value]) => ({ label, value }));
  return (
    <Screen title={data.subject || t('noSubject')} subtitle={longDate(data.sent_at)}
      badges={data.status === 'failed' && <Badge tone="danger">{t('failed')}</Badge>}>
      <Rows rows={rows} />
      {data.error && <p className="m-0 text-destructive [overflow-wrap:anywhere]">{data.error}</p>}
      {isHtml(data.body)
        ? <iframe title={data.subject || 'mail'} sandbox="" srcDoc={data.body} className="h-[600px] w-full rounded-md border border-border bg-white" />
        : <pre className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{data.body}</pre>}
    </Screen>
  );
}

/** A page: whether it is live and has a draft; publish or throw away the draft, open it live or in the editor. */
function Page({ host, data, onChanged, onOpenUrl }) {
  const t = useT();
  const action = useAction(host);
  const dynamic = data.url.includes('{');
  const badges = (
    <>
      {!data.is_published && <Badge tone="warn">{t('notPublished')}</Badge>}
      {data.has_draft && <Badge>{t('draft')}</Badge>}
    </>
  );
  const more = [
    { label: t('openEditor'), icon: 'Code', onClick: () => onOpenUrl(`https://${host}/admin/pages/${data.id}`) },
    ...(data.has_draft ? [{ separator: true }, { label: t('discardDraft'), icon: 'Trash2', onClick: () => action.run('discardDraft', { id: data.id }, onChanged) }] : []),
  ];
  const draftDate = data.draft_updated_at
    ? t('draftSaved', { when: longDate(data.draft_updated_at), who: data.draft_updated_by || '' })
    : '';
  return (
    <Screen title={data.title || data.url} subtitle={data.url} badges={badges} actions={(
        <>
          {!dynamic && data.is_published && <Button size="sm" icon="ExternalLink" onClick={() => onOpenUrl(pageUrl(host, data.url))}>{t('viewLive')}</Button>}
          {data.has_draft && (
            <Button size="sm" variant="default" icon="Upload" disabled={action.busy === 'publishPage'}
              onClick={() => action.run('publishPage', { id: data.id }, onChanged)}>{t('publish')}</Button>
          )}
          <Menu items={more} trigger={({ toggle }) => <IconButton size="sm" icon="EllipsisVertical" title={t('menu')} tooltip={false} onClick={toggle} />} />
        </>
      )}>
      {action.error && <p className="m-0 text-destructive [overflow-wrap:anywhere]">{action.error.message}</p>}
      {draftDate && <p className="m-0 text-muted-foreground">{draftDate}</p>}
      <Rows rows={[
        { label: t('language'), value: data.language },
        { label: t('seoTitle'), value: data.seo_title },
        { label: t('seoDescription'), value: data.seo_description },
      ].filter((r) => r.value)} />
    </Screen>
  );
}

/** The item `kind` (submissions, emails or pages) with `id` of the website `host`; `title` (the kind's name) heads
    the screen while it loads or failed. */
export function Detail({ host, kind, id, title, onBack, onOpenUrl }) {
  const item = useAnswer('item', { host, kind, id }, [host, kind, id]);
  if (item.error && !item.data) return <Screen title={title}><Problem error={item.error} onRetry={item.reload} onBack={onBack} /></Screen>;
  if (!item.data) return <Screen title={title} />;
  return (
    <>
      {kind === 'emails' && <Email data={item.data} />}
      {kind === 'submissions' && <Submission host={host} data={item.data} />}
      {kind === 'pages' && <Page host={host} data={item.data} onChanged={item.reload} onOpenUrl={onOpenUrl} />}
    </>
  );
}

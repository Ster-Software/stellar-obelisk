// Keeping a website in shape: its SEO and quality reports (started from here, read in Obelisk's own admin) and its
// tasks (the cron jobs, with their last result, to run now).
import { useT } from 'stellar';
import { Badge, Button, IconButton, ListItem, Menu } from 'stellar/ui';
import { shortDate } from '../format.js';
import { ListView, TwoLines } from '../ListView.jsx';
import { Problem } from '../Problem.jsx';
import { useAction } from '../useCall.js';

const REPORT_TONE = { done: 'ok', running: 'default', failed: 'danger', stopped: 'warn', interrupted: 'warn' };
const REPORT_STATUSES = Object.keys(REPORT_TONE);

/** The admin page of a report on the website itself (where Obelisk shows it in full). */
export const reportUrl = (host, kind, id) => `https://${host}/admin/${kind}/${id}`;

/** kind: 'seo' or 'quality'. */
export function Reports({ host, kind, round, onOpenUrl }) {
  const t = useT();
  const action = useAction(host);
  const start = (list, level) => action.run(kind === 'seo' ? 'startSeo' : 'startQuality', { level }, list.reload);
  return (
    <ListView title={t(kind)} host={host} kind={kind} round={round} searchable={false} empty={t('noReports')}
      notice={action.error && <Problem error={action.error} />}
      actions={(list) => (
        <Menu items={[
          { label: t('reportShort'), onClick: () => start(list, 'short') },
          { label: t('reportExtended'), onClick: () => start(list, 'extended') },
        ]} trigger={({ toggle }) => (
          <Button size="sm" icon="Play" disabled={Boolean(action.busy)} onClick={toggle}>{t('startReport')}</Button>
        )} />
      )}>
      {(r) => {
        const score = r.average_score === null || r.average_score === undefined ? null : Math.round(r.average_score);
        const parts = [
          r.name || t(r.level === 'extended' ? 'reportExtended' : 'reportShort'),
          r.status === 'running' && r.total ? `${r.done_count}/${r.total}` : null,
          r.issue_count ? t('issues', { count: r.issue_count }) : null,
        ].filter(Boolean);
        return (
          <ListItem key={r.id} trailing={score !== null ? score : undefined} onClick={() => onOpenUrl(reportUrl(host, kind, r.id))}>
            <TwoLines title={shortDate(r.created_at)} sub={parts.join(' · ')}
              badge={REPORT_STATUSES.includes(r.status) && <Badge tone={REPORT_TONE[r.status]}>{t(`report.${r.status}`)}</Badge>} />
          </ListItem>
        );
      }}
    </ListView>
  );
}

const TASK_TONE = { success: 'ok', error: 'danger', timeout: 'warn', running: 'default' };

export function Tasks({ host, round }) {
  const t = useT();
  const action = useAction(host);
  return (
    <ListView title={t('tasks')} host={host} kind="tasks" round={round} empty={t('noTasks')}
      notice={action.error && <Problem error={action.error} />}>
      {(task, list) => (
        <ListItem key={task.id} trailing={(
          <IconButton size="sm" icon="Play" title={t('runNow')} disabled={action.busy === 'runTask'}
            onClick={() => action.run('runTask', { id: task.id }, list.reload)} />
        )}>
          <TwoLines title={task.name}
            sub={[task.cron_expression, task.last_run_at && t('lastRun', { when: shortDate(task.last_run_at) })].filter(Boolean).join(' · ')}
            badge={!task.is_enabled
              ? <Badge>{t('disabled')}</Badge>
              : task.last_status && <Badge tone={TASK_TONE[task.last_status] || 'default'}>{t(`run.${task.last_status}`)}</Badge>} />
        </ListItem>
      )}
    </ListView>
  );
}

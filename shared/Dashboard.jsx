// The dashboard of one website: a row of tiles with its headline numbers, its visitors per day over the last 30 days,
// and its latest submissions. Everything comes from one answer of Obelisk's /dashboard/.
import { useState } from 'react';
import { useT } from 'stellar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, List, ListItem } from 'stellar/ui';
import { barHeights, dayLabel, deltaText, shortDate, total } from './format.js';

/** One number with its label, and in grey what it is compared with. */
function Tile({ label, value, note }) {
  return (
    <Card size="sm" className="min-w-0">
      <CardHeader>
        <CardDescription className="truncate">{label}</CardDescription>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-0.5">
        <span className="text-2xl font-semibold tabular-nums">{value.toLocaleString()}</span>
        {note && <span className="truncate text-xs text-muted-foreground">{note}</span>}
      </CardContent>
    </Card>
  );
}

/** Visitors per day as bars; the day under the pointer is named in the heading, with its views. */
function VisitorsChart({ series }) {
  const t = useT();
  const [hover, setHover] = useState(null);
  const heights = barHeights(series, 'visitors');
  const day = hover === null ? null : series[hover];
  const max = Math.max(0, ...series.map((d) => d.visitors || 0));
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{t('visitorsPerDay')}</CardTitle>
        <CardDescription className="truncate tabular-nums">
          {day ? t('dayDetail', { day: dayLabel(day.date), visitors: day.visitors, views: day.views }) : t('last30')}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground tabular-nums">{max.toLocaleString()}</span>
        <div className="flex h-28 items-end gap-0.5 border-b border-border" role="img"
          aria-label={t('visitorsPerDay')} onMouseLeave={() => setHover(null)}>
          {heights.map((height, i) => (
            <div key={series[i].date} className="flex h-full min-w-0 flex-1 items-end" onMouseEnter={() => setHover(i)}>
              <div className={`w-full rounded-t-sm bg-primary transition-opacity ${hover !== null && hover !== i ? 'opacity-40' : ''}`}
                style={{ height: `${height}%` }} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{dayLabel(series[0]?.date)}</span>
          <span>{dayLabel(series[series.length - 1]?.date)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function Recent({ submissions, onOpen }) {
  const t = useT();
  return (
    <Card size="sm">
      <CardHeader><CardTitle>{t('latestSubmissions')}</CardTitle></CardHeader>
      <CardContent>
        {submissions.length
          ? (
            <List>
              {submissions.map((s) => (
                <ListItem key={s.id} trailing={shortDate(s.created_at)} onClick={() => onOpen('submissions', s.id)}>
                  <span className="text-foreground">{s.form_name}</span>
                  {s.subscriber_email && <span className="text-muted-foreground"> · {s.subscriber_email}</span>}
                </ListItem>
              ))}
            </List>
          )
          : <p className="m-0 text-muted-foreground">{t('noSubmissions')}</p>}
      </CardContent>
    </Card>
  );
}

export function Dashboard({ data, onOpen }) {
  const t = useT();
  const { counts = {}, activity = {}, series = [], recent_submissions: recent = [], unique_visitors_today: today } = data;
  const stats = series.length > 0;
  const submissions = activity.submissions || {};
  const subscribers = activity.subscribers || {};
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
        {stats && <Tile label={t('visitorsToday')} value={today ?? 0} note={t('viewsMonth', { count: total(series, 'views').toLocaleString() })} />}
        <Tile label={t('submissionsWeek')} value={submissions.current ?? 0} note={t('vsLastWeek', { delta: deltaText(submissions) })} />
        <Tile label={t('subscribersWeek')} value={subscribers.current ?? 0} note={t('vsLastWeek', { delta: deltaText(subscribers) })} />
        <Tile label={t('pages')} value={counts.pages ?? 0} note={t('totals', { forms: counts.forms ?? 0, subscribers: counts.subscribers ?? 0 })} />
      </div>
      {stats && <VisitorsChart series={series} />}
      <Recent submissions={recent} onOpen={onOpen} />
    </div>
  );
}

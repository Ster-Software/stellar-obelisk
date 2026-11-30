// The Obelisk panel: logging in, then a website from your account: a bar on top as the browser's (back, forward,
// refresh, the website), the navigation on the left in groups (the website, its content, its upkeep) and what it
// shows on the right; a submission, mail or page opens in its place. The chosen website is
// kept in the extension's storage (main.mjs checks it for new submissions).
import { useEffect, useRef, useState } from 'react';
import { useExtension, useExtensionStorage, usePanelState, useT } from 'stellar';
import { Empty } from 'stellar/ui';
import { pageUrl } from '../../shared/format.js';
import { Problem } from '../../shared/Problem.jsx';
import { useAnswer, useCall } from '../../shared/useCall.js';
import { Dashboard } from '../../shared/Dashboard.jsx';
import { back, current, forward, push, start } from '../../shared/history.js';
import { Detail } from '../../shared/Detail.jsx';
import { Login } from '../../shared/Login.jsx';
import { Nav, NavHeading, NavItem } from '../../shared/Nav.jsx';
import { Screen } from '../../shared/Screen.jsx';
import { TopBar } from '../../shared/TopBar.jsx';
import { Emails, Submissions, Subscribers } from '../../shared/views/Activity.jsx';
import { Media, Pages, Redirects } from '../../shared/views/Content.jsx';
import { Reports, Tasks } from '../../shared/views/Upkeep.jsx';

// Stellar asks a dialog for its component by name from the panel file.
export { AddRedirect } from '../../shared/views/Content.jsx';

// The navigation: groups of views; `count` is the dashboard's count for it.
const GROUPS = [
  {
    label: 'groupSite',
    views: [
      { id: 'dashboard', icon: 'LayoutGrid', label: 'dashboard' },
      { id: 'submissions', icon: 'Clipboard', label: 'submissions', count: 'submissions' },
      { id: 'emails', icon: 'Mail', label: 'emails' },
      { id: 'subscribers', icon: 'User', label: 'subscribers', count: 'subscribers' },
    ],
  },
  {
    label: 'groupContent',
    views: [
      { id: 'pages', icon: 'FileText', label: 'pages', count: 'pages' },
      { id: 'media', icon: 'Image', label: 'media', count: 'media' },
      { id: 'redirects', icon: 'Link', label: 'redirects' },
    ],
  },
  {
    label: 'groupUpkeep',
    views: [
      { id: 'seo', icon: 'Search', label: 'seo' },
      { id: 'quality', icon: 'Gauge', label: 'quality' },
      { id: 'tasks', icon: 'Clock', label: 'tasks' },
    ],
  },
];
const VIEWS = GROUPS.flatMap((g) => g.views);
const NARROW = 520;

/** Whether the panel is narrower than NARROW, following its size. */
function useNarrow(ref) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < NARROW));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return narrow;
}

/** Back and forward through the views and items you looked at, as in a browser. */
function useHistory() {
  const [view, setView] = usePanelState('view', 'dashboard');
  const [history, setHistory] = useState(() => start({ view, shown: null }));
  const place = current(history);
  const move = (next) => {
    setHistory(next);
    setView(current(next).view);
  };
  return {
    place,
    go: (to) => move(push(history, { view: place.view, shown: null, ...to })),
    canBack: history.index > 0,
    canForward: history.index < history.places.length - 1,
    back: () => move(back(history)),
    forward: () => move(forward(history)),
  };
}

function Site({ host, sites, setSite, onLogout }) {
  const t = useT();
  const call = useCall();
  const root = useRef(null);
  const narrow = useNarrow(root);
  const history = useHistory();
  const [round, setRound] = useState(0);
  const dashboard = useAnswer('dashboard', { host }, [host, round]);

  // Seeing the site's newest submission (the dashboard has it) takes the dot off the icon.
  const newest = dashboard.data?.recent_submissions?.[0]?.id;
  useEffect(() => { if (newest) call('markSeen', { host, id: newest }); }, [call, host, newest]);

  const openUrl = (url) => call('openUrl', { url });
  const { shown } = history.place;
  const view = VIEWS.find((v) => v.id === history.place.view) || VIEWS[0];
  const open = (kind, id) => history.go({ shown: { kind, id } });
  const counts = dashboard.data?.counts || {};
  const pickSite = (domain) => {
    history.go({ view: 'dashboard', shown: null });
    setSite(domain);
  };

  return (
    <div ref={root} data-panel-edge="" className="flex h-full min-h-0 flex-col">
      <TopBar history={history} onRefresh={() => setRound((r) => r + 1)} host={host} sites={sites}
        onPickSite={pickSite}
        onOpenSite={() => openUrl(pageUrl(host, '/'))} onLogout={onLogout} />
      <div className="flex min-h-0 flex-1">
        <Nav narrow={narrow}>
          {GROUPS.map((group, i) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              {(i > 0 || !narrow) && <NavHeading narrow={narrow} label={t(group.label)} />}
              {group.views.map((v) => (
                <NavItem key={v.id} narrow={narrow} icon={v.icon} label={t(v.label)} count={v.count ? counts[v.count] : undefined}
                  selected={v.id === view.id} onClick={() => history.go({ view: v.id, shown: null })} />
              ))}
            </div>
          ))}
        </Nav>
        {/* Each view and item is a Screen (a fixed header over content that scrolls); a new one starts at the top. */}
        <main key={JSON.stringify(history.place)} className="flex min-w-0 flex-1">
          {shown
            ? <Detail host={host} kind={shown.kind} id={shown.id} title={t(shown.kind)} onBack={history.back} onOpenUrl={openUrl} />
            : <View id={view.id} host={host} round={round} dashboard={dashboard} onOpen={open} onOpenUrl={openUrl} />}
        </main>
      </div>
    </div>
  );
}

/** What the chosen item of the navigation shows. */
function View({ id, host, round, dashboard, onOpen, onOpenUrl }) {
  const t = useT();
  const props = { host, round };
  switch (id) {
    case 'submissions': return <Submissions {...props} onOpen={onOpen} />;
    case 'emails': return <Emails {...props} onOpen={onOpen} />;
    case 'subscribers': return <Subscribers {...props} />;
    case 'pages': return <Pages {...props} onOpen={onOpen} />;
    case 'media': return <Media {...props} onOpenUrl={onOpenUrl} />;
    case 'redirects': return <Redirects {...props} />;
    case 'seo': return <Reports {...props} kind="seo" onOpenUrl={onOpenUrl} />;
    case 'quality': return <Reports {...props} kind="quality" onOpenUrl={onOpenUrl} />;
    case 'tasks': return <Tasks {...props} />;
    default:
      return (
        <Screen title={t('dashboard')}>
          {dashboard.error && !dashboard.data && <Problem error={dashboard.error} onRetry={dashboard.reload} />}
          {dashboard.data && <Dashboard data={dashboard.data} onOpen={onOpen} />}
        </Screen>
      );
  }
}

function Websites({ onLogout }) {
  const t = useT();
  const websites = useAnswer('websites', {}, []);
  const [site, setSite] = useExtensionStorage('site', null);
  const sites = websites.data || [];
  const host = sites.some((s) => s.domain === site) ? site : sites[0]?.domain;

  useEffect(() => { if (host && host !== site) setSite(host); }, [host, site, setSite]);

  if (websites.error && !websites.data) return <Problem error={websites.error} onRetry={websites.reload} />;
  if (!websites.data) return null;
  if (!sites.length) return <Empty>{t('noWebsites')}</Empty>;
  return <Site key={host} host={host} sites={sites} setSite={setSite} onLogout={onLogout} />;
}

export default function ObeliskPanel() {
  const call = useCall();
  const extension = useExtension();
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    call('session').then(setSession, () => setSession(null));
    return extension.on('session', setSession);
  }, [call, extension]);

  if (session === undefined) return null;
  if (!session) return <Login onDone={setSession} />;
  const logout = async () => {
    await call('logout');
    setSession(null);
  };
  return <Websites onLogout={logout} />;
}

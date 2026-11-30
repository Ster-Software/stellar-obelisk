// The bar over the Obelisk panel, like the browser card's: back, forward and refresh, the website where the browser
// has its address (typed in to switch, SiteField), and on the right the website in the browser and the ⋮ menu.
import { useT } from 'stellar';
import { IconButton, Menu } from 'stellar/ui';
import { SiteField } from './SiteField.jsx';

// The browser card's button group (BrowserCard's GROUP), which panels can't import.
const GROUP = 'box-border flex h-[30px] shrink-0 items-stretch overflow-hidden rounded-md border border-border bg-input/30 *:flex '
  + '*:shrink-0 [&>*+*]:border-l [&>*+*]:border-border [&_[data-slot=button]]:h-full [&_[data-slot=button]]:w-7 '
  + '[&_[data-slot=button]]:rounded-none';

export function TopBar({ history, onRefresh, host, sites, onPickSite, onOpenSite, onLogout }) {
  const t = useT();
  return (
    <div className="flex h-11 min-w-0 shrink-0 items-center gap-1.5 border-b border-border px-2">
      {/* As in the browser, these buttons speak for themselves: no tooltips, only their names for screen readers. */}
      <div className={GROUP} role="group">
        <IconButton size="sm" icon="ArrowLeft" title={t('back')} tooltip={false} disabled={!history.canBack} onClick={history.back} />
        <IconButton size="sm" icon="ArrowRight" title={t('forward')} tooltip={false} disabled={!history.canForward} onClick={history.forward} />
        <IconButton size="sm" icon="RotateCw" title={t('refresh')} tooltip={false} onClick={onRefresh} />
      </div>
      <SiteField host={host} sites={sites} onPick={onPickSite} />
      <div className={GROUP} role="group">
        <IconButton size="sm" icon="ExternalLink" title={t('openSite')} tooltip={false} onClick={onOpenSite} />
        <Menu items={[{ label: t('logout'), icon: 'SignOut', onClick: onLogout }]}
          trigger={({ toggle }) => <IconButton size="sm" icon="EllipsisVertical" title={t('menu')} tooltip={false} onClick={toggle} />} />
      </div>
    </div>
  );
}

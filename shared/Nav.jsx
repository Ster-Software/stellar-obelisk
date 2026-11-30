// The navigation on the left of the Obelisk panel, as in Stellar's Settings: rows of 32px with an icon and a label on
// the sidebar's colours. When `narrow` only the icons show, and the label becomes the tooltip.
import { Icon } from 'stellar/ui';

// The look of Settings' tabs (SettingsShell's ITEM), which panels can't import.
const ITEM = 'flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent text-left text-sm '
  + 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none '
  + 'focus-visible:ring-2 focus-visible:ring-sidebar-ring';
const SELECTED = 'bg-sidebar-accent font-medium text-sidebar-accent-foreground';

export function NavItem({ icon, label, selected, count, dot, narrow, onClick }) {
  return (
    <button type="button" aria-current={selected ? 'page' : undefined} aria-label={narrow ? label : undefined}
      title={narrow ? label : undefined} onClick={onClick}
      className={`${ITEM} ${narrow ? 'justify-center px-0' : 'px-2.5'} ${selected ? SELECTED : ''}`}>
      <span className="relative inline-flex shrink-0">
        <Icon name={icon} size={14} className={selected ? 'text-sidebar-accent-foreground' : 'text-muted-foreground'} />
        {dot && <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary" />}
      </span>
      {!narrow && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {!narrow && count != null && <span className="text-xs text-muted-foreground tabular-nums">{count.toLocaleString()}</span>}
    </button>
  );
}

/** The column itself, with its items. */
export function Nav({ narrow, children }) {
  return (
    <nav className={`flex shrink-0 flex-col gap-0.5 overflow-auto border-r border-sidebar-border bg-sidebar p-2 ${narrow ? 'w-12' : 'w-[200px]'}`}>
      {children}
    </nav>
  );
}

/** A group's name above its items; in a narrow column a line instead. */
export function NavHeading({ label, narrow }) {
  if (narrow) return <div role="presentation" className="mx-2 my-1.5 h-px bg-sidebar-border" />;
  return <div role="presentation" className="px-2.5 pt-3 pb-1 text-xs font-medium text-muted-foreground">{label}</div>;
}

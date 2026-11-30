// The one content screen of the Obelisk panel: a header that stays put (the title with badges, a line under it,
// buttons on the right, and a toolbar such as search and filters) over the content, which scrolls in Stellar's
// ScrollArea. Every view (the dashboard, the lists, an item) is one of these.
import { ScrollArea } from 'stellar/ui';

export function Screen({ title, subtitle, badges, actions, toolbar, children }) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-3">
        <div className="flex min-h-7 items-center gap-2">
          <h2 className="m-0 min-w-0 truncate text-base font-semibold">{title}</h2>
          {badges}
          {actions && <div className="ml-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
        </div>
        {subtitle && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
        {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      </header>
      <ScrollArea className="min-h-0 flex-1" bodyClassName="flex flex-col gap-3 p-4">
        {children}
      </ScrollArea>
    </div>
  );
}

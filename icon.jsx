// The Obelisk extension's icon in the activity bar: a globe, with a dot while the chosen website has new submissions
// (the count comes from main.mjs).
import { Icon } from 'stellar/ui';

export default function ObeliskIcon({ state, active, hover }) {
  return (
    <span className={`relative inline-flex ${active || hover ? 'text-foreground' : 'text-muted-foreground'}`}>
      <Icon name="Globe" size={20} />
      {state?.fresh > 0 && <span className="absolute -top-px -right-0.5 size-[7px] rounded-full bg-primary" />}
    </span>
  );
}

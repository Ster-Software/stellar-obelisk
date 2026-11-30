// What a view shows when Obelisk gave an error: the message, a button to try again, and back when there is one.
import { useT } from 'stellar';
import { Button } from 'stellar/ui';

export function Problem({ error, onRetry, onBack }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      <h3 className="m-0 text-sm font-semibold">{t('problem')}</h3>
      <p className="m-0 text-muted-foreground [overflow-wrap:anywhere]">{error.message}</p>
      <div className="flex gap-2">
        {onBack && <Button icon="ArrowLeft" onClick={onBack}>{t('back')}</Button>}
        {onRetry && <Button icon="RotateCw" onClick={onRetry}>{t('retry')}</Button>}
      </div>
    </div>
  );
}

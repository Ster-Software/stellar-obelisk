// Logging in to Obelisk in its panel: username and password, then the code when the account has two-step
// verification. Calls onDone with the session once main.mjs has the token.
import { useState } from 'react';
import { useT } from 'stellar';
import { Button, Input } from 'stellar/ui';
import { useCall } from './useCall.js';

function Field({ label, ...props }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input {...props} />
    </label>
  );
}

export function Login({ onDone }) {
  const t = useT();
  const call = useCall();
  const [step, setStep] = useState('password');
  const [values, setValues] = useState({ username: '', password: '', code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = step === 'password'
        ? await call('login', { username: values.username, password: values.password })
        : await call('loginMfa', { code: values.code });
      if (result?.mfa) setStep('mfa');
      else onDone({ user: result.user });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    call('cancelMfa');
    setStep('password');
    setValues((v) => ({ ...v, password: '', code: '' }));
    setError('');
  };

  const mfa = step === 'mfa';
  return (
    <form onSubmit={submit} className="flex w-full max-w-[360px] flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-sm font-semibold">{mfa ? t('mfaTitle') : t('loginTitle')}</h3>
        <p className="m-0 text-muted-foreground">{mfa ? t('mfaText') : t('loginText')}</p>
      </div>
      {mfa ? (
        <Field key="code" label={t('code')} value={values.code} onChange={set('code')} autoFocus
          inputMode="numeric" autoComplete="one-time-code" />
      ) : (
        <>
          <Field key="username" label={t('username')} value={values.username} onChange={set('username')} autoFocus autoComplete="username" />
          <Field key="password" label={t('password')} type="password" value={values.password} onChange={set('password')} autoComplete="current-password" />
        </>
      )}
      {error && <p className="m-0 text-destructive [overflow-wrap:anywhere]">{error}</p>}
      <div className="flex gap-2">
        {mfa && <Button type="button" onClick={back}>{t('cancel')}</Button>}
        <Button type="submit" variant="default" icon="SignIn" disabled={busy}>{mfa ? t('confirm') : t('login')}</Button>
      </div>
    </form>
  );
}

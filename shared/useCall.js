// Calling the extension's main code from a view: resolves with the answer's data, or throws an Error with the `kind`
// main.mjs gave ('auth', 'network', 'failed').
import { useCallback, useEffect, useState } from 'react';
import { useExtension } from 'stellar';

export function useCall() {
  const extension = useExtension();
  return useCallback(async (method, args) => {
    const result = await extension.call(method, args);
    if (result?.error) throw Object.assign(new Error(result.error.message), { kind: result.error.kind });
    return result && typeof result === 'object' && 'data' in result ? result.data : result;
  }, [extension]);
}

/** One answer of the API that follows `deps`: { data, error, reload }; data undefined until it is there. */
export function useAnswer(method, args, deps) {
  const call = useCall();
  const [state, setState] = useState({ data: undefined, error: null });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let current = true;
    call(method, args).then(
      (data) => { if (current) setState({ data, error: null }); },
      (error) => { if (current) setState((s) => ({ data: s.data, error })); },
    );
    return () => { current = false; };
  }, [...deps, round]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: () => setRound((r) => r + 1) };
}

/** A paged list of the API ({ count, next?, results }): the rows so far, the total, and more(). `q` and `filters`
    narrow it down; a change starts again at page 1. */
export function usePaged(host, kind, reloadKey, { q = '', filters = {} } = {}) {
  const call = useCall();
  const [state, setState] = useState({ items: undefined, count: 0, page: 1, hasMore: false, error: null });
  const key = JSON.stringify([q, filters]);
  const load = useCallback(async (page, current = () => true) => {
    try {
      const data = await call('list', { host, kind, page, q, filters });
      if (!current()) return;
      setState((s) => {
        const items = page === 1 ? data.results : [...(s.items || []), ...data.results];
        return { items, count: data.count, page, hasMore: Boolean(data.next) || items.length < data.count, error: null };
      });
    } catch (error) {
      if (current()) setState((s) => ({ ...s, error }));
    }
  }, [call, host, kind, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true;
    setState({ items: undefined, count: 0, page: 1, hasMore: false, error: null });
    load(1, () => live);
    return () => { live = false; };
  }, [load, reloadKey]);
  return { ...state, more: () => load(state.page + 1), reload: () => load(1) };
}

/** A value that follows `value` only after it stopped changing for `ms` (typing in a search field). */
export function useDebounced(value, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Runs an action of main.mjs (publish, run, …) for `host`; `busy` while it runs, `error` when it failed. */
export function useAction(host) {
  const call = useCall();
  const [state, setState] = useState({ busy: null, error: null });
  const run = async (name, args, after) => {
    setState({ busy: name, error: null });
    try {
      const result = await call('action', { host, name, args });
      setState({ busy: null, error: null });
      after?.(result);
      return result;
    } catch (error) {
      setState({ busy: null, error });
      return undefined;
    }
  };
  return { ...state, run, clearError: () => setState((s) => ({ ...s, error: null })) };
}

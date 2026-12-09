import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `load()` when the component mounts and again whenever a value in `deps` changes.
 * Returns { data, error, loading, reload }.
 *
 * While reloading it keeps showing the previous data, so a list doesn't flash empty
 * after every edit. Responses that arrive after the deps changed are ignored, so a slow
 * old request can never overwrite a newer one.
 */
export function useFetch(load, deps) {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ key: null, data: undefined, error: null });
  const key = JSON.stringify([...deps, reloadCount]);

  useEffect(() => {
    let ignore = false;
    load().then(
      (data) => {
        if (!ignore) setResult({ key, data, error: null });
      },
      (error) => {
        if (!ignore) setResult({ key, data: undefined, error });
      },
    );
    return () => {
      ignore = true;
    };
    // `load` is a new function on every render; `key` already captures what it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const loading = result.key !== key;

  return { data: result.data, error: loading ? null : result.error, loading, reload };
}

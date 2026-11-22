import { useCallback, useEffect, useState } from "react";
import { describeError } from "../utils/errors";

/**
 * Loads data with an async function.
 * `reload()` shows the loading state; `refresh()` updates silently (used for live updates).
 */
export function useAsync(load, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  const fetchData = useCallback(
    async (silent) => {
      if (!silent) setLoading(true);
      try {
        setData(await run());
        setError(null);
      } catch (err) {
        setError(describeError(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [run],
  );

  const reload = useCallback(() => fetchData(false), [fetchData]);
  const refresh = useCallback(() => fetchData(true), [fetchData]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload, refresh };
}

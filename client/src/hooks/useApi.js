import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useApi(path, { immediate = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (overridePath) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api(overridePath || path);
        setData(res);
        return res;
      } catch (err) {
        setError(err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, ...deps]
  );

  useEffect(() => {
    if (immediate) execute();
  }, [immediate, execute]);

  return { data, setData, loading, error, reload: execute };
}

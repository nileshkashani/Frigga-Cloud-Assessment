import { useCallback, useEffect, useState } from 'react';
import api, { messageFor } from '../services/api';

export function useLoad(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .get(url)
      .then(({ data: response }) => setData(response))
      .catch((failure) => setError(messageFor(failure)))
      .finally(() => setLoading(false));
  }, [url]);
  useEffect(() => {
    queueMicrotask(reload);
  }, [reload]);
  return { data, loading, error, reload, setData };
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from './shared';

export function useSite() {
  const [S, setS] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api('/api/public').then(setS).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  return { S, error, load };
}

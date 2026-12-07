'use client';
import { useSite } from '@/lib/useSite';
import Admin from './Admin';
import { Loading } from './ui';

export default function AdminApp() {
  const { S, error, load } = useSite();
  if (!S) return <Loading error={error} />;
  return <Admin S={S} reload={load} />;
}

'use client';
import { useSite } from '@/lib/useSite';
import Customer from './Customer';
import { Loading } from './ui';

export default function Store() {
  const { S, error } = useSite();
  if (!S) return <Loading error={error} />;
  return <Customer S={S} />;
}

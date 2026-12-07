'use client';
import { useState, useEffect } from 'react';
import { FB } from '@/lib/shared';

export const Img = ({ src, className = '' }) => (
  <img src={src || FB} className={className} loading="lazy" alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FB; }} />
);

export const Logo = ({ text = '' }) => {
  const w = text.split(' ');
  return (
    <span className="hd text-3xl whitespace-nowrap">
      <span className="text-fr">{w[0]}</span> <span className="bg-fy text-fk px-1.5 rounded">{w.slice(1).join(' ')}</span>
    </span>
  );
};

export function Modal({ children, side, onClose }) {
  return (
    <div className={`fixed inset-0 bg-black/60 z-50 flex ${side ? 'justify-end' : 'items-center justify-center p-4'}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`bg-white ${side ? 'w-full max-w-md h-full' : 'rounded-2xl w-full max-w-lg max-h-[92vh]'} overflow-y-auto fade`}>{children}</div>
    </div>
  );
}

export const toast = (m) => window.dispatchEvent(new CustomEvent('ff-toast', { detail: m }));

export function Toasts() {
  const [t, setT] = useState([]);
  useEffect(() => {
    const h = (e) => {
      const id = Math.random();
      setT((x) => [...x, { id, m: e.detail }]);
      setTimeout(() => setT((x) => x.filter((y) => y.id !== id)), 2500);
    };
    window.addEventListener('ff-toast', h);
    return () => window.removeEventListener('ff-toast', h);
  }, []);
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] space-y-2">
      {t.map((x) => <div key={x.id} className="bg-fk text-white px-5 py-3 rounded-full text-sm shadow-xl fade">{x.m}</div>)}
    </div>
  );
}

export const Loading = ({ error }) => (
  <div className="min-h-screen grid place-items-center text-center p-6">
    <div>
      <div className="text-6xl">🍟</div>
      <p className="mt-3 text-gray-500">{error ? 'Error: ' + error : 'Loading…'}</p>
    </div>
  </div>
);

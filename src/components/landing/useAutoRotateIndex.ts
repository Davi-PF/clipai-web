'use client';

import { useEffect, useState } from 'react';

export function useAutoRotateIndex(length: number, intervalMs: number) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    if (length <= 1) {
      return;
    }

    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timerId = setTimeout(() => {
      setSelectedIndex((prev) => (prev + 1) % length);
    }, intervalMs);

    return () => {
      clearTimeout(timerId);
    };
  }, [length, intervalMs, selectedIndex, resetTick]);

  const selectIndex = (index: number) => {
    setSelectedIndex(index);
    setResetTick((prev) => prev + 1);
  };

  return { selectedIndex, selectIndex };
}

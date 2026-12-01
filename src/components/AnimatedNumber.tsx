import React, { useEffect, useRef, useState } from 'react';
import { CurrencyCode } from '../types';
import { formatMoney } from '../utils/format';

interface AnimatedNumberProps {
  valuePaise: number;
  currency: CurrencyCode;
  withSign?: boolean;
  instant?: boolean;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  valuePaise,
  currency,
  withSign = false,
  instant = false,
}) => {
  const [display, setDisplay] = useState(valuePaise);
  const prevRef = useRef(valuePaise);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (instant || prefersReduced) {
      setDisplay(valuePaise);
      prevRef.current = valuePaise;
      return;
    }

    const start = prevRef.current;
    const diff = valuePaise - start;
    if (diff === 0) return;

    const duration = 220;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + diff * eased));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = valuePaise;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [valuePaise, instant]);

  return <span className="tabular">{formatMoney(display, currency, withSign)}</span>;
};

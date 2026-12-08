import { useEffect, useRef, useState } from 'react';

export default function CountUp({ value = 0, duration = 800, format = (n) => String(n) }) {
  const [n, setN] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const start = performance.now();
    const f0 = from.current;
    let raf = 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = f0 + (target - f0) * eased;
      from.current = cur;
      setN(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{format(Math.round(n))}</>;
}

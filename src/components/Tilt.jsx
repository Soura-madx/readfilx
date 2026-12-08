import { useRef } from 'react';

const reduced = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;


// 3D hover-tilt wrapper with a moving glare.
export default function Tilt({ children, className = '', max = 9, ...rest }) {
  const ref = useRef(null);

  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
if (isTouch) return <div className={className}>{children}</div>;
  const onMove = (e) => {
    const el = ref.current;
    if (!el || reduced() || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(800px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)`;
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
  };

  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };

  return (
    <div ref={ref} className={`tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} {...rest}>
      {children}
    </div>
  );
}

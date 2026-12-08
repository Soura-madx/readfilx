import { hueFor, initials } from '../utils.js';

export default function Avatar({ name, size = 40 }) {
  const h = hueFor(name);
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${h} 80% 64%), hsl(${(h + 45) % 360} 78% 50%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}

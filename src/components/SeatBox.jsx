export default function SeatBox({ seat, onClick, filter, index = 0 }) {
  const focus = filter === 'expiring' || filter === 'expired' || filter === 'demo';

  const segClass = (h) => {
    if (!h) return 'seg-free';
    const key = h.is_demo && h.color_status !== 'expired' ? 'demo' : h.color_status;
    if (!focus) return `seg-${key}`;
    const match = (filter === 'demo' && h.is_demo) || (filter !== 'demo' && h.color_status === filter);
    return match ? `seg-${key}` : `seg-${key} seg-dim`;
  };

  const statuses = seat.students.map((s) => (s.is_demo && s.color_status !== 'expired' ? 'demo' : s.color_status));
  let chair = 'free';
  if (focus) chair = statuses.includes(filter) ? filter : 'free';
  else if (statuses.includes('expired')) chair = 'expired';
  else if (statuses.includes('expiring')) chair = 'expiring';
  else if (statuses.includes('demo')) chair = 'demo';
  else if (statuses.length) chair = 'active';

  const label = seat.is_empty
    ? 'Free'
    : seat.has_demo
    ? 'Demo'
    : seat.is_fully_occupied
    ? 'Full'
    : `${seat.free_hours}h free`;

  return (
    <button onClick={onClick} className="seat" style={{ '--i': Math.min(index, 28) }} aria-label={`Seat ${seat.seat_number}, ${label}`}>
      <div className="desk">
        <p className="desk-no">{seat.seat_number}</p>
        <div className="hourbar">
          {seat.hours.map((h, i) => (
            <span key={i} className={`seg ${segClass(h)}`} />
          ))}
        </div>
      </div>
      <div className={`chair chair-${chair}`} />
      <span className="seat-label">{label}</span>
    </button>
  );
}

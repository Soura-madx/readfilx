export default function Switch({ checked, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="switch-row">
      <span className={`switch ${checked ? 'on' : ''}`}>
        <i />
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-xs font-extrabold">{label}</span>
        {hint && <span className="muted block text-[11px] font-medium">{hint}</span>}
      </span>
    </button>
  );
}

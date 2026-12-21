const VARIANT_STYLES = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
};

const DOT_STYLES = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  slate: "bg-slate-400",
};

function StatusBadge({ label, variant = "slate", pulse = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${VARIANT_STYLES[variant] || VARIANT_STYLES.slate}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[variant] || DOT_STYLES.slate} ${pulse ? "animate-pulse" : ""}`}
      />
      {label}
    </span>
  );
}

export default StatusBadge;

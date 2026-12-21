import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const STYLES = {
  success: {
    container: "border-emerald-200 bg-emerald-50/80 text-emerald-900",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  warning: {
    container: "border-amber-200 bg-amber-50/80 text-amber-900",
    icon: AlertCircle,
    iconColor: "text-amber-600",
  },
  error: {
    container: "border-rose-200 bg-rose-50/80 text-rose-900",
    icon: AlertCircle,
    iconColor: "text-rose-600",
  },
  info: {
    container: "border-slate-200 bg-white text-slate-800",
    icon: Info,
    iconColor: "text-teal-600",
  },
};

function FeedbackBanner({ variant = "info", title, message, onDismiss }) {
  const style = STYLES[variant] || STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${style.container}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
        <div>
          {title && <p className="font-semibold">{title}</p>}
          <p className={title ? "mt-0.5 text-xs opacity-90" : ""}>{message}</p>
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-md p-0.5 opacity-60 transition hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default FeedbackBanner;

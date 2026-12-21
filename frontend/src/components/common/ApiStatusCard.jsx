import { Database, RefreshCw, Server, Wifi, WifiOff } from "lucide-react";
import { useApiHealth } from "../../hooks/useApiHealth.js";
import { API_BASE_URL } from "../../utils/constants.js";
import StatusBadge from "./StatusBadge.jsx";

function ApiStatusCard() {
  const { status, data, error, latencyMs, checkedAt, isLoading, recheck } =
    useApiHealth();

  const isOnline = status === "online";
  const dbStatus = data?.database || "unknown";
  const isDbConnected = dbStatus === "connected";

  const apiBadge = isLoading
    ? { label: "Checking...", variant: "slate", pulse: true }
    : isOnline
      ? { label: "Online", variant: "emerald", pulse: false }
      : { label: "Offline", variant: "rose", pulse: false };

  const dbBadge = isLoading
    ? { label: "Checking...", variant: "slate", pulse: true }
    : !isOnline
      ? { label: "Unavailable", variant: "slate", pulse: false }
      : isDbConnected
        ? { label: "Connected", variant: "emerald", pulse: false }
        : { label: dbStatus, variant: "amber", pulse: false };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isOnline
                ? "bg-emerald-50 text-emerald-600"
                : isLoading
                  ? "bg-slate-100 text-slate-500"
                  : "bg-rose-50 text-rose-600"
            }`}
          >
            {isOnline ? (
              <Wifi className="h-5 w-5" />
            ) : (
              <WifiOff className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-navy">
              Live API Health Check
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              GET {API_BASE_URL}/health
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={recheck}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy transition hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Re-check
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Server className="h-3.5 w-3.5 text-teal-600" />
            Backend API
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StatusBadge
              label={apiBadge.label}
              variant={apiBadge.variant}
              pulse={apiBadge.pulse}
            />
            {latencyMs !== null && (
              <span className="font-mono text-xs text-slate-500">
                {latencyMs} ms
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Database className="h-3.5 w-3.5 text-violet-600" />
            MongoDB Atlas
          </div>
          <div className="mt-2.5">
            <StatusBadge
              label={dbBadge.label}
              variant={dbBadge.variant}
              pulse={dbBadge.pulse}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="text-xs font-medium text-slate-500">Last Checked</div>
          <p className="mt-2.5 font-mono text-sm font-medium text-navy">
            {checkedAt || "Pending..."}
          </p>
        </div>
      </div>

      {isOnline && data && (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900">
          <p className="font-medium">{data.message}</p>
          {data.databaseNote && (
            <p className="mt-1 text-xs text-amber-800">{data.databaseNote}</p>
          )}
        </div>
      )}

      {!isLoading && error && (
        <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/70 px-4 py-3 text-sm text-rose-800">
          <p className="font-medium">Connection Error</p>
          <p className="mt-0.5 text-xs text-rose-700">{error}</p>
        </div>
      )}
    </div>
  );
}

export default ApiStatusCard;

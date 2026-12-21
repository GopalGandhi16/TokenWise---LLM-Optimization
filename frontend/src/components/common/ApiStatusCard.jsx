import { Database, RefreshCw, Server, Wifi, WifiOff } from "lucide-react";
import { useApiHealth } from "../../hooks/useApiHealth.js";
import { buildApiUrl } from "../../utils/apiUrl.js";
import { API_BASE_URL } from "../../utils/constants.js";
import { getHealthDisplayState } from "../../utils/healthStatus.js";
import StatusBadge from "./StatusBadge.jsx";

function ApiStatusCard() {
  const {
    status,
    data,
    error,
    attempt,
    latencyMs,
    checkedAt,
    isLoading,
    recheck,
  } = useApiHealth();

  const { isOnline, isTimeout, apiBadge, dbBadge } = getHealthDisplayState({
    status,
    data,
    attempt,
  });

  const healthEndpointUrl = buildApiUrl(API_BASE_URL, "/health");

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
                  : isTimeout
                    ? "bg-amber-50 text-amber-600"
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
            <p className="mt-0.5 break-all font-mono text-xs text-slate-500">
              GET {healthEndpointUrl}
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

      {isLoading && attempt > 1 && (
        <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Backend is taking longer than usual (common during Render Free cold
          starts). Retrying automatically (attempt {attempt})...
        </div>
      )}

      {isOnline && data && (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900">
          <p className="font-medium">{data.message}</p>
          {data.databaseNote && (
            <p className="mt-1 text-xs text-amber-800">{data.databaseNote}</p>
          )}
        </div>
      )}

      {!isLoading && error && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            isTimeout
              ? "border-amber-100 bg-amber-50/70 text-amber-900"
              : "border-rose-100 bg-rose-50/70 text-rose-800"
          }`}
        >
          <p className="font-medium">
            {isTimeout ? "Health Check Timed Out" : "Connection Error"}
          </p>
          <p
            className={`mt-0.5 text-xs ${
              isTimeout ? "text-amber-800" : "text-rose-700"
            }`}
          >
            {error}
          </p>
          <p
            className={`mt-1 text-xs ${
              isTimeout ? "text-amber-700" : "text-rose-600"
            }`}
          >
            MongoDB Atlas status could not be verified because no health
            response was received from the backend.
          </p>
        </div>
      )}
    </div>
  );
}

export default ApiStatusCard;

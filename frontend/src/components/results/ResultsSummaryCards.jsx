import {
  Activity,
  ArrowDownRight,
  DollarSign,
  Percent,
  Sparkles,
} from "lucide-react";
import { formatPercent, formatUsd } from "../../services/calculateService.js";

const getScoreColors = (score) => {
  if (score >= 80) {
    return {
      ring: "ring-emerald-200 bg-emerald-50 text-emerald-800",
      bar: "bg-emerald-500",
    };
  }
  if (score >= 50) {
    return {
      ring: "ring-amber-200 bg-amber-50 text-amber-800",
      bar: "bg-amber-500",
    };
  }
  return {
    ring: "ring-rose-200 bg-rose-50 text-rose-800",
    bar: "bg-rose-500",
  };
};

function ResultsSummaryCards({ results }) {
  const {
    currency,
    originalMonthlyCost,
    technicalMonthlyCost,
    technicalSavings,
    finalMonthlyCost,
    totalSavings,
    savingsPercentage,
    efficiencyScore,
    isSimulated,
  } = results;

  const score = efficiencyScore?.score ?? 0;
  const scoreStyle = getScoreColors(score);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {/* Original Cost */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Original Monthly Cost
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <DollarSign className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-navy">
          {formatUsd(originalMonthlyCost, currency)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Baseline standard API rates ({currency})
        </p>
      </div>

      {/* Optimized Cost */}
      <div className="rounded-2xl border border-teal-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-teal-800">
            {isSimulated ? "Simulated Cost" : "Optimized Monthly Cost"}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-teal-700">
          {formatUsd(finalMonthlyCost, currency)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Excl. assumed discount: {formatUsd(technicalMonthlyCost, currency)}
        </p>
      </div>

      {/* Estimated Monthly Savings */}
      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-900">
            {isSimulated ? "Simulated Savings" : "Estimated Monthly Savings"}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <ArrowDownRight className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-emerald-700">
          {formatUsd(totalSavings, currency)}
        </p>
        <p className="mt-1 text-[11px] text-emerald-800/80">
          Technical only: {formatUsd(technicalSavings, currency)}
        </p>
      </div>

      {/* Savings Percentage */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Savings Percentage
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
            <Percent className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-violet-700">
          {formatPercent(savingsPercentage)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Combined waterfall reduction
        </p>
      </div>

      {/* Cost Efficiency Score */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Efficiency Score
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-inset ${scoreStyle.ring}`}
          >
            <Activity className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <p className="font-mono text-2xl font-bold tracking-tight text-navy">
            {efficiencyScore ? score : "—"}
          </p>
          <span className="text-xs font-medium text-slate-400">/ 100</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${scoreStyle.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
          />
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
          {efficiencyScore?.band || "N/A"} · Heuristic (not industry benchmark)
        </p>
      </div>
    </div>
  );
}

export default ResultsSummaryCards;

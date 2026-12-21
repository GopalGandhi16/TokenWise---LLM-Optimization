import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
} from "lucide-react";
import { formatUsd } from "../../services/calculateService.js";

const getStrategyBadge = (step) => {
  if (step.isAssumedScenario) {
    return {
      label: "Product Assumption (Not Official)",
      className: "bg-amber-100 text-amber-800 ring-amber-200",
    };
  }
  if (step.needsVerification) {
    return {
      label: "Needs Verification",
      className: "bg-violet-100 text-violet-800 ring-violet-200",
    };
  }
  if (step.applied) {
    return {
      label: "Official Pricing",
      className: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    };
  }
  return {
    label: "Not Applied",
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  };
};

function StrategyBreakdown({ results }) {
  const { currency, workloads, optimizationSteps } = results;
  const [expandedKey, setExpandedKey] = useState(null);

  // Pull representative detailed explanation from supported workloads for each step
  const getStepDetails = (strategyKey) => {
    const matching = workloads
      .map((w) => ({
        workloadName: w.name,
        step: w.optimizationSteps.find((s) => s.strategy === strategyKey),
      }))
      .filter((item) => item.step);

    const firstApplied = matching.find((m) => m.step.applied)?.step;
    return {
      primary: firstApplied || matching[0]?.step || null,
      perWorkload: matching,
    };
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-base font-bold tracking-tight text-navy">
          Optimization Strategy Breakdown &amp; Recommendations
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Executed strictly in sequence so no token receives overlapping
          unverified discounts. Click any strategy to inspect assumptions,
          trade-offs, sources, and limitations.
        </p>
      </div>

      <div className="space-y-3">
        {optimizationSteps.map((step, index) => {
          const badge = getStrategyBadge(step);
          const details = getStepDetails(step.strategy);
          const isOpen = expandedKey === step.strategy;
          const rep = details.primary;

          return (
            <article
              key={step.strategy}
              className={`rounded-xl border transition ${
                isOpen
                  ? "border-teal-200 bg-teal-50/20"
                  : "border-slate-200/80 bg-white hover:border-slate-300"
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedKey(isOpen ? null : step.strategy)
                }
                aria-expanded={isOpen}
                className="flex w-full flex-col gap-3 p-4 text-left sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-bold text-navy">
                      {index + 1}
                    </span>
                    <h3 className="text-sm font-bold text-navy">
                      {step.label}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1.5 pl-8 text-xs text-slate-600">
                    {formatUsd(step.costBefore, currency)} →{" "}
                    <span className="font-semibold text-navy">
                      {formatUsd(step.costAfter, currency)}
                    </span>
                    {step.appliedWorkloadCount > 0 && (
                      <span className="ml-2 text-slate-400">
                        · Applied to {step.appliedWorkloadCount}/
                        {step.totalSupportedWorkloads} workload(s)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-4 pl-8 sm:pl-0">
                  <div className="text-right">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Incremental Savings
                    </p>
                    <p
                      className={`font-mono text-base font-bold ${
                        step.savings > 0 ? "text-emerald-700" : "text-slate-400"
                      }`}
                    >
                      {step.savings > 0
                        ? `−${formatUsd(step.savings, currency)}`
                        : formatUsd(0, currency)}
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </div>
              </button>

              {isOpen && rep && (
                <div className="space-y-4 border-t border-slate-100 px-5 py-4 text-xs">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="font-semibold text-navy">
                        Reason for Recommendation
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-600">
                        {rep.reason}
                      </p>
                      <p className="mt-2 text-slate-500">
                        Eligible traffic share (representative workload):{" "}
                        <span className="font-mono font-semibold text-navy">
                          {rep.eligibleTrafficPercentage}%
                        </span>
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-navy">
                        Quality / Latency Trade-Offs
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-600">
                        {rep.tradeOffs}
                      </p>
                      {rep.pricingSourceUrl && (
                        <a
                          href={rep.pricingSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                        >
                          Official pricing source
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {rep.assumptions?.length > 0 && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="flex items-center gap-1.5 font-semibold text-navy">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                        Required Assumptions
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600">
                        {rep.assumptions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 p-3 text-amber-900">
                    {step.needsVerification || step.isAssumedScenario ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    ) : (
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <span className="font-semibold">Limitations: </span>
                      <span>{rep.limitations}</span>
                    </div>
                  </div>

                  {/* Per-workload incremental breakdown when multiple workloads exist */}
                  {details.perWorkload.length > 1 && (
                    <div>
                      <p className="mb-1.5 font-semibold text-navy">
                        Per-Workload Impact
                      </p>
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-[11px] text-slate-500">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Workload</th>
                              <th className="px-3 py-2 font-semibold">Eligible %</th>
                              <th className="px-3 py-2 text-right font-semibold">
                                Savings
                              </th>
                              <th className="px-3 py-2 font-semibold">Target</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {details.perWorkload.map((pw, idx) => (
                              <tr key={idx} className="bg-white">
                                <td className="px-3 py-2 font-medium text-navy">
                                  {pw.workloadName}
                                </td>
                                <td className="px-3 py-2 font-mono text-slate-600">
                                  {pw.step.eligibleTrafficPercentage}%
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                                  −{formatUsd(pw.step.savings, currency)}
                                </td>
                                <td className="px-3 py-2 text-slate-600">
                                  {pw.step.targetModel?.displayName || "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default StrategyBreakdown;

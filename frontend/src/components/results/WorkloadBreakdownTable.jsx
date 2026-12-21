import { AlertTriangle, ArrowRight, ExternalLink } from "lucide-react";
import {
  formatPercent,
  formatTokens,
  formatUsd,
} from "../../services/calculateService.js";
import { getQualityLabel, getTaskTypeLabel } from "../../utils/constants.js";
import StatusBadge from "../common/StatusBadge.jsx";

function WorkloadBreakdownTable({ results }) {
  const { currency, workloads, unsupportedWorkloads } = results;

  return (
    <div className="space-y-6">
      {/* Unsupported Models Notice */}
      {unsupportedWorkloads.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-amber-950">
                Unsupported Models Excluded from Cost Totals (
                {unsupportedWorkloads.length})
              </h2>
              <p className="mt-1 text-xs text-amber-900/90">
                TokenWise never invents missing pricing. The following workloads
                lack verified official first-party API pricing or use retired
                aliases:
              </p>
              <div className="mt-3 space-y-2">
                {unsupportedWorkloads.map((uw, idx) => (
                  <div
                    key={`${uw.model}-${idx}`}
                    className="rounded-xl border border-amber-200/80 bg-white px-4 py-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-navy">
                        {uw.workloadName}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-900">
                        {uw.model}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{uw.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Supported Workload Breakdown */}
      {workloads.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-tight text-navy">
              Workload-Wise Breakdown &amp; Model Alternatives
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Individual baseline calculations, input/output token splits, and
              lower-cost verified alternatives within each workload&apos;s
              quality tier.
            </p>
          </div>

          <div className="space-y-5">
            {workloads.map((w, idx) => (
              <article
                key={w.id || `${w.model}-${idx}`}
                className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-navy">{w.name}</h3>
                      <StatusBadge
                        label={getTaskTypeLabel(w.taskType)}
                        variant="slate"
                      />
                      <StatusBadge
                        label={`Quality: ${getQualityLabel(w.qualityRequirement)}`}
                        variant="violet"
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      <span className="font-semibold text-navy">
                        {w.provider}
                      </span>{" "}
                      / {w.displayName}{" "}
                      <span className="font-mono text-[11px] text-slate-400">
                        ({w.model})
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-400">Original</p>
                      <p className="font-mono font-bold text-navy">
                        {formatUsd(w.originalMonthlyCost, currency)}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    <div>
                      <p className="text-[10px] text-teal-700">Optimized</p>
                      <p className="font-mono font-bold text-teal-700">
                        {formatUsd(w.finalMonthlyCost, currency)}
                      </p>
                    </div>
                    <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      −{formatPercent(w.savingsPercentage)}
                    </span>
                  </div>
                </div>

                {/* Token & Cost Split */}
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                    <p className="text-[10px] font-medium text-slate-500">
                      Input Tokens / mo
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-navy">
                      {formatTokens(w.baseline.monthlyInputTokens)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {formatUsd(w.baseline.inputCost, currency)} @ $
                      {w.pricing.inputPricePerMillionTokens}/1M
                    </p>
                  </div>

                  <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                    <p className="text-[10px] font-medium text-slate-500">
                      Output Tokens / mo
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-navy">
                      {formatTokens(w.baseline.monthlyOutputTokens)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {formatUsd(w.baseline.outputCost, currency)} @ $
                      {w.pricing.outputPricePerMillionTokens}/1M
                    </p>
                  </div>

                  <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                    <p className="text-[10px] font-medium text-slate-500">
                      Verified Cached / Batch
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-navy">
                      Cache:{" "}
                      <span className="font-mono">
                        {w.pricing.cachedInputPricePerMillionTokens !== null
                          ? `$${w.pricing.cachedInputPricePerMillionTokens}/1M`
                          : "N/A"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-navy">
                      Batch:{" "}
                      <span className="font-mono">
                        {w.pricing.batchInputPricePerMillionTokens !== null
                          ? `$${w.pricing.batchInputPricePerMillionTokens}/$${w.pricing.batchOutputPricePerMillionTokens}`
                          : "N/A"}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                    <p className="text-[10px] font-medium text-slate-500">
                      Efficiency Score
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-navy">
                      {w.efficiencyScore.score}
                      <span className="ml-1 font-sans text-[11px] font-normal text-slate-400">
                        / 100
                      </span>
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {w.efficiencyScore.band} (heuristic)
                    </p>
                  </div>
                </div>

                {/* Model Alternatives */}
                {w.modelAlternatives?.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-navy">
                      Lower-Cost Verified Alternatives (Unverified Quality
                      Equivalence — Run Evals First)
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[11px] text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Model</th>
                            <th className="px-3 py-2 font-semibold">Tier</th>
                            <th className="px-3 py-2 font-semibold">
                              In / Out ($/1M)
                            </th>
                            <th className="px-3 py-2 text-right font-semibold">
                              Est. Baseline
                            </th>
                            <th className="px-3 py-2 font-semibold">Source</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {w.modelAlternatives.map((alt) => (
                            <tr key={alt.modelId}>
                              <td className="px-3 py-2">
                                <span className="font-semibold text-navy">
                                  {alt.provider} {alt.displayName}
                                </span>
                                <span className="ml-1.5 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
                                  Needs Verification
                                </span>
                              </td>
                              <td className="px-3 py-2 capitalize text-slate-600">
                                {alt.tier}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-600">
                                ${alt.inputPricePerMillionTokens} / $
                                {alt.outputPricePerMillionTokens}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                                {formatUsd(alt.estimatedMonthlyCost, currency)}
                              </td>
                              <td className="px-3 py-2">
                                <a
                                  href={alt.pricingSourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                                >
                                  Verify
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default WorkloadBreakdownTable;

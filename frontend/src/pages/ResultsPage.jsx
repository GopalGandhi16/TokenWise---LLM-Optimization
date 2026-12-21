import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Calculator,
  ExternalLink,
  Info,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import FeedbackBanner from "../components/common/FeedbackBanner.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import ResultsSummaryCards from "../components/results/ResultsSummaryCards.jsx";
import ResultsCharts from "../components/results/ResultsCharts.jsx";
import WhatIfSimulator from "../components/results/WhatIfSimulator.jsx";
import StrategyBreakdown from "../components/results/StrategyBreakdown.jsx";
import WorkloadBreakdownTable from "../components/results/WorkloadBreakdownTable.jsx";
import ReportEmailCaptureCard from "../components/results/ReportEmailCaptureCard.jsx";
import { useWorkloads } from "../hooks/useWorkloads.js";
import { calculateWorkloadCosts } from "../services/calculateService.js";

const DEFAULT_SIMULATOR_COMMITTED_DISCOUNT = 20;

const deriveDefaultSimulatorValues = (workloads) => {
  if (!workloads || workloads.length === 0) {
    return {
      modelRoutingPercentage: 25,
      cacheablePromptPercentage: 0,
      batchEligiblePercentage: 0,
      committedDiscountPercentage: DEFAULT_SIMULATOR_COMMITTED_DISCOUNT,
    };
  }
  const avgCache = Math.round(
    workloads.reduce(
      (sum, w) => sum + (Number(w.cacheablePromptPercentage) || 0),
      0
    ) / workloads.length
  );
  const avgBatch = Math.round(
    workloads.reduce(
      (sum, w) => sum + (Number(w.batchEligiblePercentage) || 0),
      0
    ) / workloads.length
  );

  return {
    modelRoutingPercentage: 25,
    cacheablePromptPercentage: Math.min(100, Math.max(0, avgCache)),
    batchEligiblePercentage: Math.min(100, Math.max(0, avgBatch)),
    committedDiscountPercentage: DEFAULT_SIMULATOR_COMMITTED_DISCOUNT,
  };
};

function ResultsPage() {
  const { workloads } = useWorkloads();

  const defaultSim = useMemo(
    () => deriveDefaultSimulatorValues(workloads),
    [workloads]
  );

  const [simValues, setSimValues] = useState(defaultSim);
  const [simActive, setSimActive] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [simUpdating, setSimUpdating] = useState(false);
  const [error, setError] = useState(null);
  const [savedReport, setSavedReport] = useState(null);
  const requestSeqRef = useRef(0);

  // Keep simulator defaults synced when saved workloads change and simulator is not active
  useEffect(() => {
    if (!simActive) {
      setSimValues(defaultSim);
    }
  }, [defaultSim, simActive]);

  // Initial / baseline calculation fetch
  useEffect(() => {
    if (workloads.length === 0) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    const seq = ++requestSeqRef.current;
    const isDebouncedSim = simActive;
    if (isDebouncedSim) {
      setSimUpdating(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const timer = setTimeout(
      async () => {
        try {
          const simulationPayload = simActive
            ? {
                isSimulated: true,
                modelRoutingPercentage: simValues.modelRoutingPercentage,
                cacheablePromptPercentage: simValues.cacheablePromptPercentage,
                batchEligiblePercentage: simValues.batchEligiblePercentage,
                committedDiscountPercentage:
                  simValues.committedDiscountPercentage,
              }
            : null;

          const response = await calculateWorkloadCosts(
            workloads,
            simulationPayload
          );
          if (seq !== requestSeqRef.current) return;

          if (response?.data) {
            setResults(response.data);
            if (!response.success && response.code === "NO_SUPPORTED_MODELS") {
              setError(response.message);
            }
          } else {
            setError(
              response?.message || "Unexpected response from cost engine."
            );
          }
        } catch (err) {
          if (seq !== requestSeqRef.current) return;
          setError(
            err.message ||
              "Unable to reach the deterministic cost engine API."
          );
        } finally {
          if (seq === requestSeqRef.current) {
            setLoading(false);
            setSimUpdating(false);
          }
        }
      },
      isDebouncedSim ? 300 : 0
    );

    return () => clearTimeout(timer);
  }, [workloads, simActive, simValues]);

  const handleSimulatorChange = (nextValues) => {
    setSimActive(true);
    setSimValues(nextValues);
    setSavedReport(null);
  };

  const handleResetSimulator = () => {
    setSimActive(false);
    setSimValues(defaultSim);
    setSavedReport(null);
  };

  return (
    <div className="bg-slate-50 pb-20">
      {/* Header */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/calculator"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Workload Calculator
          </Link>

          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label="Deterministic Cost Engine"
                  variant="emerald"
                />
                {results?.pricingVerifiedAt && (
                  <StatusBadge
                    label={`Pricing Verified: ${results.pricingVerifiedAt}`}
                    variant="slate"
                  />
                )}
                {simActive && (
                  <StatusBadge label="Simulated Mode" variant="violet" />
                )}
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                Cost &amp; Optimization Results
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Verified provider pricing, sequential waterfall optimization,
                and interactive What-If simulation computed server-side in pure
                JavaScript—never by Gemini.
              </p>
            </div>

            <Link
              to="/calculator"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy shadow-xs transition hover:bg-slate-50"
            >
              <Calculator className="h-4 w-4 text-teal-600" />
              Edit Workloads ({workloads.length})
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Empty State */}
        {workloads.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Calculator className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-navy">
              No workloads to calculate yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Add at least one LLM workload in the Workload Calculator to run
              baseline cost math, optimization waterfalls, and What-If
              simulations.
            </p>
            <Link
              to="/calculator"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
            >
              Go to Workload Calculator
            </Link>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              Running deterministic cost engine on the backend…
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <FeedbackBanner
            variant="warning"
            title="Calculation Notice"
            message={error}
          />
        )}

        {/* Results Dashboard */}
        {!loading && results && (
          <>
            {results.supportedWorkloadCount > 0 && (
              <>
                <ResultsSummaryCards results={results} />

                <WhatIfSimulator
                  values={simValues}
                  isActive={simActive}
                  isUpdating={simUpdating}
                  onChange={handleSimulatorChange}
                  onReset={handleResetSimulator}
                />

                <ResultsCharts results={results} />

                <StrategyBreakdown results={results} />
              </>
            )}

            <WorkloadBreakdownTable results={results} />

            {/* Pricing Sources & Transparency */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Sources */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold tracking-tight text-navy">
                  Verified Pricing Sources
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  All rates in USD per 1M tokens. Verified on{" "}
                  <span className="font-mono font-semibold text-navy">
                    {results.pricingVerifiedAt}
                  </span>
                  .
                </p>
                {results.pricingSources?.length > 0 ? (
                  <ul className="mt-4 space-y-2.5">
                    {results.pricingSources.map((src) => (
                      <li
                        key={src.pricingSourceUrl}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-navy">
                            {src.provider}
                          </span>
                          <a
                            href={src.pricingSourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                          >
                            Official Pricing Page
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-slate-500">
                          Models: {src.models.join(", ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    No supported models in current selection.
                  </p>
                )}
              </section>

              {/* Assumptions, Limitations & Efficiency Score Formula */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-navy">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Important Assumptions &amp; Limitations
                </h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
                  {results.globalAssumptions?.map((item, idx) => (
                    <li key={`ga-${idx}`}>{item}</li>
                  ))}
                  {results.limitations?.map((item, idx) => (
                    <li key={`lim-${idx}`}>{item}</li>
                  ))}
                </ul>

                {results.efficiencyScore && (
                  <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-navy">
                      <Info className="h-3.5 w-3.5 text-teal-600" />
                      Cost Efficiency Score Formula
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-700">
                      {results.efficiencyScore.formula}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {results.efficiencyScore.disclaimer}
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* Save Public Report & Optional Lead Capture (shown strictly AFTER results) */}
            {results.supportedWorkloadCount > 0 && (
              <ReportEmailCaptureCard
                id="save-and-share-report"
                workloads={workloads}
                simulation={
                  simActive
                    ? {
                        isSimulated: true,
                        modelRoutingPercentage:
                          simValues.modelRoutingPercentage,
                        cacheablePromptPercentage:
                          simValues.cacheablePromptPercentage,
                        batchEligiblePercentage:
                          simValues.batchEligiblePercentage,
                        committedDiscountPercentage:
                          simValues.committedDiscountPercentage,
                      }
                    : null
                }
                existingReportId={savedReport?.reportId || null}
                existingPublicUrl={savedReport?.publicUrl || null}
                onReportCreated={(info) => setSavedReport(info)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ResultsPage;

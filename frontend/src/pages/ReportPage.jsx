import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calculator,
  Calendar,
  ExternalLink,
  FileWarning,
  Info,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import StatusBadge from "../components/common/StatusBadge.jsx";
import ResultsSummaryCards from "../components/results/ResultsSummaryCards.jsx";
import ResultsCharts from "../components/results/ResultsCharts.jsx";
import StrategyBreakdown from "../components/results/StrategyBreakdown.jsx";
import WorkloadBreakdownTable from "../components/results/WorkloadBreakdownTable.jsx";
import ReportEmailCaptureCard from "../components/results/ReportEmailCaptureCard.jsx";
import { fetchPublicReport } from "../services/reportService.js";

function ReportPage() {
  const { reportId } = useParams();
  const [report, setReport] = useState(null);
  const [publicUrl, setPublicUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    const loadReport = async () => {
      setLoading(true);
      setNotFound(false);
      setError(null);
      setReport(null);

      try {
        const res = await fetchPublicReport(reportId);
        if (!active) return;
        setReport(res?.data?.report || null);
        setPublicUrl(
          res?.data?.publicUrl || `${window.location.origin}/report/${reportId}`
        );
      } catch (err) {
        if (!active) return;
        const status = err.response?.status;
        if (status === 404 || err.code === "REPORT_NOT_FOUND") {
          setNotFound(true);
        } else {
          setError(
            err.message || "Unable to load this report right now. Please retry."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (reportId) {
      loadReport();
    } else {
      setNotFound(true);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <p className="mt-4 text-sm font-medium text-slate-600">
          Loading shared TokenWise report…
        </p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <FileWarning className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-navy">
          Report Not Found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          No saved TokenWise report matches ID{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-navy">
            {reportId}
          </code>
          . The link may be mistyped or unavailable.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/calculator"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <Calculator className="h-4 w-4" />
            Create a New Report
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:bg-slate-50"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-navy">
          Unable to Load Report
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {error || "An unexpected error occurred while retrieving the report."}
        </p>
        <Link
          to="/calculator"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Go to Workload Calculator
        </Link>
      </div>
    );
  }

  const createdLabel = report.createdAt
    ? new Date(report.createdAt).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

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
            Run your own estimate
          </Link>

          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label="Public Report · No Login" variant="emerald" />
                <StatusBadge
                  label={`ID: ${report.reportId}`}
                  variant="slate"
                />
                {report.isSimulated && (
                  <StatusBadge label="Simulated Scenario" variant="violet" />
                )}
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                TokenWise Cost Optimization Report
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 sm:text-sm">
                {createdLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Generated {createdLabel}
                  </span>
                )}
                <span>Pricing verified: {report.pricingVerifiedAt}</span>
                <span>Currency: {report.currency}</span>
              </p>
            </div>

            <Link
              to="/calculator"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <Calculator className="h-4 w-4" />
              Create Your Own Report
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Core Summary, Charts, Strategies, Breakdown */}
        <ResultsSummaryCards results={report} />

        <ResultsCharts results={report} />

        <StrategyBreakdown results={report} />

        <WorkloadBreakdownTable results={report} />

        {/* Sources & Assumptions */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold tracking-tight text-navy">
              Verified Pricing Sources
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              All rates in {report.currency} per 1M tokens. Verified on{" "}
              <span className="font-mono font-semibold text-navy">
                {report.pricingVerifiedAt}
              </span>
              .
            </p>
            {report.pricingSources?.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {report.pricingSources.map((src) => (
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
                No pricing sources attached.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-navy">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Important Assumptions &amp; Limitations
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
              {report.globalAssumptions?.map((item, idx) => (
                <li key={`ga-${idx}`}>{item}</li>
              ))}
              {report.limitations?.map((item, idx) => (
                <li key={`lim-${idx}`}>{item}</li>
              ))}
            </ul>
            {report.efficiencyScore && (
              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-navy">
                  <Info className="h-3.5 w-3.5 text-teal-600" />
                  Cost Efficiency Score Formula
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-700">
                  {report.efficiencyScore.formula}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {report.efficiencyScore.disclaimer}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Optional Email Delivery & Copy URL (placed AFTER results) */}
        <ReportEmailCaptureCard
          id="email-public-report"
          existingReportId={report.reportId}
          existingPublicUrl={publicUrl}
        />
      </div>
    </div>
  );
}

export default ReportPage;

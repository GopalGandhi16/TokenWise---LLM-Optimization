import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  createSavedReport,
  submitReportLead,
} from "../../services/reportService.js";

const leadEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
  consent: z.literal(true, {
    message: "Please confirm you want us to email this report.",
  }),
});

function ReportEmailCaptureCard({
  id = "save-and-share-report",
  workloads = null,
  simulation = null,
  existingReportId = null,
  existingPublicUrl = null,
  onReportCreated = null,
}) {
  const [savedReportId, setSavedReportId] = useState(existingReportId);
  const [savedPublicUrl, setSavedPublicUrl] = useState(existingPublicUrl);
  const [savingReport, setSavingReport] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState(null);
  const [copied, setCopied] = useState(false);

  // Prefer props if parent updated them (e.g. ReportPage or simulator reset)
  const activeReportId = existingReportId || savedReportId;
  const activePublicUrl = existingPublicUrl || savedPublicUrl;

  const ensureReportExists = async () => {
    if (activeReportId && activePublicUrl) {
      return { reportId: activeReportId, publicUrl: activePublicUrl };
    }
    if (!workloads || workloads.length === 0) {
      throw new Error("No workloads available to save.");
    }

    const res = await createSavedReport(workloads, simulation);
    const createdId = res?.data?.reportId;
    const createdUrl =
      res?.data?.publicUrl ||
      `${window.location.origin}/report/${createdId}`;

    setSavedReportId(createdId);
    setSavedPublicUrl(createdUrl);
    onReportCreated?.({ reportId: createdId, publicUrl: createdUrl, reused: res?.data?.reused });
    return { reportId: createdId, publicUrl: createdUrl };
  };

  const handleSaveReportOnly = async () => {
    setSaveError(null);
    setSavingReport(true);
    try {
      await ensureReportExists();
    } catch (err) {
      setSaveError(
        err.message || "Unable to save this report right now. Please try again."
      );
    } finally {
      setSavingReport(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!activePublicUrl) return;
    try {
      await navigator.clipboard.writeText(activePublicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard environments
      setCopied(false);
    }
  };

  const handleLeadSubmit = async (event) => {
    event.preventDefault();
    setLeadFeedback(null);
    setSaveError(null);

    const parsed = leadEmailSchema.safeParse({ email, consent });
    if (!parsed.success) {
      const nextErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] || "email";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmittingLead(true);

    try {
      const { reportId } = await ensureReportExists();
      const leadRes = await submitReportLead({
        email: parsed.data.email,
        reportId,
        consent: true,
      });

      const data = leadRes?.data;
      setLeadFeedback({
        variant: data?.emailSent ? "success" : "warning",
        message:
          data?.message ||
          "Your request was saved. You can still view and copy the public report link anytime.",
      });
    } catch (err) {
      setLeadFeedback({
        variant: "error",
        message:
          err.message ||
          "Unable to send the report email right now. Your results remain visible above.",
      });
    } finally {
      setSubmittingLead(false);
    }
  };

  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-teal-200/80 bg-white p-6 shadow-sm sm:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Copy + Optional Save Link */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Mail className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-navy">
                Save &amp; Share This Report
              </h2>
              <p className="text-[11px] font-medium text-teal-700">
                Optional · No login or signup required
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            Want to keep this report handy? Enter your email to receive your
            TokenWise cost optimization report.
          </p>

          {/* Save Report Link Without Email */}
          {!activePublicUrl && workloads && workloads.length > 0 && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleSaveReportOnly}
                disabled={savingReport}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-navy transition hover:border-teal-300 hover:bg-teal-50/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingReport ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                    Saving snapshot to MongoDB…
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-teal-700" />
                    Generate Shareable Link (No Email Required)
                  </>
                )}
              </button>
              {saveError && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {saveError}
                </p>
              )}
            </div>
          )}

          {/* Copyable Public Report URL */}
          {activePublicUrl && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <p className="text-[11px] font-semibold text-emerald-900">
                Public Report URL (Ready to Share)
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  readOnly
                  value={activePublicUrl}
                  aria-label="Public report URL"
                  className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none"
                />
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                  <Link
                    to={`/report/${activeReportId}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-emerald-800/80">
                Report ID:{" "}
                <span className="font-mono font-semibold">{activeReportId}</span>
                {" · "}Anyone with this link can view the report without logging
                in.
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
            <span>
              Privacy guarantee: Your email address is stored separately from
              the public report and is never shown on public report pages.
            </span>
          </div>
        </div>

        {/* Right: Email Form */}
        <form
          onSubmit={handleLeadSubmit}
          noValidate
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-6"
        >
          <label
            htmlFor={`${id}-email`}
            className="block text-sm font-semibold text-navy"
          >
            Work or Personal Email
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            Receive a summary email with the direct link to your report.
          </p>

          <input
            id={`${id}-email`}
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            className={`mt-2.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? "border-rose-300 focus:border-rose-500 focus:ring-rose-100"
                : "border-slate-200 hover:border-slate-300 focus:border-teal-500 focus:ring-teal-100"
            }`}
          />
          {fieldErrors.email && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {fieldErrors.email}
            </p>
          )}

          <label className="mt-3.5 flex items-start gap-2.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (fieldErrors.consent) {
                  setFieldErrors((prev) => ({ ...prev, consent: undefined }));
                }
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 accent-teal-600"
            />
            <span>
              Yes, send me this TokenWise cost optimization report link by
              email.
            </span>
          </label>
          {fieldErrors.consent && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
              {fieldErrors.consent}
            </p>
          )}

          <button
            type="submit"
            disabled={submittingLead}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submittingLead ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving &amp; Sending Report…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Email Me This Report
              </>
            )}
          </button>

          {leadFeedback && (
            <div
              role="status"
              className={`mt-3.5 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                leadFeedback.variant === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : leadFeedback.variant === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {leadFeedback.variant === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>{leadFeedback.message}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

export default ReportEmailCaptureCard;

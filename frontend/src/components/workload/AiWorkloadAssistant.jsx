import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { analyzeWorkloadDescription } from "../../services/analyzeService.js";
import { getModelById, getProviderById } from "../../data/modelCatalogue.js";
import { getQualityLabel, getTaskTypeLabel } from "../../utils/constants.js";
import { FIELD_LABELS } from "../../utils/aiFormMapper.js";
import StatusBadge from "../common/StatusBadge.jsx";

const MAX_LENGTH = 2000;
const MIN_LENGTH = 10;

const EXAMPLE_DESCRIPTIONS = [
  {
    label: "Support chatbot",
    text: "We run a customer support chatbot using OpenAI gpt-4.1-mini with 100000 monthly requests, around 1200 input tokens and 350 output tokens per request. About 40% of the system prompt is cacheable.",
  },
  {
    label: "Nightly summarizer",
    text: "Internal nightly digest job summarizing support tickets with Google gemini-3.8-flash. Roughly 15000 requests per month, 3000 input tokens each, and 100% batch eligible.",
  },
  {
    label: "Code review helper",
    text: "PR code review assistant powered by Anthropic claude-sonnet-4-20250514 for high-accuracy engineering feedback. Around 8000 requests a month.",
  },
];

const formatExtractedValue = (field, value) => {
  if (value === null || value === undefined) return "Not provided";
  if (field === "provider") return getProviderById(value)?.name || value;
  if (field === "model") return getModelById(value)?.label || value;
  if (field === "taskType") return getTaskTypeLabel(value);
  if (field === "qualityRequirement") return getQualityLabel(value);
  if (field === "cacheablePromptPercentage" || field === "batchEligiblePercentage") {
    return `${value}%`;
  }
  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US").format(value);
  }
  return String(value);
};

function AiWorkloadAssistant({ onExtracted, lastResult, onClearResult }) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const trimmedLength = description.trim().length;
  const canSubmit = !isLoading && trimmedLength >= MIN_LENGTH;

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError(null);

    if (trimmedLength < MIN_LENGTH) {
      setError(
        `Please describe your workload in at least ${MIN_LENGTH} characters.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await analyzeWorkloadDescription(description.trim());
      onExtracted({
        data: response.data,
        inferredFields: response.inferredFields || [],
        missingFields: response.missingFields || [],
        warnings: response.warnings || [],
        requestId: Date.now(),
      });
    } catch (err) {
      setError(
        err.message ||
          "Could not analyze your description. You can continue entering fields manually below."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleExampleClick = (text) => {
    setDescription(text);
    setError(null);
  };

  const handleClear = () => {
    setDescription("");
    setError(null);
    onClearResult?.();
  };

  return (
    <section
      aria-label="Describe workload with AI"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-navy">
                Describe your workload with AI
              </h2>
              <StatusBadge label="Gemini Extraction" variant="violet" />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Write a plain-language description to pre-fill the workload form
              below. Missing numbers stay blank so nothing is guessed or
              auto-saved.
            </p>
          </div>
        </div>

        {(description || lastResult) && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
            Clear AI Draft
          </button>
        )}
      </div>

      <form onSubmit={handleAnalyze} className="mt-5">
        <label htmlFor="ai-workload-description" className="sr-only">
          Workload description
        </label>
        <textarea
          id="ai-workload-description"
          rows={4}
          maxLength={MAX_LENGTH}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) setError(null);
          }}
          placeholder="Example: We use OpenAI gpt-4.1-mini for a customer support chatbot with 100,000 monthly requests and ~1,000 input tokens per request..."
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-3 text-sm leading-relaxed text-navy placeholder:text-slate-400 transition hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
        />

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Examples:</span>
            {EXAMPLE_DESCRIPTIONS.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => handleExampleClick(example.text)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800"
              >
                {example.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-mono text-[11px] text-slate-400">
              {description.length}/{MAX_LENGTH}
            </span>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze with AI
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">AI extraction unavailable</p>
            <p className="mt-0.5 text-xs text-rose-800">{error}</p>
          </div>
        </div>
      )}

      {lastResult && (
        <div className="mt-5 space-y-4 rounded-xl border border-violet-100 bg-violet-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Form pre-filled — review &amp; edit before saving</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge
                label={`${lastResult.inferredFields.length} inferred`}
                variant="violet"
              />
              <StatusBadge
                label={`${lastResult.missingFields.length} missing`}
                variant={lastResult.missingFields.length > 0 ? "amber" : "emerald"}
              />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {Object.entries(FIELD_LABELS).map(([field, label]) => {
              const value = lastResult.data?.[field];
              const isMissing = lastResult.missingFields.includes(field);
              const isInferred = lastResult.inferredFields.includes(field);

              return (
                <div
                  key={field}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    isMissing
                      ? "border-amber-200 bg-amber-50/70"
                      : isInferred
                        ? "border-violet-200 bg-white"
                        : "border-emerald-200/80 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-medium text-slate-500">
                      {label}
                    </span>
                    {isMissing ? (
                      <span className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-semibold text-amber-800">
                        Missing
                      </span>
                    ) : isInferred ? (
                      <span className="shrink-0 rounded bg-violet-100 px-1 py-0.5 text-[10px] font-semibold text-violet-800">
                        Inferred
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`mt-1 truncate font-semibold ${
                      isMissing ? "italic text-amber-800" : "text-navy"
                    }`}
                  >
                    {formatExtractedValue(field, value)}
                  </p>
                </div>
              );
            })}
          </div>

          {lastResult.warnings?.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
              {lastResult.warnings.map((warning) => (
                <div key={warning} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default AiWorkloadAssistant;

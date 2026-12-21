import { Pencil, Trash2 } from "lucide-react";
import { getModelById, getProviderById } from "../../data/modelCatalogue.js";
import { getQualityLabel, getTaskTypeLabel } from "../../utils/constants.js";
import StatusBadge from "../common/StatusBadge.jsx";

const QUALITY_BADGE_VARIANT = {
  critical: "rose",
  high: "violet",
  balanced: "emerald",
  economy: "slate",
};

const formatCount = (value) =>
  new Intl.NumberFormat("en-US").format(value);

function WorkloadCard({ workload, isEditing, onEdit, onDelete }) {
  const provider = getProviderById(workload.provider);
  const model = getModelById(workload.model);

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
        isEditing
          ? "border-violet-300 ring-2 ring-violet-100"
          : "border-slate-200/80 hover:border-slate-300"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-bold text-navy">
              {workload.name}
            </h3>
            {isEditing && <StatusBadge label="Editing" variant="violet" />}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            <span className="font-semibold text-navy">
              {provider?.name || workload.provider}
            </span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span>{model?.label || workload.model}</span>
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
            {workload.model}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(workload)}
            aria-label={`Edit ${workload.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(workload)}
            aria-label={`Delete ${workload.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Tags */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusBadge
          label={getTaskTypeLabel(workload.taskType)}
          variant="slate"
        />
        <StatusBadge
          label={`Quality: ${getQualityLabel(workload.qualityRequirement)}`}
          variant={QUALITY_BADGE_VARIANT[workload.qualityRequirement] || "slate"}
        />
      </div>

      {/* Metrics Grid */}
      <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Monthly Req.</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-navy">
            {formatCount(workload.monthlyRequests)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Avg Input</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-navy">
            {formatCount(workload.avgInputTokens)}
            <span className="ml-1 font-sans text-[10px] font-normal text-slate-500">
              tok
            </span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Avg Output</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-navy">
            {formatCount(workload.avgOutputTokens)}
            <span className="ml-1 font-sans text-[10px] font-normal text-slate-500">
              tok
            </span>
          </p>
        </div>
      </div>

      {/* Eligibility Bars */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600">Cacheable Prompt</span>
            <span className="font-mono font-semibold text-navy">
              {workload.cacheablePromptPercentage}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-500 transition-all"
              style={{ width: `${workload.cacheablePromptPercentage}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600">Batch-Eligible</span>
            <span className="font-mono font-semibold text-navy">
              {workload.batchEligiblePercentage}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-500 transition-all"
              style={{ width: `${workload.batchEligiblePercentage}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default WorkloadCard;

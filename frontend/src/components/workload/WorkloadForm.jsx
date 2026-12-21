import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Cpu, Info, Pencil, Plus, X } from "lucide-react";
import {
  CATALOGUE_METADATA,
  getModelById,
  getModelsByProvider,
  getProviderById,
  PROVIDERS,
} from "../../data/modelCatalogue.js";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WORKLOAD_FORM_DEFAULTS,
} from "../../utils/constants.js";
import {
  getFieldAiStatus,
  mapExtractionToFormValues,
} from "../../utils/aiFormMapper.js";
import { workloadSchema } from "../../utils/workloadSchema.js";

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

function AiFieldTag({ status }) {
  if (status === "inferred") {
    return (
      <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-800">
        Inferred
      </span>
    );
  }
  if (status === "missing") {
    return (
      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
        Missing
      </span>
    );
  }
  return null;
}

const inputBaseClass = (hasError) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-200 hover:border-slate-300 focus:border-teal-500 focus:ring-teal-100"
  }`;

function WorkloadForm({
  editingWorkload,
  aiPrefill,
  onSubmitWorkload,
  onCancel,
}) {
  const isEditing = Boolean(editingWorkload);
  const aiMeta = !isEditing ? aiPrefill : null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(workloadSchema),
    mode: "onTouched",
    defaultValues: WORKLOAD_FORM_DEFAULTS,
  });

  const selectedProviderId = watch("provider");
  const selectedModelId = watch("model");

  const availableModels = useMemo(
    () => (selectedProviderId ? getModelsByProvider(selectedProviderId) : []),
    [selectedProviderId]
  );

  const selectedProvider = useMemo(
    () => (selectedProviderId ? getProviderById(selectedProviderId) : null),
    [selectedProviderId]
  );

  const selectedModel = useMemo(
    () => (selectedModelId ? getModelById(selectedModelId) : null),
    [selectedModelId]
  );

  // Sync form values when entering or leaving edit mode
  useEffect(() => {
    if (editingWorkload) {
      reset({
        name: editingWorkload.name,
        provider: editingWorkload.provider,
        model: editingWorkload.model,
        monthlyRequests: editingWorkload.monthlyRequests,
        avgInputTokens: editingWorkload.avgInputTokens,
        avgOutputTokens: editingWorkload.avgOutputTokens,
        taskType: editingWorkload.taskType,
        qualityRequirement: editingWorkload.qualityRequirement,
        cacheablePromptPercentage: editingWorkload.cacheablePromptPercentage,
        batchEligiblePercentage: editingWorkload.batchEligiblePercentage,
      });
    } else if (aiPrefill?.data) {
      reset(mapExtractionToFormValues(aiPrefill.data));
    } else {
      reset(WORKLOAD_FORM_DEFAULTS);
    }
  }, [editingWorkload, aiPrefill?.requestId, aiPrefill?.data, reset]);

  const handleProviderChange = (event) => {
    const nextProviderId = event.target.value;
    const currentModel = selectedModelId ? getModelById(selectedModelId) : null;
    if (!currentModel || currentModel.providerId !== nextProviderId) {
      setValue("model", "", { shouldValidate: false, shouldDirty: true });
    }
  };

  const onValidSubmit = (values) => {
    onSubmitWorkload(values);
    if (!isEditing) {
      reset(WORKLOAD_FORM_DEFAULTS);
    }
  };

  const handleCancelClick = () => {
    reset(WORKLOAD_FORM_DEFAULTS);
    onCancel?.();
  };

  const providerField = register("provider");

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit)}
      noValidate
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                isEditing
                  ? "bg-violet-50 text-violet-700"
                  : "bg-teal-50 text-teal-700"
              }`}
            >
              {isEditing ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </span>
            <h2 className="text-lg font-bold tracking-tight text-navy">
              {isEditing
                ? "Edit Workload"
                : aiMeta
                  ? "Review & Add Workload"
                  : "Add a Workload"}
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {isEditing
              ? `Updating "${editingWorkload.name}". Save changes or cancel to return.`
              : aiMeta
                ? "Fields extracted by Gemini are pre-filled below. Correct any field, fill missing required items, and click Add Workload to save."
                : "Describe one AI feature or API workflow manually. Fields marked * are required."}
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={handleCancelClick}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
            Cancel Edit
          </button>
        )}
      </div>

      <div className="mt-6 space-y-6">
        {/* Workload Identity */}
        <div>
          <label
            htmlFor="workload-name"
            className="flex items-center text-sm font-semibold text-navy"
          >
            <span>
              Workload Name <span className="text-rose-500">*</span>
            </span>
            <AiFieldTag status={getFieldAiStatus("name", aiMeta)} />
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            A clear name for the AI feature or endpoint (e.g., Support Chat Bot).
          </p>
          <input
            id="workload-name"
            type="text"
            placeholder="e.g., Customer Support Assistant"
            aria-invalid={Boolean(errors.name)}
            className={`mt-2 ${inputBaseClass(Boolean(errors.name))}`}
            {...register("name")}
          />
          <FieldError message={errors.name?.message} />
        </div>

        {/* Provider & Model Selection */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="workload-provider"
              className="flex items-center text-sm font-semibold text-navy"
            >
              <span>
                Provider <span className="text-rose-500">*</span>
              </span>
              <AiFieldTag status={getFieldAiStatus("provider", aiMeta)} />
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Select from the initial supported-model catalogue.
            </p>
            <select
              id="workload-provider"
              aria-invalid={Boolean(errors.provider)}
              className={`mt-2 ${inputBaseClass(Boolean(errors.provider))}`}
              {...providerField}
              onChange={(event) => {
                providerField.onChange(event);
                handleProviderChange(event);
              }}
            >
              <option value="">Select provider...</option>
              {PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.provider?.message} />
          </div>

          <div>
            <label
              htmlFor="workload-model"
              className="flex items-center text-sm font-semibold text-navy"
            >
              <span>
                Model <span className="text-rose-500">*</span>
              </span>
              <AiFieldTag status={getFieldAiStatus("model", aiMeta)} />
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              {selectedProvider
                ? `Showing ${availableModels.length} models from ${selectedProvider.name}.`
                : "Choose a provider first to filter models."}
            </p>
            <select
              id="workload-model"
              disabled={!selectedProviderId}
              aria-invalid={Boolean(errors.model)}
              className={`mt-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${inputBaseClass(
                Boolean(errors.model)
              )}`}
              {...register("model")}
              value={selectedModelId || ""}
            >
              <option value="">
                {selectedProviderId
                  ? "Select model..."
                  : "Select a provider first"}
              </option>
              {availableModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label} ({model.category})
                </option>
              ))}
            </select>
            <FieldError message={errors.model?.message} />
          </div>
        </div>

        {/* Selected Model Information Panel */}
        {selectedModel && selectedProvider && (
          <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy">
                <Cpu className="h-4 w-4 text-teal-700" />
                <span>{selectedModel.label}</span>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-teal-800 ring-1 ring-inset ring-teal-200">
                {selectedModel.category} · {selectedModel.contextWindow}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {selectedModel.summary}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-teal-100/80 pt-2.5 text-[11px]">
              <span className="font-mono text-slate-700">
                ID: {selectedModel.id}
              </span>
              <span className="text-slate-500">{selectedProvider.apiStyle}</span>
            </div>
          </div>
        )}

        {/* Volume & Token Metrics */}
        <div>
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Traffic &amp; Token Profile
          </h3>
          <div className="mt-3 grid gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="workload-requests"
                className="flex flex-wrap items-center text-sm font-semibold text-navy"
              >
                <span>
                  Monthly Requests <span className="text-rose-500">*</span>
                </span>
                <AiFieldTag
                  status={getFieldAiStatus("monthlyRequests", aiMeta)}
                />
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Whole number greater than 0.
              </p>
              <input
                id="workload-requests"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="e.g., 50000"
                aria-invalid={Boolean(errors.monthlyRequests)}
                className={`mt-2 ${inputBaseClass(
                  Boolean(errors.monthlyRequests)
                )}`}
                {...register("monthlyRequests")}
              />
              <FieldError message={errors.monthlyRequests?.message} />
            </div>

            <div>
              <label
                htmlFor="workload-input-tokens"
                className="flex flex-wrap items-center text-sm font-semibold text-navy"
              >
                <span>
                  Avg Input Tokens <span className="text-rose-500">*</span>
                </span>
                <AiFieldTag
                  status={getFieldAiStatus("avgInputTokens", aiMeta)}
                />
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Per request (0 or higher).
              </p>
              <input
                id="workload-input-tokens"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                placeholder="e.g., 1200"
                aria-invalid={Boolean(errors.avgInputTokens)}
                className={`mt-2 ${inputBaseClass(
                  Boolean(errors.avgInputTokens)
                )}`}
                {...register("avgInputTokens")}
              />
              <FieldError message={errors.avgInputTokens?.message} />
            </div>

            <div>
              <label
                htmlFor="workload-output-tokens"
                className="flex flex-wrap items-center text-sm font-semibold text-navy"
              >
                <span>
                  Avg Output Tokens <span className="text-rose-500">*</span>
                </span>
                <AiFieldTag
                  status={getFieldAiStatus("avgOutputTokens", aiMeta)}
                />
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Per request (0 or higher).
              </p>
              <input
                id="workload-output-tokens"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                placeholder="e.g., 350"
                aria-invalid={Boolean(errors.avgOutputTokens)}
                className={`mt-2 ${inputBaseClass(
                  Boolean(errors.avgOutputTokens)
                )}`}
                {...register("avgOutputTokens")}
              />
              <FieldError message={errors.avgOutputTokens?.message} />
            </div>
          </div>
        </div>

        {/* Task Type & Quality Requirement */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="workload-task-type"
              className="flex items-center text-sm font-semibold text-navy"
            >
              <span>
                Task Type <span className="text-rose-500">*</span>
              </span>
              <AiFieldTag status={getFieldAiStatus("taskType", aiMeta)} />
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Primary job this LLM call performs.
            </p>
            <select
              id="workload-task-type"
              aria-invalid={Boolean(errors.taskType)}
              className={`mt-2 ${inputBaseClass(Boolean(errors.taskType))}`}
              {...register("taskType")}
            >
              <option value="">Select task type...</option>
              {TASK_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <FieldError message={errors.taskType?.message} />
          </div>

          <div>
            <label
              htmlFor="workload-quality"
              className="flex items-center text-sm font-semibold text-navy"
            >
              <span>
                Quality Requirement <span className="text-rose-500">*</span>
              </span>
              <AiFieldTag
                status={getFieldAiStatus("qualityRequirement", aiMeta)}
              />
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Minimum output reliability expected.
            </p>
            <select
              id="workload-quality"
              aria-invalid={Boolean(errors.qualityRequirement)}
              className={`mt-2 ${inputBaseClass(
                Boolean(errors.qualityRequirement)
              )}`}
              {...register("qualityRequirement")}
            >
              <option value="">Select quality tier...</option>
              {QUALITY_REQUIREMENTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <FieldError message={errors.qualityRequirement?.message} />
          </div>
        </div>

        {/* Optimization Eligibility Percentages */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Optimization Eligibility
            </h3>
            <span className="text-[11px] text-slate-500">
              Enter 0–100% (manual form defaults to 0%)
            </span>
          </div>

          <div className="mt-3 grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="workload-cacheable"
                className="flex flex-wrap items-center text-sm font-semibold text-navy"
              >
                <span>Cacheable Prompt (%)</span>
                <AiFieldTag
                  status={getFieldAiStatus("cacheablePromptPercentage", aiMeta)}
                />
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Share of input prompt reused across requests (0–100).
              </p>
              <input
                id="workload-cacheable"
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                step="any"
                placeholder="0"
                aria-invalid={Boolean(errors.cacheablePromptPercentage)}
                className={`mt-2 ${inputBaseClass(
                  Boolean(errors.cacheablePromptPercentage)
                )}`}
                {...register("cacheablePromptPercentage")}
              />
              <FieldError message={errors.cacheablePromptPercentage?.message} />
            </div>

            <div>
              <label
                htmlFor="workload-batch"
                className="flex flex-wrap items-center text-sm font-semibold text-navy"
              >
                <span>Batch-Eligible (%)</span>
                <AiFieldTag
                  status={getFieldAiStatus("batchEligiblePercentage", aiMeta)}
                />
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Share of requests that can run asynchronously (0–100).
              </p>
              <input
                id="workload-batch"
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                step="any"
                placeholder="0"
                aria-invalid={Boolean(errors.batchEligiblePercentage)}
                className={`mt-2 ${inputBaseClass(
                  Boolean(errors.batchEligiblePercentage)
                )}`}
                {...register("batchEligiblePercentage")}
              />
              <FieldError message={errors.batchEligiblePercentage?.message} />
            </div>
          </div>
        </div>

        {/* Initial Catalogue Note */}
        <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>{CATALOGUE_METADATA.note}</span>
        </div>

        {/* Form Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={handleCancelClick}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {isEditing ? "Cancel" : "Reset Form"}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isEditing ? (
              <>
                <Pencil className="h-4 w-4" />
                Save Changes
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add Workload
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

export default WorkloadForm;

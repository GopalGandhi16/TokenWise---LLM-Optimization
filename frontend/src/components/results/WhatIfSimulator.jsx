import { AlertTriangle, RotateCcw, SlidersHorizontal } from "lucide-react";

const clampPct = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.min(100, Math.max(0, Math.round(num)));
};

function SliderRow({
  id,
  label,
  value,
  onChange,
  description,
  badge,
  accentClass = "accent-teal-600",
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="text-sm font-semibold text-navy">
            {label}
          </label>
          {badge && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              {badge}
            </span>
          )}
        </div>
        <span className="rounded-md bg-white px-2.5 py-0.5 font-mono text-sm font-bold text-navy ring-1 ring-slate-200">
          {value}%
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      <div className="mt-3 flex items-center gap-3">
        <span className="font-mono text-[10px] text-slate-400">0%</span>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => onChange(clampPct(e.target.value))}
          className={`h-2 w-full cursor-pointer rounded-lg bg-slate-200 ${accentClass}`}
        />
        <span className="font-mono text-[10px] text-slate-400">100%</span>
      </div>
    </div>
  );
}

function WhatIfSimulator({
  values,
  isActive,
  isUpdating,
  onChange,
  onReset,
}) {
  const updateField = (key, nextValue) => {
    onChange({
      ...values,
      [key]: clampPct(nextValue),
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold tracking-tight text-navy">
              What-If Simulator
            </h2>
            {isActive && (
              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-800">
                Simulated Scenario Active
              </span>
            )}
            {isUpdating && (
              <span className="text-[11px] font-medium text-teal-700">
                Recalculating via backend engine…
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Adjust sliders to re-run the exact same deterministic backend
            calculation engine (<code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">POST /api/v1/calculate</code>).
            No client-side approximations are used.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Defaults
        </button>
      </div>

      {isActive && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-3.5 py-2.5 text-xs text-violet-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
          <p>
            <strong>Simulated results shown:</strong> Values above reflect your
            hypothetical slider overrides rather than your saved workload
            baseline settings.
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <SliderRow
          id="sim-routing"
          label="Model Routing Percentage"
          value={values.modelRoutingPercentage}
          onChange={(val) => updateField("modelRoutingPercentage", val)}
          description="Share of REMAINING un-downgraded traffic routed to a lower-cost verified model (0–100%)."
          accentClass="accent-teal-600"
        />

        <SliderRow
          id="sim-caching"
          label="Cacheable Prompt Percentage"
          value={values.cacheablePromptPercentage}
          onChange={(val) => updateField("cacheablePromptPercentage", val)}
          description="Share of repeated INPUT tokens eligible for official cached-input pricing (output tokens never cached)."
          accentClass="accent-teal-600"
        />

        <SliderRow
          id="sim-batch"
          label="Batch-Eligible Percentage"
          value={values.batchEligiblePercentage}
          onChange={(val) => updateField("batchEligiblePercentage", val)}
          description="Share of async requests eligible for official Batch API pricing (applied to uncached input & output only)."
          accentClass="accent-violet-600"
        />

        <SliderRow
          id="sim-committed"
          label="Meterline Committed-Capacity Discount"
          badge="Product Assumption Only"
          value={values.committedDiscountPercentage}
          onChange={(val) => updateField("committedDiscountPercentage", val)}
          description="Configurable hypothetical discount applied to remaining spend (default 20%). NOT an official provider discount."
          accentClass="accent-amber-500"
        />
      </div>
    </section>
  );
}

export default WhatIfSimulator;

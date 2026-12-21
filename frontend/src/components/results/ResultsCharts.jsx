import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "../../services/calculateService.js";

const SHORT_STEP_LABELS = {
  model_downgrade: "Downgrade",
  prompt_caching: "Caching",
  batch_pricing: "Batch API",
  smart_model_routing: "Routing",
  committed_capacity_discount: "Committed*",
};

function CostComparisonTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-navy">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-1 flex items-center gap-2 text-slate-600">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span>{entry.name}:</span>
          <span className="font-mono font-semibold text-navy">
            {formatUsd(entry.value, currency)}
          </span>
        </p>
      ))}
    </div>
  );
}

function WaterfallTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-navy">{row.fullName}</p>
      {row.type === "step" ? (
        <div className="mt-1.5 space-y-1 text-slate-600">
          <p>
            Before:{" "}
            <span className="font-mono font-semibold text-navy">
              {formatUsd(row.costBefore, currency)}
            </span>
          </p>
          <p className="text-emerald-700">
            Incremental Savings:{" "}
            <span className="font-mono font-semibold">
              −{formatUsd(row.savings, currency)}
            </span>
          </p>
          <p>
            After:{" "}
            <span className="font-mono font-semibold text-navy">
              {formatUsd(row.costAfter, currency)}
            </span>
          </p>
        </div>
      ) : (
        <p className="mt-1 font-mono font-semibold text-navy">
          {formatUsd(row.displayValue, currency)}
        </p>
      )}
    </div>
  );
}

function ResultsCharts({ results }) {
  const {
    currency,
    originalMonthlyCost,
    technicalMonthlyCost,
    finalMonthlyCost,
    optimizationSteps,
    workloads,
  } = results;

  // 1. Cost Comparison data
  const comparisonData = [
    {
      name: "Original",
      cost: originalMonthlyCost,
      fill: "#0f172a",
    },
    {
      name: "Technical Opt.",
      cost: technicalMonthlyCost,
      fill: "#0d9488",
    },
    {
      name: "Final (Assumed*)",
      cost: finalMonthlyCost,
      fill: "#7c3aed",
    },
  ];

  // 2. Waterfall data (invisible base + delta bar)
  const waterfallData = [
    {
      name: "Baseline",
      fullName: "Original Baseline Cost",
      type: "total",
      offset: 0,
      value: originalMonthlyCost,
      displayValue: originalMonthlyCost,
      color: "#0f172a",
    },
    ...optimizationSteps.map((step) => ({
      name: SHORT_STEP_LABELS[step.strategy] || step.strategy,
      fullName: step.label,
      type: "step",
      offset: step.costAfter,
      value: step.savings,
      costBefore: step.costBefore,
      savings: step.savings,
      costAfter: step.costAfter,
      color: step.isAssumedScenario ? "#7c3aed" : "#10b981",
    })),
    {
      name: "Final",
      fullName: "Final Monthly Cost",
      type: "total",
      offset: 0,
      value: finalMonthlyCost,
      displayValue: finalMonthlyCost,
      color: "#0d9488",
    },
  ];

  // 3. Workload-wise breakdown data
  const workloadChartData = workloads.map((w) => ({
    name: w.name.length > 18 ? `${w.name.slice(0, 17)}…` : w.name,
    Original: w.originalMonthlyCost,
    Optimized: w.finalMonthlyCost,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Optimization Waterfall */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-tight text-navy">
              Optimization Waterfall
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Sequential incremental savings against remaining cost (zero
              double-counting). *Committed-capacity discount is a product
              assumption scenario.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={waterfallData}
                margin={{ top: 10, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}`}
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip content={<WaterfallTooltip currency={currency} />} />
                <Bar dataKey="offset" stackId="wf" fill="transparent" isAnimationActive={false} />
                <Bar dataKey="value" stackId="wf" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {waterfallData.map((entry, idx) => (
                    <Cell key={`wf-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Cost Comparison */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-tight text-navy">
              Cost Comparison
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Original spend vs technical optimizations vs final assumed
              scenario.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                margin={{ top: 10, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}`}
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip content={<CostComparisonTooltip currency={currency} />} />
                <Bar dataKey="cost" name="Monthly Cost" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                  {comparisonData.map((entry, idx) => (
                    <Cell key={`cmp-${idx}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Workload-wise Spending Breakdown */}
      {workloadChartData.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-tight text-navy">
              Workload-Wise Spending Breakdown
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Monthly baseline vs optimized cost for each supported workload.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={workloadChartData}
                margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}`}
                  tick={{ fill: "#475569", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip content={<CostComparisonTooltip currency={currency} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="Original"
                  fill="#0f172a"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="Optimized"
                  fill="#0d9488"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}

export default ResultsCharts;

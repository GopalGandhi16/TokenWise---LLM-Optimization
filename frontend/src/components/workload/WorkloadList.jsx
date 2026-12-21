import { Layers, Trash2 } from "lucide-react";
import WorkloadCard from "./WorkloadCard.jsx";

function WorkloadList({
  workloads,
  editingId,
  onEdit,
  onDelete,
  onRequestClearAll,
}) {
  const count = workloads.length;

  return (
    <section aria-label="Saved workloads">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-tight text-navy">
            Your Workloads
          </h2>
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 font-mono text-xs font-semibold text-navy">
            {count}
          </span>
        </div>

        {count > 0 && (
          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        )}
      </div>

      {count === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Layers className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-navy">
            No workloads added yet
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-slate-600">
            Use the form to add your first LLM workload—such as support chat,
            document summarization, or code generation. Saved entries appear
            here and persist in your browser.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {workloads.map((workload) => (
            <WorkloadCard
              key={workload.id}
              workload={workload}
              isEditing={editingId === workload.id}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default WorkloadList;

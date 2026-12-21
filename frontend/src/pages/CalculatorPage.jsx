import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BarChart3, Database, Info } from "lucide-react";
import ConfirmDialog from "../components/common/ConfirmDialog.jsx";
import FeedbackBanner from "../components/common/FeedbackBanner.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import AiWorkloadAssistant from "../components/workload/AiWorkloadAssistant.jsx";
import WorkloadForm from "../components/workload/WorkloadForm.jsx";
import WorkloadList from "../components/workload/WorkloadList.jsx";
import { MODELS, PROVIDERS } from "../data/modelCatalogue.js";
import { useWorkloads } from "../hooks/useWorkloads.js";

function CalculatorPage() {
  const {
    workloads,
    count,
    storageWarning,
    dismissStorageWarning,
    addWorkload,
    updateWorkload,
    deleteWorkload,
    clearAllWorkloads,
  } = useWorkloads();

  const [editingWorkload, setEditingWorkload] = useState(null);
  const [aiPrefill, setAiPrefill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (variant, title, message) => {
    setFeedback({ variant, title, message });
  };

  const handleAiExtracted = (result) => {
    setEditingWorkload(null);
    setAiPrefill(result);
    showFeedback(
      "info",
      "AI extraction ready for review",
      result.missingFields.length > 0
        ? `Please review extracted fields and fill ${result.missingFields.length} missing field(s) before saving.`
        : "All fields were extracted. Please double-check them before clicking Add Workload."
    );
  };

  const handleFormSubmit = (values) => {
    if (editingWorkload) {
      updateWorkload(editingWorkload.id, values);
      showFeedback(
        "success",
        "Workload updated",
        `"${values.name.trim()}" has been updated and saved locally.`
      );
      setEditingWorkload(null);
    } else {
      addWorkload(values);
      showFeedback(
        "success",
        "Workload added",
        `"${values.name.trim()}" has been saved to your local browser storage.`
      );
      setAiPrefill(null);
    }
  };

  const handleEdit = (workload) => {
    setAiPrefill(null);
    setEditingWorkload(workload);
    setFeedback(null);
    const formSection = document.getElementById("workload-form-section");
    if (formSection) {
      formSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCancelEdit = () => {
    setEditingWorkload(null);
    setAiPrefill(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const removedName = deleteTarget.name;
    deleteWorkload(deleteTarget.id);

    if (editingWorkload?.id === deleteTarget.id) {
      setEditingWorkload(null);
    }

    setDeleteTarget(null);
    showFeedback(
      "info",
      "Workload deleted",
      `"${removedName}" was removed from your saved workloads.`
    );
  };

  const handleConfirmClearAll = () => {
    clearAllWorkloads();
    setEditingWorkload(null);
    setAiPrefill(null);
    setConfirmClearOpen(false);
    showFeedback(
      "info",
      "All workloads cleared",
      "Your saved local workload list has been reset."
    );
  };

  return (
    <div className="bg-slate-50 pb-20">
      {/* Page Header */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>

          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label="AI-Assisted Entry" variant="violet" />
                <StatusBadge
                  label={`${PROVIDERS.length} Providers · ${MODELS.length} Models`}
                  variant="slate"
                />
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                Workload Calculator
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Describe an AI workload in plain English to pre-fill fields with
                Gemini, or enter and edit workloads manually below. Then view
                verified costs, optimization waterfalls, and What-If simulations.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/70">
                  <Database className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Saved Workloads
                  </p>
                  <p className="font-mono text-lg leading-tight font-bold text-navy">
                    {count}
                  </p>
                </div>
              </div>

              <Link
                to="/results"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700"
              >
                <BarChart3 className="h-4 w-4" />
                Calculate Costs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Notifications */}
        <div className="space-y-3">
          {storageWarning && (
            <FeedbackBanner
              variant="warning"
              title="Local Storage Notice"
              message={storageWarning}
              onDismiss={dismissStorageWarning}
            />
          )}

          {feedback && (
            <FeedbackBanner
              variant={feedback.variant}
              title={feedback.title}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>
              <strong className="font-semibold text-navy">
                Browser-only persistence:
              </strong>{" "}
              Workloads are saved automatically in your browser&apos;s{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                localStorage
              </code>
              . Do not submit sensitive personal information, customer data, or
              API keys. Cloud sync with MongoDB Atlas arrives in a later sprint.
            </p>
          </div>
        </div>

        {/* Natural-Language AI Workload Assistant */}
        <AiWorkloadAssistant
          onExtracted={handleAiExtracted}
          lastResult={aiPrefill}
          onClearResult={() => setAiPrefill(null)}
        />

        {/* Workspace Grid */}
        <div
          id="workload-form-section"
          className="grid scroll-mt-20 gap-8 lg:grid-cols-12 lg:items-start"
        >
          <div className="lg:col-span-7">
            <WorkloadForm
              editingWorkload={editingWorkload}
              aiPrefill={aiPrefill}
              onSubmitWorkload={handleFormSubmit}
              onCancel={handleCancelEdit}
            />
          </div>

          <div className="lg:col-span-5">
            <WorkloadList
              workloads={workloads}
              editingId={editingWorkload?.id || null}
              onEdit={handleEdit}
              onDelete={(workload) => setDeleteTarget(workload)}
              onRequestClearAll={() => setConfirmClearOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Delete Single Workload Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete workload?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.name}" from your saved workloads in this browser.`
            : ""
        }
        confirmLabel="Delete Workload"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Clear All Confirmation */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all saved workloads?"
        description={`This will permanently delete all ${count} saved workload${
          count === 1 ? "" : "s"
        } from local storage in this browser.`}
        confirmLabel="Clear All"
        variant="danger"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}

export default CalculatorPage;

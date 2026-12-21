import { Link } from "react-router-dom";
import { ArrowLeft, Calculator } from "lucide-react";

function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="rounded-full bg-violet-50 px-3 py-1 font-mono text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">
        404
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The page you visited does not exist. Head back to the overview or open
        the workload calculator.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          to="/calculator"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-slate-50"
        >
          <Calculator className="h-4 w-4" />
          Open Calculator
        </Link>
      </div>
    </section>
  );
}

export default NotFoundPage;

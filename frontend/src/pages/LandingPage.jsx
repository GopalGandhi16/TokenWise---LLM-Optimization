import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Layers,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import ApiStatusCard from "../components/common/ApiStatusCard.jsx";
import FaqAccordion from "../components/common/FaqAccordion.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import { MODELS, PROVIDERS } from "../data/modelCatalogue.js";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Inventory your LLM workloads",
    description:
      "Add each AI feature separately—support chat, summarization, code review, or extraction—with its request volume and average token profile.",
  },
  {
    step: "02",
    title: "Specify provider, model & constraints",
    description:
      "Select from our initial catalogue of providers and verified model IDs, then define task type and quality requirements so nothing is guessed.",
  },
  {
    step: "03",
    title: "Flag caching & batch eligibility",
    description:
      "Record what share of prompts can be cached and which jobs can run asynchronously—inputs that will power cost analysis in upcoming sprints.",
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Structured multi-workload tracking",
    description:
      "Manage every AI endpoint in one clean workspace instead of lumping unrelated traffic into a single spreadsheet row.",
    accent: "bg-teal-50 text-teal-700",
  },
  {
    icon: Cpu,
    title: "Verified provider & model catalogue",
    description:
      `Browse ${PROVIDERS.length} provider categories and ${MODELS.length} real API model identifiers organized cleanly without hardcoded pricing assumptions.`,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: ShieldCheck,
    title: "Strict inline input validation",
    description:
      "Powered by React Hook Form and Zod to catch missing fields, negative tokens, mismatched models, and out-of-range percentages immediately.",
    accent: "bg-violet-50 text-violet-700",
  },
  {
    icon: Database,
    title: "Resilient local persistence",
    description:
      "Workloads save automatically to your browser's localStorage with corruption recovery and one-click reset. Cloud persistence comes in a later sprint.",
    accent: "bg-slate-100 text-slate-700",
  },
];

const CAPABILITIES = [
  {
    icon: SlidersHorizontal,
    title: "Quality-aware model selection",
    description:
      "Capturing task type and quality requirements up front ensures future optimization recommendations never downgrade mission-critical endpoints blindly.",
    status: "Inputs captured now",
  },
  {
    icon: Repeat,
    title: "Prompt caching readiness",
    description:
      "Repeated system prompts, few-shot examples, and shared context windows can often be cached. Record your cacheable prompt share per workload.",
    status: "Inputs captured now",
  },
  {
    icon: Clock,
    title: "Batch processing eligibility",
    description:
      "Non-real-time jobs such as nightly digests or bulk classification can be marked for asynchronous batch execution once pricing engines arrive.",
    status: "Inputs captured now",
  },
  {
    icon: Sparkles,
    title: "Cost & optimization engine",
    description:
      "Token cost calculations, provider pricing tables, and optimization comparisons are scheduled for upcoming sprints on top of this structured workload model.",
    status: "Planned next",
  },
];

const FAQ_ITEMS = [
  {
    question: "Does TokenWise calculate API costs or savings right now?",
    answer:
      "Not yet. Sprint 2 focuses strictly on capturing accurate, validated workload definitions and managing multiple workloads. Pricing tables, cost calculations, and optimization recommendations will be added in upcoming sprints without inventing numbers today.",
  },
  {
    question: "Where are my workloads stored?",
    answer:
      "Your workload entries are stored locally in your browser via localStorage so they stay available when you refresh the page. No workload data is sent to a database or third-party service in Sprint 2.",
  },
  {
    question: "Why does the catalogue separate model metadata from pricing?",
    answer:
      "LLM API pricing changes frequently and varies across regions, tiers, and hosting providers. Keeping model identifiers and metadata separate from pricing records makes updates clean and reliable when the pricing layer is introduced in Sprint 4.",
  },
  {
    question: "Which LLM providers are included in the initial catalogue?",
    answer:
      "The initial supported-model list includes OpenAI, Anthropic, Google, Mistral, Meta, and DeepSeek—covering 22 verified model identifiers across flagship, balanced, reasoning, code, and lightweight tiers.",
  },
  {
    question: "Is my data or API key required to use the workload calculator?",
    answer:
      "No API keys, account signup, or personal information are required. Only operational workload metrics (such as request counts and average token sizes) are entered.",
  },
];

function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-500/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-teal-100/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-0 h-80 w-80 rounded-full bg-violet-100/40 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Structured LLM Workload Planning
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
                Bring clarity to your{" "}
                <span className="text-teal-700">LLM API workloads</span> before
                optimizing spend.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                TokenWise helps engineering teams document every AI feature—its
                provider, model, token volume, quality bar, caching potential,
                and batch eligibility—in one validated workspace built for
                accurate cost optimization.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/calculator"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700"
                >
                  Analyze AI Spending
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-navy transition hover:border-slate-300 hover:bg-slate-50"
                >
                  How it works
                </a>
              </div>

              <p className="mt-5 text-xs text-slate-500">
                No signup required · Validated client-side workspace · Local
                browser persistence
              </p>
            </div>

            {/* Clean Architectural Preview Card (no fake stats or charts) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                      Workload Schema
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-navy">
                      What you define per AI feature
                    </p>
                  </div>
                  <StatusBadge label="Validated" variant="emerald" />
                </div>

                <ul className="mt-5 space-y-3">
                  {[
                    ["Provider & Model", "6 providers · 22 model IDs"],
                    ["Traffic Volume", "Monthly request count"],
                    ["Token Profile", "Avg input & output tokens"],
                    ["Constraints", "Task type & quality tier"],
                    ["Optimization Inputs", "Cacheable & batch %"],
                  ].map(([label, detail]) => (
                    <li
                      key={label}
                      className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2 font-medium text-navy">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                        {label}
                      </span>
                      <span className="text-right font-mono text-[11px] text-slate-500">
                        {detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            How It Works
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            From scattered AI endpoints to a clean inventory
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Reliable cost analysis starts with clean inputs. Three focused steps
            get every LLM workload structured and ready.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
            >
              <span className="font-mono text-xs font-semibold text-teal-700">
                STEP {item.step}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-navy">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Product Features */}
      <section
        id="features"
        className="border-y border-slate-200/80 bg-white py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
                Product Features
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                Built for accuracy, not guesswork
              </h2>
            </div>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition hover:text-teal-800"
            >
              Open Workload Calculator
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition hover:border-slate-300 hover:bg-white hover:shadow-sm"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${feature.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-navy">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Optimization Capabilities Overview */}
      <section
        id="capabilities"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Optimization Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Designed around real LLM optimization levers
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every workload captures the metadata required for transparent
            optimization—without making premature savings claims.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            const isPlanned = cap.status === "Planned next";

            return (
              <div
                key={cap.title}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-navy">
                    <Icon className="h-5 w-5" />
                  </div>
                  <StatusBadge
                    label={cap.status}
                    variant={isPlanned ? "violet" : "emerald"}
                  />
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy">
                  {cap.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Supported Providers Strip */}
        <div className="mt-10 rounded-2xl border border-slate-200/80 bg-white px-6 py-5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Initial Supported Provider Catalogue ({PROVIDERS.length} providers ·{" "}
            {MODELS.length} verified model IDs)
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {PROVIDERS.map((provider) => (
              <span
                key={provider.id}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy"
              >
                {provider.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="border-t border-slate-200/80 bg-white py-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
              FAQ
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-10">
            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="border-t border-slate-200/80 bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-navy">
                Ready to structure your AI workloads?
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Add your providers, models, token counts, and eligibility rules
                in minutes. Your entries stay saved locally in your browser.
              </p>
            </div>
            <Link
              to="/calculator"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700"
            >
              Analyze AI Spending
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Preserved Sprint 1 Live Backend Health Check */}
      <section
        id="status"
        className="border-t border-slate-200/80 bg-slate-50 pb-16 pt-4"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Platform Status (Sprint 1 Health Check)
            </p>
          </div>
          <ApiStatusCard />
        </div>
      </section>
    </div>
  );
}

export default LandingPage;

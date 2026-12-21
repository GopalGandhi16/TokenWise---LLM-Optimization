import { Link } from "react-router-dom";
import BrandLogo from "../common/BrandLogo.jsx";
import { APP_NAME, APP_TAGLINE } from "../../utils/constants.js";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Link to="/" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              {APP_TAGLINE}. Structure your LLM workloads clearly across
              providers, models, token volumes, and quality requirements.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-navy uppercase">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/" className="transition hover:text-teal-700">
                  Overview
                </Link>
              </li>
              <li>
                <Link to="/calculator" className="transition hover:text-teal-700">
                  Workload Calculator
                </Link>
              </li>
              <li>
                <Link to="/#capabilities" className="transition hover:text-teal-700">
                  Optimization Capabilities
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-navy uppercase">
              Resources
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/#how-it-works" className="transition hover:text-teal-700">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/#features" className="transition hover:text-teal-700">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="transition hover:text-teal-700">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {APP_NAME}. All rights reserved.
          </p>
          <p>
            Sprint 2 — UI &amp; Workload Management. Pricing and cost engines
            arrive in upcoming sprints.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

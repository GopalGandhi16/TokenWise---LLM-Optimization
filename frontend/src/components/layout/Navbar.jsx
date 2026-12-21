import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import BrandLogo from "../common/BrandLogo.jsx";

const SECTION_LINKS = [
  { label: "How It Works", hash: "#how-it-works" },
  { label: "Features", hash: "#features" },
  { label: "Capabilities", hash: "#capabilities" },
  { label: "FAQ", hash: "#faq" },
];

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" onClick={closeMobile} aria-label="TokenWise Home">
          <BrandLogo showTagline />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {SECTION_LINKS.map((item) =>
            isHome ? (
              <a
                key={item.hash}
                href={item.hash}
                className="text-sm font-medium text-slate-600 transition hover:text-navy"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                className="text-sm font-medium text-slate-600 transition hover:text-navy"
              >
                {item.label}
              </Link>
            )
          )}

          <NavLink
            to="/calculator"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? "text-teal-700"
                  : "text-slate-600 hover:text-navy"
              }`
            }
          >
            Workload Calculator
          </NavLink>

          <NavLink
            to="/results"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? "text-teal-700"
                  : "text-slate-600 hover:text-navy"
              }`
            }
          >
            Cost Results
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/calculator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Analyze AI Spending
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) =>
              isHome ? (
                <a
                  key={item.hash}
                  href={item.hash}
                  onClick={closeMobile}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-navy"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.hash}
                  to={`/${item.hash}`}
                  onClick={closeMobile}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-navy"
                >
                  {item.label}
                </Link>
              )
            )}

            <NavLink
              to="/calculator"
              onClick={closeMobile}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-50 hover:text-navy"
                }`
              }
            >
              Workload Calculator
            </NavLink>

            <NavLink
              to="/results"
              onClick={closeMobile}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-50 hover:text-navy"
                }`
              }
            >
              Cost Results
            </NavLink>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <Link
                to="/calculator"
                onClick={closeMobile}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Analyze AI Spending
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;

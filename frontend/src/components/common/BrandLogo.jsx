import { APP_NAME } from "../../utils/constants.js";

function BrandLogo({ showTagline = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 shadow-sm shadow-teal-600/20">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M4 7.5L12 3L20 7.5V16.5L12 21L4 16.5V7.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9 12L11.2 14.2L15.5 9.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <span className="font-display text-lg font-bold tracking-tight text-navy">
          {APP_NAME}
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-slate-500">
            LLM Cost Optimization
          </span>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;

/**
 * TokenWise — Responsive HTML & Plain-Text Email Template for Cost Reports
 *
 * All dynamic values are HTML-escaped to prevent injection.
 */

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const formatUsd = (amount, currency = "USD") => {
  const safe = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: safe > 0 && safe < 0.01 ? 6 : 2,
  }).format(safe);
};

export const buildReportEmail = ({ report, publicReportUrl }) => {
  const currency = report.currency || "USD";
  const originalCost = formatUsd(report.originalMonthlyCost, currency);
  const optimizedCost = formatUsd(report.finalMonthlyCost, currency);
  const totalSavings = formatUsd(report.totalSavings, currency);
  const technicalSavings = formatUsd(report.technicalSavings, currency);
  const savingsPct = `${(Number(report.savingsPercentage) || 0).toFixed(1)}%`;
  const score = report.efficiencyScore?.score;
  const safeUrl = escapeHtml(publicReportUrl);
  const safeReportId = escapeHtml(report.reportId);
  const workloadLabel =
    report.supportedWorkloadCount === 1
      ? "1 supported workload"
      : `${report.supportedWorkloadCount} supported workloads`;

  const subject = `Your TokenWise Cost Optimization Report (${savingsPct} est. savings)`;

  const text = [
    "TokenWise — LLM API Cost Optimization Report",
    "",
    `Your report (${report.reportId}) is ready for ${workloadLabel}.`,
    "",
    `Original Monthly Cost: ${originalCost}`,
    `Estimated Optimized Cost: ${optimizedCost}`,
    `Estimated Monthly Savings: ${totalSavings} (${savingsPct})`,
    `Technical Savings (excl. assumed discount): ${technicalSavings}`,
    score !== undefined ? `Efficiency Score (heuristic): ${score}/100` : "",
    "",
    `View your full public report anytime (no login required):`,
    publicReportUrl,
    "",
    "Note: Committed-capacity discount (default 20%) is a configurable product assumption scenario, not an official provider discount. Calculations use TokenWise's deterministic backend engine with verified USD pricing (never AI-generated math).",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f172a;padding:24px 32px;">
              <p style="margin:0;font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">
                Token<span style="color:#2dd4bf;">Wise</span>
              </p>
              <p style="margin:4px 0 0;font-size:12px;color:#94a3b8;">
                Deterministic LLM API Cost Optimization Report
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;color:#0f172a;">
                Your optimization report is ready
              </h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                Here is your saved TokenWise summary for <strong>${escapeHtml(workloadLabel)}</strong> (Report ID: <code style="font-family:monospace;background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px;">${safeReportId}</code>).
              </p>

              <!-- Summary Grid -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;border-collapse:separate;border-spacing:8px;">
                <tr>
                  <td style="width:50%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;">
                    <p style="margin:0;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.04em;">Original Monthly</p>
                    <p style="margin:6px 0 0;font-size:22px;font-weight:700;font-family:monospace;color:#0f172a;">${escapeHtml(originalCost)}</p>
                  </td>
                  <td style="width:50%;background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;padding:16px;">
                    <p style="margin:0;font-size:11px;font-weight:600;color:#0f766e;text-transform:uppercase;letter-spacing:0.04em;">Optimized Monthly</p>
                    <p style="margin:6px 0 0;font-size:22px;font-weight:700;font-family:monospace;color:#0d9488;">${escapeHtml(optimizedCost)}</p>
                  </td>
                </tr>
                <tr>
                  <td style="width:50%;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:16px;">
                    <p style="margin:0;font-size:11px;font-weight:600;color:#047857;text-transform:uppercase;letter-spacing:0.04em;">Estimated Savings</p>
                    <p style="margin:6px 0 0;font-size:20px;font-weight:700;font-family:monospace;color:#059669;">${escapeHtml(totalSavings)} (${escapeHtml(savingsPct)})</p>
                  </td>
                  <td style="width:50%;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:16px;">
                    <p style="margin:0;font-size:11px;font-weight:600;color:#6d28d9;text-transform:uppercase;letter-spacing:0.04em;">Efficiency Score*</p>
                    <p style="margin:6px 0 0;font-size:20px;font-weight:700;font-family:monospace;color:#6d28d9;">${score !== undefined ? `${escapeHtml(score)} / 100` : "N/A"}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#475569;">
                Technical savings excluding assumed committed-capacity discount: <strong>${escapeHtml(technicalSavings)}/month</strong>.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 20px;">
                <tr>
                  <td style="border-radius:10px;background-color:#0d9488;">
                    <a href="${safeUrl}" target="_blank" rel="noreferrer" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
                      Open Full Report &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;word-break:break-all;">
                Direct link: <a href="${safeUrl}" style="color:#0d9488;">${safeUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;">
              <p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#64748b;">
                *All numbers are computed deterministically using verified USD pricing (never Gemini). The Meterline committed-capacity discount is a configurable product assumption scenario, not an official provider discount. The Efficiency Score is an internal TokenWise heuristic.
              </p>
              <p style="margin:0;font-size:11px;color:#94a3b8;">
                You received this email because you requested a copy of your TokenWise report. No login is required to view it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
};

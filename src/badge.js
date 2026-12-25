/**
 * Zero-dependency flat SVG score badge generator for READMEs and dashboards.
 */

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Render a clean flat SVG badge displaying "<label> | <score>/100".
 * @param {number} score
 * @param {{ label?: string }} [opts]
 * @returns {string}
 */
export function renderScoreBadgeSvg(score, opts = {}) {
  const safeScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const label = String(opts.label || "GEO Score").trim() || "GEO Score";
  const value = `${safeScore}/100`;
  const color = safeScore >= 85 ? "#0F766E" : safeScore >= 65 ? "#B45309" : "#B91C1C";

  const leftWidth = Math.max(58, Math.round(label.length * 6.8 + 18));
  const rightWidth = Math.max(54, Math.round(value.length * 6.8 + 16));
  const totalWidth = leftWidth + rightWidth;
  const leftX = (leftWidth / 2).toFixed(1);
  const rightX = (leftWidth + rightWidth / 2).toFixed(1);
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <clipPath id="r"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#161514"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftX}" y="14">${safeLabel}</text>
    <text x="${rightX}" y="14" font-weight="700">${safeValue}</text>
  </g>
</svg>
`;
}

/**
 * Build a Markdown snippet embedding the generated SVG badge.
 * @param {{ score: number, svgPath?: string, repoUrl?: string }} opts
 * @returns {string}
 */
export function buildBadgeMarkdown({
  score,
  svgPath = "./geo-badge.svg",
  repoUrl = "https://github.com/DevBruceWayne/geo-check",
}) {
  const safeScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  return `[![GEO Score ${safeScore}/100](${svgPath})](${repoUrl})`;
}

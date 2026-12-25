export function GET() {
  const body = [
    "# Acme Cloud — Full AI Context",
    "",
    "> Minimal Next.js App Router reference app scoring 100/100 in geo-check.",
    "",
    "## Core Links",
    "- Homepage: https://example.com/",
    "- Sitemap: https://example.com/sitemap.xml",
    "- Agent Card: https://example.com/.well-known/agent-card.json",
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

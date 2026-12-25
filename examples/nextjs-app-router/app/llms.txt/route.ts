export function GET() {
  const body = [
    "# Acme Cloud",
    "",
    "> Minimal Next.js App Router reference app scoring 100/100 in geo-check.",
    "",
    "## Key Pages",
    "- [Home](https://example.com/): Overview and quickstart.",
    "- [Full Context](https://example.com/llms-full.txt): Expanded Markdown docs.",
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

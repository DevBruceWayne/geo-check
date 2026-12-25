export function GET() {
  return Response.json(
    {
      name: "Acme Cloud",
      description: "Minimal Next.js App Router reference app scoring 100/100 in geo-check.",
      url: "https://example.com/",
      version: "1.0.0",
      documentationUrl: "https://example.com/llms.txt",
      skills: [
        {
          id: "site-overview",
          name: "Site Overview",
          description: "Read concise overview from https://example.com/llms.txt",
          tags: ["overview", "documentation"],
        },
      ],
    },
    { headers: { "Cache-Control": "public, max-age=3600" } }
  );
}

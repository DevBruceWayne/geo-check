export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Acme Cloud",
        url: "https://example.com/",
        sameAs: ["https://github.com/DevBruceWayne/geo-check"],
      },
      {
        "@type": "WebSite",
        name: "Acme Cloud",
        url: "https://example.com/",
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

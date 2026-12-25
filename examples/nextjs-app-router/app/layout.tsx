import { JsonLd } from "../components/JsonLd";

export const metadata = {
  title: "Acme Cloud — AI-Ready Next.js Reference",
  description: "Minimal Next.js App Router reference app scoring 100/100 in geo-check.",
  openGraph: {
    title: "Acme Cloud",
    description: "Minimal Next.js App Router reference app scoring 100/100 in geo-check.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <JsonLd />
      </head>
      <body>{children}</body>
    </html>
  );
}

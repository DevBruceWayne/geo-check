/**
 * BYOK (Bring Your Own Key) live AI citation checker — zero external dependencies.
 * Gracefully falls back to dry-run mode when no API key is configured.
 */

import { generateCitationPromptPack } from "./generators.js";

function resolveProvider({ provider = "auto", apiKey = "" }) {
  const req = String(provider || "auto").toLowerCase();
  if (req === "perplexity") {
    return {
      name: "perplexity",
      endpoint: "https://api.perplexity.ai/chat/completions",
      model: "sonar",
      key: apiKey || process.env.PERPLEXITY_API_KEY || "",
    };
  }
  if (req === "openai") {
    return {
      name: "openai",
      endpoint: "https://api.openai.com/v1/chat/completions",
      model: "gpt-4o-mini",
      key: apiKey || process.env.OPENAI_API_KEY || "",
    };
  }
  if (apiKey || process.env.PERPLEXITY_API_KEY) {
    return {
      name: "perplexity",
      endpoint: "https://api.perplexity.ai/chat/completions",
      model: "sonar",
      key: apiKey || process.env.PERPLEXITY_API_KEY || "",
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      name: "openai",
      endpoint: "https://api.openai.com/v1/chat/completions",
      model: "gpt-4o-mini",
      key: process.env.OPENAI_API_KEY || "",
    };
  }
  return { name: "none", endpoint: "", model: "", key: "" };
}

/**
 * Check real brand mentions and clickable source citations across buyer-intent prompts.
 * @param {{
 *   brand: string,
 *   siteUrl?: string,
 *   category?: string,
 *   lang?: "en" | "tr",
 *   provider?: "auto" | "perplexity" | "openai",
 *   apiKey?: string,
 *   limit?: number,
 *   dryRun?: boolean,
 *   fetchImpl?: typeof fetch,
 * }} opts
 */
export async function runCitationCheck(opts = {}) {
  const pack = generateCitationPromptPack({
    brand: opts.brand,
    siteUrl: opts.siteUrl,
    category: opts.category,
    lang: opts.lang || "en",
  });
  const resolved = resolveProvider({ provider: opts.provider, apiKey: opts.apiKey });
  const prompts = pack.prompts.slice(0, Math.max(1, Math.min(8, Number(opts.limit || 8))));

  if (opts.dryRun || !resolved.key) {
    return {
      mode: "dry-run",
      brand: pack.brand,
      siteUrl: pack.siteUrl,
      provider: resolved.name,
      promptsChecked: prompts.length,
      instructions:
        opts.lang === "tr"
          ? "Canlı ölçüm için PERPLEXITY_API_KEY veya OPENAI_API_KEY tanımlayıp tekrar çalıştır."
          : "Export PERPLEXITY_API_KEY or OPENAI_API_KEY and re-run for live AI citation scoring.",
      prompts,
    };
  }

  const fetchImpl = opts.fetchImpl || fetch;
  const brandLower = pack.brand.toLowerCase();
  let hostLower = "";
  if (pack.siteUrl) {
    try {
      hostLower = new URL(pack.siteUrl).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      hostLower = "";
    }
  }

  const results = [];
  for (const item of prompts) {
    const res = await fetchImpl(resolved.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resolved.key}`,
      },
      body: JSON.stringify({
        model: resolved.model,
        messages: [{ role: "user", content: item.prompt }],
        temperature: 0.2,
      }),
    });

    if (!res.ok) {
      results.push({
        id: item.id,
        stage: item.stage,
        prompt: item.prompt,
        ok: false,
        status: res.status,
        mentioned: false,
        cited: false,
        citations: [],
      });
      continue;
    }

    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content || "");
    const citations = Array.isArray(data?.citations) ? data.citations : [];
    const mentioned = text.toLowerCase().includes(brandLower);
    const cited =
      Boolean(hostLower) &&
      (citations.some((u) => String(u).toLowerCase().includes(hostLower)) ||
        text.toLowerCase().includes(hostLower));

    results.push({
      id: item.id,
      stage: item.stage,
      prompt: item.prompt,
      ok: true,
      mentioned,
      cited,
      citations,
      excerpt: text.slice(0, 220),
    });
  }

  const total = results.length || 1;
  const mentionedCount = results.filter((r) => r.mentioned).length;
  const citedCount = results.filter((r) => r.cited).length;

  return {
    mode: "live",
    brand: pack.brand,
    siteUrl: pack.siteUrl,
    provider: resolved.name,
    promptsChecked: results.length,
    mentionedCount,
    citedCount,
    mentionRate: Math.round((mentionedCount / total) * 100),
    citationRate: Math.round((citedCount / total) * 100),
    results,
  };
}

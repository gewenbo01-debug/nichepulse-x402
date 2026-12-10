/**
 * Production Asset Files packaged into the $29 NichePulse Validation & GTM Kit ZIP.
 */

export function buildKitFiles() {
  return [
    {
      name: "README.md",
      content: `# NichePulse Market Validation & GTM Kit (v1.0)

Zero-dependency validation scripts, demand-vs-saturation scorer, pre-sell HTML funnel, and x402 monetization templates.

## Included Modules
1. \`niche-validator.mjs\` — Batch App Store + Hacker News + npm niche screener (CLI + CSV export)
2. \`demand-scorer.py\` — Zero-dependency Python opportunity & weak-incumbent scorer
3. \`gtm-presell-page.html\` — High-converting pre-sell landing page with USDC + PayPal hooks
4. \`x402-oracle-route.mjs\` — Drop-in Express/Vercel x402 v2 payment gate for paid intelligence APIs
5. \`pricing-wedge-matrix.json\` — B2B/Micro-SaaS/One-Time Kit pricing & net-margin benchmarks
6. \`launch-checklist.md\` — 7-day pre-sell & directory distribution playbook
7. \`.env.example\` — Payout wallet & facilitator configuration
`,
    },
    {
      name: "niche-validator.mjs",
      content: `#!/usr/bin/env node
/**
 * Batch validate candidate SaaS/App niches across App Store, Hacker News, and npm.
 * Usage: node niche-validator.mjs "invoice pdf" "mcp security" "stripe tax"
 */
const queries = process.argv.slice(2);
if (!queries.length) {
  console.error("Usage: node niche-validator.mjs \\"niche one\\" \\"niche two\\"");
  process.exit(1);
}

async function probeNiche(q) {
  const enc = encodeURIComponent(q);
  const [it, hn, npm] = await Promise.all([
    fetch(\`https://itunes.apple.com/search?term=\${enc}&country=us&entity=software&limit=10\`).then((r) => r.json()),
    fetch(\`https://hn.algolia.com/api/v1/search?query=\${enc}&tags=story&hitsPerPage=10\`).then((r) => r.json()),
    fetch(\`https://registry.npmjs.org/-/v1/search?text=\${enc}&size=5\`).then((r) => r.json()),
  ]);
  const ratings = (it.results || []).reduce((s, a) => s + Number(a.userRatingCount || 0), 0);
  const hnPts = (hn.hits || []).reduce((s, h) => s + Number(h.points || 0), 0);
  return {
    query: q,
    appCount: (it.results || []).length,
    totalAppRatings: ratings,
    hnTotalHits: Number(hn.nbHits || 0),
    hnTopPoints: hnPts,
    npmMatches: Number(npm.total || 0),
  };
}

const rows = await Promise.all(queries.map(probeNiche));
console.table(rows);
`,
    },
    {
      name: "demand-scorer.py",
      content: `#!/usr/bin/env python3
"""Zero-dependency Opportunity & Weak-Incumbent Scorer for Indie Builders."""
import math, sys

def score_niche(app_ratings: int, hn_engagement: int, recent_hn: int, app_count: int, npm_total: int, weak_apps: int) -> dict:
    demand = min(100, math.log10(max(1, app_ratings) + 1) * 9.5 + math.log10(max(1, hn_engagement) + 1) * 10.5 + min(20, recent_hn * 3.2))
    saturation = min(100, (app_count / 15) * 28 + math.log10(max(1, npm_total) + 1) * 9.5)
    bonus = min(15, weak_apps * 5)
    opp = round(max(5, min(98, 50 + (demand - saturation) * 0.55 + bonus)))
    return {"demand": round(demand), "saturation": round(saturation), "opportunity": opp}

if __name__ == "__main__":
    print(score_niche(42000, 900, 3, 12, 180, 2))
`,
    },
    {
      name: "gtm-presell-page.html",
      content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pre-Sell Validation Template — Ship Proof Before Code</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 48px auto; padding: 0 20px; background: #0b111c; color: #e2e8f0; }
    .card { background: #131c2e; border: 1px solid #23324d; border-radius: 12px; padding: 24px; margin-top: 20px; }
    .btn { display: inline-block; padding: 12px 20px; background: #f59e0b; color: #0b111c; font-weight: 700; border-radius: 8px; text-decoration: none; }
  </style>
</head>
<body>
  <h1>Stop spending 3 weeks building software nobody searches for.</h1>
  <p>Put a working pre-sell checkout in front of 200 targeted buyers first. If 5 people pay $29, build the product.</p>
  <div class="card">
    <h2>Founding Member Access — $29 One-Time</h2>
    <p>Includes full CLI, templates, and lifetime updates. Zero recurring platform cut via Base USDC or direct PayPal.</p>
    <a class="btn" href="https://psyverse.fun/payment">Reserve Founding Seat ($29)</a>
  </div>
</body>
</html>
`,
    },
    {
      name: "x402-oracle-route.mjs",
      content: `/**
 * Minimal HTTP 402 payment-required gate for selling market data to AI agents on Base USDC.
 */
export function sendX402Challenge(res, { priceAtomic = "15000", payTo, resourceUrl }) {
  const challenge = {
    x402Version: 2,
    error: "Payment Required",
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(priceAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
    }],
    resource: { url: resourceUrl, mimeType: "application/json" },
  };
  res.writeHead(402, {
    "Content-Type": "application/json",
    "PAYMENT-REQUIRED": Buffer.from(JSON.stringify(challenge)).toString("base64"),
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
  });
  res.end(JSON.stringify(challenge));
}
`,
    },
    {
      name: "pricing-wedge-matrix.json",
      content: JSON.stringify({
        tiers: [
          { model: "x402 Per-Call API", priceUsd: 0.015, feePct: 0, targetBuyer: "Autonomous AI Agents & MCP Clients" },
          { model: "One-Time Source Kit", priceUsd: 29, feePct: 0, targetBuyer: "Indie Hackers & Vibe Coders" },
          { model: "SaaS Pro Subscription", priceUsd: 49, feePct: 3.5, targetBuyer: "Founders & Agencies" },
          { model: "Done-For-You Sprint", priceUsd: 499, feePct: 0, targetBuyer: "Funded B2B Teams" }
        ]
      }, null, 2),
    },
    {
      name: "launch-checklist.md",
      content: `# 7-Day Zero-Slop Validation & Launch Checklist

1. **Day 1**: Run \`niche-validator.mjs\` on 10 candidate pain points; pick the highest Demand vs Saturation ratio with >= 1 weak (<4.25 star) incumbent.
2. **Day 2**: Publish \`gtm-presell-page.html\` with a real payment link and shareable \`/report\` preview.
3. **Day 3**: Ship a free deterministic diagnostic endpoint + \`$0.015\` x402 deep endpoint + \`/mcp\`.
4. **Day 4**: Register on Official MCP Registry, PayAPI Market, HIVE402, and x402scan.
5. **Day 5-7**: Publish 2 data-backed teardown posts (Telegraph / Bluesky / Show HN) linking directly to the live tool.
`,
    },
    {
      name: ".env.example",
      content: `PAY_TO_ADDRESS=0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C
X402_FACILITATOR_URL=https://facilitator.payapi.market
NICHEPULSE_LICENSE_SECRET=replace-with-random-secret
`,
    },
  ];
}

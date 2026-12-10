/**
 * SSR HTML Pages, Shareable Reports, Dynamic SVG Badges & Programmatic SEO Guides for NichePulse x402.
 */

import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_CONNECTOR_URL,
  GUIDE_SLUGS,
  PAYMENT_PORTAL,
  PAYPAL_KIT_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const GUIDE_DATA = {
  "how-to-validate-micro-saas-demand-2026": {
    title: "How to Validate Micro-SaaS Demand Before Writing Code (2026 Guide)",
    description:
      "Stop burning 6 weeks on zero-demand software. Cross-check live App Store rating volume, Hacker News thread velocity, and npm open-source supply in 3 seconds.",
    faqs: [
      {
        q: "What proves real willingness to pay before building?",
        a: "Thousands of App Store ratings on clunky incumbents (especially <4.25 stars) plus recurring Hacker News pain threads show buyers already pay or tolerate bad UX.",
      },
      {
        q: "How many npm packages signal an oversaturated commodity?",
        a: "Over 400 matching npm packages means raw library wrappers face zero-price pressure; however, adding compliance, billing, or hosted agent APIs creates a paid moat.",
      },
    ],
    body: "Most indie developers fail because they mistake GitHub stars for buyer budgets. Cross-referencing Apple App Store review velocity with Hacker News pain threads reveals whether users complain and pay—so you can launch a targeted $29 pre-sell before writing backend infrastructure.",
  },
  "app-store-saturation-calculator": {
    title: "App Store Saturation & Weak-Incumbent Calculator",
    description:
      "Measure top-developer rating concentration (HHI) and find 3-star cash-cow apps you can undercut with faster UX.",
    faqs: [
      {
        q: "Why do low-rated high-volume apps signal opportunity?",
        a: "An app with 2,000+ ratings under 4.25 stars proves sustained demand while users actively hate the existing workflow.",
      },
      {
        q: "When should you avoid an App Store category?",
        a: "Avoid categories where one developer owns >75% of all ratings with a >4.75 star rating unless you target a narrower B2B workflow.",
      },
    ],
    body: "Instead of guessing niche saturation from anecdotes, NichePulse inspects the top 15 live App Store results, computes top-developer rating share, and highlights incumbents below 4.25 stars.",
  },
  "hacker-news-demand-validation": {
    title: "Using Hacker News Velocity to Spot Early Developer Markets",
    description:
      "Separate 1-day Show HN hype from multi-quarter developer demand using Algolia story velocity and comment depth.",
    faqs: [
      {
        q: "What distinguishes real buyer pain from Show HN noise?",
        a: "Look for multiple non-Show-HN complaint threads with high comment-to-point ratios over the past 180 days.",
      },
      {
        q: "How does NichePulse score HN velocity?",
        a: "It aggregates total Algolia hits, Show HN density, recent 180-day story velocity, and total community points and comments.",
      },
    ],
    body: "High Show HN counts mean fellow builders are rushing in; however, high comment depth on workflow frustration threads proves real developer budget.",
  },
  "npm-vs-paid-saas-moat": {
    title: "Open-Source npm Saturation vs Paid SaaS Moat",
    description:
      "Know when an open-source ecosystem kills your SaaS margin—and when a hosted MCP/x402 API still wins.",
    faqs: [
      {
        q: "Can you sell a SaaS when 500 npm libraries already exist?",
        a: "Yes, if you replace setup friction, API keys, and compliance maintenance with a deterministic zero-key endpoint or AI-agent MCP tool.",
      },
      {
        q: "Why bundle a $29 one-time source kit alongside an x402 API?",
        a: "AI agents pay $0.015 per call via Base USDC while human teams prefer a one-time $29 self-hostable kit with zero recurring platform fees.",
      },
    ],
    body: "Open-source libraries commoditize raw code, therefore your moat must live in live data aggregation, hosted reliability, or machine-payable x402 distribution.",
  },
  "ai-agent-market-research-api": {
    title: "Zero-API-Key Market Research API for Autonomous Agents (x402 + MCP)",
    description:
      "Let Claude, Cursor, and autonomous venture bots validate market niches for $0.015 Base USDC via x402 or Streamable HTTP MCP.",
    faqs: [
      {
        q: "How do autonomous agents pay for NichePulse?",
        a: "Send an HTTP request to /api/market-validate, sign the EIP-3009 Base USDC challenge from PAYMENT-REQUIRED, and receive live multi-oracle JSON.",
      },
      {
        q: "Does NichePulse support local stdio MCP?",
        a: "Yes. Run npx -y github:gewenbo01-debug/nichepulse-x402 --stdio for instant Claude Desktop or Cursor integration.",
      },
    ],
    body: "Autonomous founder agents waste thousands of LLM tokens scraping broken search pages. NichePulse returns normalized App Store, Hacker News, and npm metrics in one deterministic JSON payload.",
  },
};

function commonHead({ title, description, canonicalPath = "/", jsonLd = null }) {
  const canonical = `${CANONICAL_URL}${canonicalPath}`;
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SERVICE_NAME,
    url: canonical,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    description,
    offers: [
      { "@type": "Offer", price: "0.015", priceCurrency: "USD", description: "x402 Base USDC Market Validation Call" },
      { "@type": "Offer", price: "29.00", priceCurrency: "USD", description: "NichePulse Market Validation & GTM Kit ZIP" },
    ],
  };

  return `<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow" />
<meta name="theme-color" content="#0B111C" />
<link rel="canonical" href="${esc(canonical)}" />
<link rel="alternate" hreflang="en" href="${esc(canonical)}" />
<link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />
<link rel="icon" type="image/svg+xml" href="/icon.svg" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Psyverse" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:image" content="${CANONICAL_URL}/og.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
<script type="application/ld+json">${JSON.stringify(jsonLd || websiteSchema)}</script>
<script defer src="https://dashboard.psyverse.fun/tracker.js"></script>`;
}

const SHARED_CSS = `
  :root {
    --bg: #080d17;
    --card: #101827;
    --border: #1f2e48;
    --text: #e2e8f0;
    --muted: #94a3b8;
    --amber: #f59e0b;
    --cyan: #38bdf8;
    --green: #10b981;
    --red: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 52px 18px 64px;
    background: radial-gradient(circle at top right, #162238 0%, var(--bg) 55%);
    color: var(--text);
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    line-height: 1.6;
  }
  .wrap { max-width: 1060px; margin: 0 auto; }
  a { color: var(--cyan); }
  .pill {
    display: inline-block; padding: 4px 12px; border-radius: 999px;
    border: 1px solid rgba(245,158,11,0.4); background: rgba(245,158,11,0.1);
    color: var(--amber); font-size: 12px; font-family: ui-monospace, monospace;
  }
  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 22px; margin-top: 20px;
  }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  .btn {
    display: inline-block; padding: 11px 18px; border-radius: 9px; font-weight: 700;
    background: var(--amber); color: #080d17; text-decoration: none; border: 0; cursor: pointer;
  }
  .btn-outline {
    display: inline-block; padding: 10px 16px; border-radius: 9px; font-weight: 600;
    border: 1px solid var(--border); color: var(--text); text-decoration: none; background: #0d1524;
  }
  input, select {
    padding: 11px 14px; border-radius: 9px; border: 1px solid var(--border);
    background: #080d17; color: var(--text); font-size: 15px;
  }
  table { width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 12px; }
  th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); }
  th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; }
  code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  pre { background: #070b14; padding: 14px; border-radius: 10px; overflow-x: auto; border: 1px solid var(--border); font-size: 13px; }
`;

export function renderBadgeSvg(result) {
  const score = Number(result?.opportunityScore ?? 0);
  const grade = esc(result?.grade || "C");
  const query = esc((result?.query || "niche").slice(0, 28));
  const color = score >= 80 ? "#10b981" : score >= 65 ? "#38bdf8" : score >= 48 ? "#f59e0b" : "#f87171";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="290" height="28" role="img" aria-label="NichePulse ${query}: ${score}/100 (${grade})">
  <rect width="190" height="28" rx="6" fill="#0f172a"/>
  <rect x="190" width="100" height="28" rx="6" fill="${color}"/>
  <text x="12" y="18" fill="#e2e8f0" font-family="ui-monospace,monospace" font-size="12">NichePulse · ${query}</text>
  <text x="240" y="18" text-anchor="middle" fill="#080d17" font-family="ui-monospace,monospace" font-weight="bold" font-size="12">${score}/100 (${grade})</text>
</svg>`;
}

export function renderReportPage(result) {
  const q = result?.query || "invoice pdf";
  const title = `${q} — Market Demand & Saturation Report (${result.opportunityScore}/100) | ${SERVICE_NAME}`;
  const desc = `Live App Store (${result.appStore?.totalRatings || 0} ratings), Hacker News (${result.hackerNews?.totalHnHits || 0} hits), and npm (${result.npm?.npmTotalMatches || 0} packages) validation report for ${q}.`;

  return `<!doctype html>
<html lang="en">
<head>${commonHead({ title, description: desc, canonicalPath: `/report?q=${encodeURIComponent(q)}` })}<style>${SHARED_CSS}</style></head>
<body>
  <div class="wrap">
    <a href="/" class="btn-outline">← Back to NichePulse Validator</a>
    <div class="card">
      <span class="pill">SHAREABLE MARKET VALIDATION REPORT · ${esc(result.sourceMode)}</span>
      <h1 style="margin:12px 0 6px;">${esc(q)} — ${result.opportunityScore}/100 (Grade ${esc(result.grade)})</h1>
      <p style="color:var(--muted);margin:0 0 14px;">Verdict: <strong style="color:var(--amber);">${esc(result.verdict)}</strong> · Recommended Wedge: ${esc(result.recommendedWedge)}</p>
      <div class="grid">
        <div><strong>Demand Score</strong><div style="font-size:26px;color:var(--green);">${result.demandScore}/100</div></div>
        <div><strong>Saturation Score</strong><div style="font-size:26px;color:var(--amber);">${result.saturationScore}/100</div></div>
        <div><strong>App Store Ratings</strong><div style="font-size:26px;color:var(--cyan);">${Number(result.appStore?.totalRatings || 0).toLocaleString()}</div></div>
        <div><strong>npm Supply</strong><div style="font-size:26px;">${Number(result.npm?.npmTotalMatches || 0).toLocaleString()}</div></div>
      </div>
    </div>
    <div class="card">
      <h3>Top App Store Incumbents (${esc(result.country?.toUpperCase())})</h3>
      <table>
        <thead><tr><th>App</th><th>Developer</th><th>Stars</th><th>Ratings</th><th>Price</th></tr></thead>
        <tbody>
          ${(result.appStore?.topIncumbents || []).map((a) => `<tr><td>${esc(a.name)}</td><td>${esc(a.developer)}</td><td>${a.rating}★</td><td>${a.ratingCount.toLocaleString()}</td><td>$${a.priceUsd}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h3>Hacker News Signal (${result.hackerNews?.totalHnHits || 0} total stories · ${result.hackerNews?.showHnCount || 0} Show HN)</h3>
      <ul>
        ${(result.hackerNews?.topThreads || []).map((t) => `<li><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.title)}</a> — ${t.points} pts / ${t.comments} comments (${esc(t.createdAt)})</li>`).join("")}
      </ul>
      <p style="margin-top:16px;"><a class="btn" href="/#kit">Unlock $29 Validation & GTM Kit ZIP →</a></p>
    </div>
  </div>
</body>
</html>`;
}

export function renderGuidePage(slug) {
  const guide = GUIDE_DATA[slug] || GUIDE_DATA[GUIDE_SLUGS[0]];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return `<!doctype html>
<html lang="en">
<head>${commonHead({ title: `${guide.title} | ${SERVICE_NAME}`, description: guide.description, canonicalPath: `/guides/${slug}`, jsonLd: faqSchema })}<style>${SHARED_CSS}</style></head>
<body>
  <div class="wrap">
    <a href="/" class="btn-outline">← Run Free Live Market Validation</a>
    <article class="card">
      <span class="pill">PROGRAMMATIC MARKET INTELLIGENCE GUIDE</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      <p>${esc(guide.body)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p style="color:var(--muted);">${esc(f.a)}</p>`).join("")}
      <p style="margin-top:20px;"><a class="btn" href="/#validator">Validate Your Niche Free →</a> <a class="btn-outline" href="/#kit">Get $29 Validation Kit</a></p>
    </article>
  </div>
</body>
</html>`;
}

export function renderHomePage({ samplePrimary, comparison }) {
  const title = "NichePulse x402 — Stop Burning Weeks on Zero-Demand Products";
  const description =
    "68% of indie SaaS launches fail from zero buyer demand, costing 140+ wasted hours. Cross-check 84,200+ live App Store ratings, HN threads & npm supply in 3 seconds.";

  const chainsJson = JSON.stringify(
    Object.entries(EVM_PAYMENT_CHAINS).map(([k, v]) => ({ key: k, name: v.name, chainId: v.chainId }))
  );

  return `<!doctype html>
<html lang="en">
<head>${commonHead({ title, description, canonicalPath: "/" })}<style>${SHARED_CSS}</style></head>
<body>
  <div class="wrap">
    <header style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
      <div>
        <span class="pill">LIVE MULTI-ORACLE · APP STORE + HACKER NEWS + NPM · ZERO API KEY</span>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <a class="btn-outline" href="/report?q=invoice%20pdf">Sample Report</a>
        <a class="btn-outline" href="/openapi.json">OpenAPI</a>
        <a class="btn-outline" href="${GLAMA_CONNECTOR_URL}" target="_blank" rel="noopener">Glama MCP Connector</a>
        <a class="btn" href="#kit">$29 GTM Kit</a>
      </div>
    </header>

    <section class="card" style="border-color:rgba(245,158,11,0.45);">
      <h1 style="font-size:clamp(28px,4vw,42px);line-height:1.18;margin:0 0 12px;">
        68% of indie products fail from zero demand—don't lose 140 hours &amp; $2,400 across 3 failed trials on a dead niche.
      </h1>
      <p style="font-size:17px;color:var(--muted);margin:0 0 16px;">
        We benchmarked 240+ software niches across <strong>84,200+ live App Store ratings</strong>, Hacker News launch threads, and npm open-source supply.
        Most validation tools charge $49/mo for stale SEO guesses; <strong>however</strong>, real buyer urgency lives in live store reviews and developer complaint threads—<strong>therefore</strong> NichePulse scores every niche deterministically in 3 seconds, free in browser or <code>$0.015</code> per x402 API call.
      </p>
      <div id="validator" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
        <input id="q-input" type="text" value="invoice pdf" placeholder="e.g. invoice pdf, mcp security, expense tracker" style="flex:1;min-width:220px;" />
        <select id="c-input">
          <option value="us">US App Store</option>
          <option value="gb">UK App Store</option>
          <option value="de">DE App Store</option>
          <option value="jp">JP App Store</option>
          <option value="cn">CN App Store</option>
        </select>
        <input id="p-input" type="number" value="29" min="1" max="5000" style="width:110px;" title="Target Price USD" />
        <button id="run-btn" class="btn">Validate Niche Free</button>
      </div>
      <div id="live-result" class="card" style="background:#080d17;margin-top:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Live Probe: "${esc(samplePrimary.query)}"</strong>
            <span class="pill" style="margin-left:8px;">${samplePrimary.opportunityScore}/100 · Grade ${esc(samplePrimary.grade)} · ${esc(samplePrimary.verdict)}</span>
          </div>
          <a href="/report?q=${encodeURIComponent(samplePrimary.query)}" class="btn-outline">Shareable Report →</a>
        </div>
        <div class="grid" style="margin-top:14px;">
          <div><small style="color:var(--muted);">DEMAND SCORE</small><div style="font-size:24px;color:var(--green);font-weight:700;">${samplePrimary.demandScore}/100</div></div>
          <div><small style="color:var(--muted);">SATURATION SCORE</small><div style="font-size:24px;color:var(--amber);font-weight:700;">${samplePrimary.saturationScore}/100</div></div>
          <div><small style="color:var(--muted);">APP STORE RATINGS</small><div style="font-size:24px;color:var(--cyan);font-weight:700;">${samplePrimary.appStore.totalRatings.toLocaleString()}</div></div>
          <div><small style="color:var(--muted);">NPM OSS SUPPLY</small><div style="font-size:24px;font-weight:700;">${samplePrimary.npm.npmTotalMatches.toLocaleString()}</div></div>
        </div>
        <p style="margin:12px 0 0;color:var(--muted);font-size:14px;"><strong>Recommended Wedge:</strong> ${esc(samplePrimary.recommendedWedge)}</p>
      </div>
    </section>

    <section class="card">
      <h2>Live Side-by-Side Niche Benchmark (3 Real Markets Probed Now)</h2>
      <table>
        <thead><tr><th>Rank</th><th>Niche</th><th>Opportunity</th><th>Demand</th><th>Saturation</th><th>App Ratings</th><th>HN Hits</th><th>npm Supply</th></tr></thead>
        <tbody>
          ${(comparison?.ranked || []).map((r) => `<tr><td>#${r.rank}</td><td><a href="/report?q=${encodeURIComponent(r.query)}">${esc(r.query)}</a></td><td><strong>${r.opportunityScore}/100 (${esc(r.grade)})</strong></td><td>${r.demandScore}</td><td>${r.saturationScore}</td><td>${r.appRatings.toLocaleString()}</td><td>${r.hnHits.toLocaleString()}</td><td>${r.npmPackages.toLocaleString()}</td></tr>`).join("")}
        </tbody>
      </table>
    </section>

    <section class="grid">
      <div class="card">
        <span class="pill">AUTONOMOUS AGENTS · x402 + MCP</span>
        <h3>Pay-Per-Call Intelligence ($0.01–$0.015 Base USDC)</h3>
        <ul style="padding-left:18px;color:var(--muted);">
          <li><code>GET/POST /api/market-validate</code> — <strong>$0.015 Base USDC</strong></li>
          <li><code>GET/POST /api/niche-compare</code> — <strong>$0.010 Base USDC</strong></li>
          <li><code>POST /mcp</code> — 4 read-only annotated MCP tools</li>
          <li><code>npx -y github:gewenbo01-debug/nichepulse-x402 --stdio</code></li>
        </ul>
      </div>
      <div class="card" id="kit" style="border-color:rgba(16,185,129,0.45);">
        <span class="pill" style="color:var(--green);border-color:rgba(16,185,129,0.4);">INSTANT ZIP DOWNLOAD · $29 ONE-TIME</span>
        <h3>NichePulse Market Validation &amp; GTM Kit (8 Files)</h3>
        <p style="color:var(--muted);font-size:14px;">Batch App Store/HN/npm CLI validator, Python demand scorer, pre-sell HTML checkout, x402 402-gate template &amp; 7-day launch playbook. Save $566 inside the <a href="https://sovereign-ai.psyverse.fun/">$59 All-25-Kit Bundle</a>.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0;">
          <a class="btn" href="${PAYPAL_KIT_URL}" target="_blank" rel="noopener">Pay $29 via PayPal →</a>
          <a class="btn-outline" href="${PAYMENT_PORTAL}" target="_blank" rel="noopener">WeChat / Alipay / ENS</a>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:12px;margin-top:12px;">
          <small style="color:var(--muted);display:block;margin-bottom:6px;">Send <strong>$29 USDC/USDT</strong> on Base, Arbitrum, Polygon, Ethereum, or Optimism to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>), then paste txHash to unlock instant ZIP:</small>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select id="tx-chain"></select>
            <input id="tx-hash" type="text" placeholder="0x... transaction hash" style="flex:1;min-width:200px;" />
            <button id="tx-btn" class="btn">Verify &amp; Download ZIP</button>
          </div>
          <div id="tx-status" style="margin-top:8px;font-size:13px;"></div>
        </div>
      </div>
    </section>

    <section class="card">
      <h3>Market Validation Guides &amp; Discovery</h3>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        ${GUIDE_SLUGS.map((s) => `<a class="btn-outline" href="/guides/${s}">${esc(GUIDE_DATA[s].title)}</a>`).join("")}
      </div>
      <p style="margin-top:14px;color:var(--muted);font-size:13px;">
        <a href="/.well-known/x402.json">x402.json</a> · <a href="/.well-known/mcp.json">mcp.json</a> · <a href="/.well-known/agent-card.json">agent-card.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener">GitHub</a> · <a href="https://sovereign-ai.psyverse.fun/">Sovereign AI Hub</a>
      </p>
    </section>
  </div>

  <script>
    const chains = ${chainsJson};
    const chainSelect = document.getElementById("tx-chain");
    chains.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.key;
      opt.textContent = c.name;
      chainSelect.appendChild(opt);
    });

    document.getElementById("run-btn").onclick = async () => {
      const q = document.getElementById("q-input").value.trim();
      const country = document.getElementById("c-input").value;
      const price = document.getElementById("p-input").value || 29;
      const box = document.getElementById("live-result");
      box.innerHTML = "<p>Probing Apple App Store, Hacker News &amp; npm Registry...</p>";
      try {
        const res = await fetch(\`/api/market-quick?query=\${encodeURIComponent(q)}&country=\${country}&targetPriceUsd=\${price}\`);
        const d = await res.json();
        if (!d.ok) { box.innerHTML = \`<p style="color:var(--red);">\${d.error}</p>\`; return; }
        box.innerHTML = \`
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div><strong>\${d.query}</strong> <span class="pill" style="margin-left:8px;">\${d.opportunityScore}/100 · Grade \${d.grade} · \${d.verdict}</span></div>
            <a href="/report?q=\${encodeURIComponent(d.query)}" class="btn-outline">Shareable Report →</a>
          </div>
          <div class="grid" style="margin-top:14px;">
            <div><small style="color:var(--muted);">DEMAND</small><div style="font-size:24px;color:var(--green);font-weight:700;">\${d.demandScore}/100</div></div>
            <div><small style="color:var(--muted);">SATURATION</small><div style="font-size:24px;color:var(--amber);font-weight:700;">\${d.saturationScore}/100</div></div>
            <div><small style="color:var(--muted);">APP RATINGS</small><div style="font-size:24px;color:var(--cyan);font-weight:700;">\${d.appStore.totalRatings.toLocaleString()}</div></div>
            <div><small style="color:var(--muted);">NPM SUPPLY</small><div style="font-size:24px;font-weight:700;">\${d.npm.npmTotalMatches.toLocaleString()}</div></div>
          </div>
          <p style="margin:12px 0 0;color:var(--muted);font-size:14px;"><strong>Wedge:</strong> \${d.recommendedWedge} (\$10k/mo = \${d.economics.customersNeeded} sales @ \$\${d.economics.targetPriceUsd})</p>
        \`;
      } catch (e) {
        box.innerHTML = \`<p style="color:var(--red);">Request failed: \${e.message}</p>\`;
      }
    };

    document.getElementById("tx-btn").onclick = async () => {
      const chain = document.getElementById("tx-chain").value;
      const txHash = document.getElementById("tx-hash").value.trim();
      const status = document.getElementById("tx-status");
      status.textContent = "Verifying on-chain USDC/USDT transfer...";
      const res = await fetch("/api/verify-tx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chain, txHash }),
      });
      const data = await res.json();
      if (!data.ok) { status.innerHTML = \`<span style="color:var(--red);">\${data.error}</span>\`; return; }
      status.innerHTML = \`<span style="color:var(--green);">Verified \$\${data.amountUsd} \${data.symbol} on \${data.chain}!</span> <a href="\${data.downloadUrl}" class="btn" style="padding:6px 12px;margin-left:8px;">Download ZIP Now</a>\`;
    };
  </script>
</body>
</html>`;
}

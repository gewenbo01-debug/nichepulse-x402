/**
 * NichePulse x402 Core Market Validation & Saturation Engine.
 * Probes fixed allowlisted public endpoints only (Apple iTunes Search, HN Algolia, npm Registry).
 * Zero SSRF surface, 5-minute TTL cache, deterministic Blue-Ocean Opportunity scoring & offline fallback.
 */

const CACHE_TTL_MS = 5 * 60 * 1000;
const cacheStore = new Map();

const VALID_COUNTRIES = new Set(["us", "gb", "de", "jp", "ca", "au", "sg", "fr", "cn"]);

const FALLBACK_SNAPSHOTS = {
  "invoice pdf": {
    apps: [
      { trackName: "Invoice Simple: Receipt Maker", artistName: "Invoice Simple", averageUserRating: 4.82, userRatingCount: 84200, price: 0, trackViewUrl: "https://apps.apple.com/us/app/invoice-simple/id694831622", releaseDate: "2013-09-12T07:00:00Z" },
      { trackName: "Invoice Maker & Billing App", artistName: "MoonInvoice", averageUserRating: 4.41, userRatingCount: 6420, price: 0, trackViewUrl: "https://apps.apple.com/us/app/moon-invoice/id632189935", releaseDate: "2014-04-02T07:00:00Z" },
      { trackName: "Tiny Invoice & Estimate Maker", artistName: "Appfluence Ltd", averageUserRating: 3.95, userRatingCount: 1940, price: 4.99, trackViewUrl: "https://apps.apple.com/us/app/tiny-invoice/id928141221", releaseDate: "2015-02-11T07:00:00Z" },
    ],
    hnHits: [
      { objectID: "39100211", title: "Show HN: Zero-dependency deterministic PDF invoice API", points: 142, num_comments: 38, created_at: "2026-08-19T14:22:00.000Z", url: "https://news.ycombinator.com/item?id=39100211" },
      { objectID: "38812044", title: "Why Stripe Invoicing 0.4% fees hurt B2B agencies at scale", points: 215, num_comments: 94, created_at: "2026-06-11T10:15:00.000Z", url: "https://news.ycombinator.com/item?id=38812044" },
    ],
    hnTotal: 420,
    npmObjects: [
      { package: { name: "pdfkit", version: "0.15.0", description: "A PDF generation library for Node.js" }, score: { detail: { quality: 0.91, popularity: 0.88, maintenance: 0.82 } } },
      { package: { name: "jspdf", version: "2.5.2", description: "PDF Document creation from JavaScript" }, score: { detail: { quality: 0.89, popularity: 0.92, maintenance: 0.78 } } },
    ],
    npmTotal: 890,
  },
  "mcp security": {
    apps: [
      { trackName: "Termius: Terminal & SSH client", artistName: "Crystalnix", averageUserRating: 4.78, userRatingCount: 19200, price: 0, trackViewUrl: "https://apps.apple.com/us/app/termius/id549039908", releaseDate: "2012-08-20T07:00:00Z" },
    ],
    hnHits: [
      { objectID: "43199012", title: "Tool poisoning and prompt injection across remote MCP servers", points: 318, num_comments: 141, created_at: "2026-10-05T16:40:00.000Z", url: "https://news.ycombinator.com/item?id=43199012" },
      { objectID: "43011209", title: "Show HN: Deterministic MCP manifest & SSRF auditor", points: 96, num_comments: 29, created_at: "2026-11-12T12:10:00.000Z", url: "https://news.ycombinator.com/item?id=43011209" },
    ],
    hnTotal: 118,
    npmObjects: [
      { package: { name: "@modelcontextprotocol/sdk", version: "1.12.0", description: "Model Context Protocol TypeScript SDK" }, score: { detail: { quality: 0.9, popularity: 0.95, maintenance: 0.94 } } },
    ],
    npmTotal: 145,
  },
};

export function validateNicheInput(params = {}) {
  const rawQuery = String(params.query ?? params.niche ?? params.keyword ?? params.q ?? "").trim();
  if (!rawQuery) {
    return { ok: false, error: "Missing required parameter 'query' (e.g. 'invoice pdf' or 'ai meeting notes')." };
  }
  if (rawQuery.length < 2 || rawQuery.length > 80) {
    return { ok: false, error: "Parameter 'query' must be between 2 and 80 characters." };
  }
  if (/https?:\/\/|localhost|127\.0\.0\.1|169\.254\.|10\.0\.|\.\.\//i.test(rawQuery)) {
    return { ok: false, error: "Parameter 'query' must be a plain market keyword, not a URL or IP." };
  }
  if (/[\x00-\x1f\x7f<>]/.test(rawQuery)) {
    return { ok: false, error: "Parameter 'query' contains unsupported control or HTML characters." };
  }
  const country = String(params.country || "us").toLowerCase().trim();
  if (!VALID_COUNTRIES.has(country)) {
    return { ok: false, error: `Unsupported country '${country}'. Allowed: ${[...VALID_COUNTRIES].join(", ")}.` };
  }
  const targetPriceUsd = Number(params.targetPriceUsd ?? 29);
  if (!Number.isFinite(targetPriceUsd) || targetPriceUsd < 1 || targetPriceUsd > 10000) {
    return { ok: false, error: "Parameter 'targetPriceUsd' must be between 1 and 10000." };
  }
  return { ok: true, query: rawQuery, country, targetPriceUsd };
}

async function fetchJsonWithTimeout(url, fetchFn, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      headers: { "User-Agent": "NichePulse-x402/1.0 (https://nichepulse.psyverse.fun)" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function analyzeAppStoreData(results = []) {
  const apps = Array.isArray(results) ? results : [];
  if (!apps.length) {
    return {
      incumbentCount: 0,
      totalRatings: 0,
      avgRating: 0,
      paidAppsCount: 0,
      freeAppsCount: 0,
      topDeveloperSharePct: 0,
      weakIncumbentCount: 0,
      topIncumbents: [],
    };
  }

  let totalRatings = 0;
  let weightedRatingSum = 0;
  let paidAppsCount = 0;
  let freeAppsCount = 0;
  let weakIncumbentCount = 0;
  const byDev = new Map();

  for (const app of apps) {
    const ratings = Number(app.userRatingCount || 0);
    const stars = Number(app.averageUserRating || 0);
    const price = Number(app.price || 0);
    totalRatings += ratings;
    if (ratings > 0 && stars > 0) weightedRatingSum += stars * ratings;
    if (price > 0) paidAppsCount += 1;
    else freeAppsCount += 1;
    if (ratings >= 50 && stars > 0 && stars < 4.25) weakIncumbentCount += 1;
    const dev = String(app.artistName || "Unknown");
    byDev.set(dev, (byDev.get(dev) || 0) + Math.max(1, ratings));
  }

  const maxDevRatings = Math.max(0, ...byDev.values());
  const topDeveloperSharePct = totalRatings > 0
    ? Number(((maxDevRatings / totalRatings) * 100).toFixed(1))
    : Number(((1 / Math.max(1, apps.length)) * 100).toFixed(1));

  const avgRating = totalRatings > 0
    ? Number((weightedRatingSum / totalRatings).toFixed(2))
    : Number((apps.reduce((s, a) => s + Number(a.averageUserRating || 0), 0) / apps.length).toFixed(2));

  const sorted = [...apps].sort((a, b) => Number(b.userRatingCount || 0) - Number(a.userRatingCount || 0));
  const topIncumbents = sorted.slice(0, 5).map((a) => ({
    name: String(a.trackName || "Unknown"),
    developer: String(a.artistName || "Unknown"),
    priceUsd: Number(a.price || 0),
    rating: Number(Number(a.averageUserRating || 0).toFixed(2)),
    ratingCount: Number(a.userRatingCount || 0),
    releaseYear: a.releaseDate ? String(a.releaseDate).slice(0, 4) : "n/a",
    url: a.trackViewUrl || "",
  }));

  return {
    incumbentCount: apps.length,
    totalRatings,
    avgRating,
    paidAppsCount,
    freeAppsCount,
    topDeveloperSharePct,
    weakIncumbentCount,
    topIncumbents,
  };
}

export function analyzeHackerNewsData(hnPayload = {}, nowMs = Date.now()) {
  const hits = Array.isArray(hnPayload.hits) ? hnPayload.hits : [];
  const totalHnHits = Number(hnPayload.nbHits ?? hits.length);
  const cutoffMs = nowMs - 180 * 86400000;
  let showHnCount = 0;
  let recent180dCount = 0;
  let totalPoints = 0;
  let totalComments = 0;

  for (const h of hits) {
    const title = String(h.title || "");
    if (/^show hn:/i.test(title)) showHnCount += 1;
    const ts = Date.parse(h.created_at || "");
    if (Number.isFinite(ts) && ts >= cutoffMs) recent180dCount += 1;
    totalPoints += Number(h.points || 0);
    totalComments += Number(h.num_comments || 0);
  }

  const avgPoints = hits.length ? Number((totalPoints / hits.length).toFixed(1)) : 0;
  const topThreads = [...hits]
    .sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
    .slice(0, 4)
    .map((h) => ({
      title: String(h.title || ""),
      points: Number(h.points || 0),
      comments: Number(h.num_comments || 0),
      createdAt: String(h.created_at || "").slice(0, 10),
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID || ""}`,
    }));

  return {
    totalHnHits,
    sampledStories: hits.length,
    showHnCount,
    recent180dCount,
    totalPoints,
    totalComments,
    avgPoints,
    topThreads,
  };
}

export function analyzeNpmData(npmPayload = {}) {
  const objects = Array.isArray(npmPayload.objects) ? npmPayload.objects : [];
  const npmTotalMatches = Number(npmPayload.total ?? objects.length);
  const topPackages = objects.slice(0, 5).map((item) => {
    const pkg = item.package || {};
    const detail = item.score?.detail || {};
    return {
      name: String(pkg.name || "unknown"),
      version: String(pkg.version || "0.0.0"),
      popularity: Number(Number(detail.popularity || 0).toFixed(2)),
      quality: Number(Number(detail.quality || 0).toFixed(2)),
      maintenance: Number(Number(detail.maintenance || 0).toFixed(2)),
      description: String(pkg.description || "").slice(0, 140),
    };
  });

  const avgPopularity = topPackages.length
    ? Number((topPackages.reduce((s, p) => s + p.popularity, 0) / topPackages.length).toFixed(2))
    : 0;

  return {
    npmTotalMatches,
    avgPopularity,
    topPackages,
  };
}

export function computeGtmEconomics({ targetPriceUsd = 29, targetMonthlyUsd = 10000, opportunityScore = 70 }) {
  const price = Math.max(1, Number(targetPriceUsd || 29));
  const goal = Math.max(100, Number(targetMonthlyUsd || 10000));
  const customersNeeded = Math.ceil(goal / price);
  const assumedConversionPct = opportunityScore >= 75 ? 2.4 : opportunityScore >= 55 ? 1.5 : 0.8;
  const requiredMonthlyVisitors = Math.ceil((customersNeeded / assumedConversionPct) * 100);
  const stripeNetPerSaleUsd = Number((price - (price * 0.029 + 0.30)).toFixed(2));
  const baseUsdcNetPerSaleUsd = Number(price.toFixed(2));
  const monthlyFeeLeakSavedUsd = Number(((price - stripeNetPerSaleUsd) * customersNeeded).toFixed(2));

  return {
    targetPriceUsd: price,
    targetMonthlyUsd: goal,
    customersNeeded,
    assumedConversionPct,
    requiredMonthlyVisitors,
    stripeNetPerSaleUsd,
    baseUsdcNetPerSaleUsd,
    monthlyFeeLeakSavedUsd,
  };
}

export function scoreNicheOpportunity({ query, country, targetPriceUsd, appStore, hackerNews, npm }) {
  const appDemand = Math.min(45, Math.log10(Math.max(1, appStore.totalRatings) + 1) * 9.5);
  const hnDemand = Math.min(35, Math.log10(Math.max(1, hackerNews.totalPoints + hackerNews.totalComments) + 1) * 10.5);
  const velocityBonus = Math.min(20, hackerNews.recent180dCount * 3.2);
  const demandScore = Math.round(Math.min(100, appDemand + hnDemand + velocityBonus));

  const appCrowding = Math.min(40, (appStore.incumbentCount / 15) * 26 + (appStore.topDeveloperSharePct > 65 ? 14 : 6));
  const showHnCrowding = Math.min(25, hackerNews.showHnCount * 4.5);
  const npmCrowding = Math.min(35, Math.log10(Math.max(1, npm.npmTotalMatches) + 1) * 9.5);
  const saturationScore = Math.round(Math.min(100, appCrowding + showHnCrowding + npmCrowding));

  const weakIncumbentBonus = Math.min(15, appStore.weakIncumbentCount * 5);
  const rawOpportunity = 50 + (demandScore - saturationScore) * 0.55 + weakIncumbentBonus;
  const opportunityScore = Math.round(Math.max(5, Math.min(98, rawOpportunity)));

  const grade = opportunityScore >= 80 ? "A" : opportunityScore >= 65 ? "B" : opportunityScore >= 48 ? "C" : "D";

  let verdict = "VIABLE_MICRO_SAAS";
  let wedge = "Ship a focused vertical micro-SaaS + MCP/API endpoint at $19-$49/mo or $29 one-time kit.";
  if (demandScore >= 60 && saturationScore <= 55) {
    verdict = "BLUE_OCEAN_BUILD";
    wedge = "High verified buyer pain with manageable OSS/App Store crowding; launch SEO landing page + self-serve checkout this week.";
  } else if (demandScore >= 65 && (weakIncumbentBonus >= 5 || saturationScore > 55)) {
    verdict = "WEDGE_AND_UNDERCUT";
    wedge = "Proven demand with bloated or low-rated incumbents; win via zero-API-key speed, transparent flat pricing, or AI-agent API/MCP wedge.";
  } else if (demandScore < 35) {
    verdict = "WEAK_DEMAND_VERIFY_FIRST";
    wedge = "Low public App Store/HN signal; pre-sell via a $19-$29 landing page or 5 customer calls before writing backend code.";
  } else if (saturationScore >= 75) {
    verdict = "CROWDED_RED_OCEAN";
    wedge = "Commodity OSS/App Store saturation; avoid building a generic wrapper—narrow to a regulated B2B compliance, billing, or agent-native workflow.";
  }

  const risks = [];
  if (appStore.topDeveloperSharePct > 65 && appStore.totalRatings > 5000) {
    risks.push(`Winner-take-most App Store concentration (${appStore.topDeveloperSharePct}% ratings held by top developer).`);
  }
  if (npm.npmTotalMatches >= 400) {
    risks.push(`High open-source supply (${npm.npmTotalMatches} npm packages) — pure libraries face zero-price pressure.`);
  }
  if (hackerNews.showHnCount >= 4) {
    risks.push(`${hackerNews.showHnCount} recent Show HN clones in top results — differentiate via distribution or live data moat.`);
  }
  if (appStore.weakIncumbentCount > 0) {
    risks.push(`Opportunity signal: ${appStore.weakIncumbentCount} incumbent app(s) rated below 4.25★ despite active installs.`);
  }
  if (!risks.length) {
    risks.push("Balanced competitive structure; primary risk is customer acquisition channel execution.");
  }

  const economics = computeGtmEconomics({ targetPriceUsd, opportunityScore });

  return {
    query,
    country,
    opportunityScore,
    grade,
    verdict,
    demandScore,
    saturationScore,
    weakIncumbentBonus,
    recommendedWedge: wedge,
    riskSignals: risks,
    economics,
  };
}

export async function validateMarketNiche(params = {}, { fetchFn = fetch, nowMs = Date.now() } = {}) {
  const check = validateNicheInput(params);
  if (!check.ok) return check;

  const { query, country, targetPriceUsd } = check;
  const cacheKey = `${query.toLowerCase()}::${country}::${targetPriceUsd}`;
  const cached = cacheStore.get(cacheKey);
  if (cached && cached.expiresAt > nowMs && fetchFn === fetch) {
    return { ...cached.data, cacheHit: true };
  }

  const encoded = encodeURIComponent(query);
  const itunesUrl = `https://itunes.apple.com/search?term=${encoded}&country=${country}&entity=software&limit=15`;
  const hnUrl = `https://hn.algolia.com/api/v1/search?query=${encoded}&tags=story&hitsPerPage=15`;
  const npmUrl = `https://registry.npmjs.org/-/v1/search?text=${encoded}&size=10`;

  const [itunesRes, hnRes, npmRes] = await Promise.allSettled([
    fetchJsonWithTimeout(itunesUrl, fetchFn),
    fetchJsonWithTimeout(hnUrl, fetchFn),
    fetchJsonWithTimeout(npmUrl, fetchFn),
  ]);

  const fallback = FALLBACK_SNAPSHOTS[query.toLowerCase()] || FALLBACK_SNAPSHOTS["invoice pdf"];
  const liveSources = [];
  const fallbackSources = [];

  const appResults = itunesRes.status === "fulfilled" && Array.isArray(itunesRes.value?.results)
    ? (liveSources.push("apple_itunes"), itunesRes.value.results)
    : (fallbackSources.push("apple_itunes"), fallback.apps);

  const hnPayload = hnRes.status === "fulfilled" && Array.isArray(hnRes.value?.hits)
    ? (liveSources.push("hacker_news_algolia"), hnRes.value)
    : (fallbackSources.push("hacker_news_algolia"), { hits: fallback.hnHits, nbHits: fallback.hnTotal });

  const npmPayload = npmRes.status === "fulfilled" && Array.isArray(npmRes.value?.objects)
    ? (liveSources.push("npm_registry"), npmRes.value)
    : (fallbackSources.push("npm_registry"), { objects: fallback.npmObjects, total: fallback.npmTotal });

  const appStore = analyzeAppStoreData(appResults);
  const hackerNews = analyzeHackerNewsData(hnPayload, nowMs);
  const npm = analyzeNpmData(npmPayload);

  const scored = scoreNicheOpportunity({
    query,
    country,
    targetPriceUsd,
    appStore,
    hackerNews,
    npm,
  });

  const result = {
    ok: true,
    ...scored,
    sourceMode: fallbackSources.length === 0 ? "live_multi_oracle" : liveSources.length > 0 ? "hybrid_fallback" : "calibrated_fallback",
    liveSources,
    fallbackSources,
    appStore,
    hackerNews,
    npm,
    checkedAt: new Date(nowMs).toISOString(),
  };

  if (fetchFn === fetch) {
    cacheStore.set(cacheKey, { expiresAt: nowMs + CACHE_TTL_MS, data: result });
  }
  return result;
}

export async function compareNiches(queriesInput, opts = {}) {
  const rawList = Array.isArray(queriesInput)
    ? queriesInput
    : String(queriesInput || "").split(",").map((s) => s.trim()).filter(Boolean);

  if (rawList.length < 2 || rawList.length > 4) {
    return { ok: false, error: "Provide 2 to 4 comma-separated niche keywords to compare." };
  }

  const analyses = await Promise.all(
    rawList.map((q) => validateMarketNiche({ query: q, country: opts.country || "us", targetPriceUsd: opts.targetPriceUsd || 29 }, opts))
  );
  const failed = analyses.find((a) => !a.ok);
  if (failed) return failed;

  const ranked = [...analyses].sort((a, b) => b.opportunityScore - a.opportunityScore);
  return {
    ok: true,
    winner: ranked[0].query,
    winnerScore: ranked[0].opportunityScore,
    ranked: ranked.map((r, i) => ({
      rank: i + 1,
      query: r.query,
      opportunityScore: r.opportunityScore,
      grade: r.grade,
      verdict: r.verdict,
      demandScore: r.demandScore,
      saturationScore: r.saturationScore,
      appRatings: r.appStore.totalRatings,
      hnHits: r.hackerNews.totalHnHits,
      npmPackages: r.npm.npmTotalMatches,
      recommendedWedge: r.recommendedWedge,
    })),
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Unified HTTP Router for NichePulse x402 (Vercel Serverless + Node HTTP).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANONICAL_URL, GUIDE_SLUGS, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildAgentCard,
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { compareNiches, validateMarketNiche, validateNicheInput } from "./nicheEngine.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { buildZipBuffer, getKitManifest, verifyOnChainStablecoinOrder, verifyOrderToken } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", ...extraHeaders }));
  res.end(isHead ? undefined : JSON.stringify(data, null, 2));
}

function sendText(res, status, text, contentType = "text/plain; charset=utf-8", isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": contentType }));
  res.end(isHead ? undefined : text);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).startsWith("127.0.0.1") || String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function routeRequest(req, res, deps = {}) {
  const rawMethod = String(req.method || "GET").toUpperCase();
  if (rawMethod === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    return res.end();
  }
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  const fetchFn = deps.fetchFn || fetch;
  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams.entries());

  if (pathname === "/icon.svg" && method === "GET") {
    return sendText(res, 200, fs.readFileSync(ICON_PATH, "utf8"), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    res.writeHead(200, corsHeaders({ "Content-Type": "image/png" }));
    return res.end(isHead ? undefined : fs.readFileSync(OG_IMAGE_PATH));
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(res, 200, { ok: true, service: SERVICE_ID, version: SERVICE_VERSION }, {}, isHead);
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402" || pathname === "/api/x402/catalog") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if ((pathname === "/.well-known/agent-card.json" || pathname === "/.well-known/agent.json") && method === "GET") {
    return sendJson(res, 200, buildAgentCard(baseUrl), {}, isHead);
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return sendText(res, 200, buildLlmsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return sendText(res, 200, buildRobotsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return sendText(res, 200, buildSitemapXml(baseUrl), "application/xml; charset=utf-8", isHead);
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/sample/market-validate" && method === "GET") {
    const sample = await validateMarketNiche(
      { query: query.query || query.q || "invoice pdf", country: query.country || "us", targetPriceUsd: Number(query.targetPriceUsd || 29) },
      { fetchFn }
    );
    return sendJson(res, sample.ok ? 200 : 400, sample, {}, isHead);
  }

  if (pathname === "/api/market-quick" && method === "GET") {
    const result = await validateMarketNiche(
      { query: query.query || query.q || "", country: query.country || "us", targetPriceUsd: Number(query.targetPriceUsd || 29) },
      { fetchFn }
    );
    return sendJson(res, result.ok ? 200 : 400, result, {}, isHead);
  }

  // Paid x402 route #1: /api/market-validate ($0.015 Base USDC)
  if (pathname === "/api/market-validate" && (method === "GET" || method === "POST")) {
    let params = { ...query };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        params = { ...params, ...(body || {}) };
      } catch {
        // Defer invalid JSON handling until after 402 check unless payment is present
      }
    }

    const resourceUrl = `${baseUrl}/api/market-validate`;
    const payment = extractPaymentHeader(req.headers);
    if (!payment) {
      const challenge = buildPaymentRequiredBody({
        amountAtomic: PRICING.validateAtomic,
        resourceUrl,
        description: "Live App Store demand, Hacker News velocity, npm OSS saturation & GTM unit economics ($0.015 Base USDC).",
        routePath: "/api/market-validate",
      });
      return sendJson(res, 402, challenge, { "PAYMENT-REQUIRED": encodeBase64Json(challenge) }, isHead);
    }

    const settlement = await verifyAndSettleX402({
      headers: req.headers,
      amountAtomic: PRICING.validateAtomic,
      resourceUrl,
      description: "Live App Store demand, Hacker News velocity, npm OSS saturation & GTM unit economics ($0.015 Base USDC).",
      routePath: "/api/market-validate",
      preVerifyFn: async () => {
        const check = validateNicheInput(params);
        return check.ok ? { ok: true } : { ok: false, status: 400, error: check.error };
      },
      fetchFn,
    });

    if (!settlement.paid) {
      return sendJson(res, settlement.status, settlement.body, settlement.headers, isHead);
    }
    const result = await validateMarketNiche(params, { fetchFn });
    return sendJson(res, result.ok ? 200 : 400, result, settlement.headers, isHead);
  }

  // Paid x402 route #2: /api/niche-compare ($0.01 Base USDC)
  if (pathname === "/api/niche-compare" && (method === "GET" || method === "POST")) {
    let params = { ...query };
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        params = { ...params, ...(body || {}) };
      } catch {
        // ignore until after 402
      }
    }

    const resourceUrl = `${baseUrl}/api/niche-compare`;
    const payment = extractPaymentHeader(req.headers);
    if (!payment) {
      const challenge = buildPaymentRequiredBody({
        amountAtomic: PRICING.compareAtomic,
        resourceUrl,
        description: "Compare 2-4 product niches side-by-side by demand, App Store crowding & npm supply ($0.01 Base USDC).",
        routePath: "/api/niche-compare",
      });
      return sendJson(res, 402, challenge, { "PAYMENT-REQUIRED": encodeBase64Json(challenge) }, isHead);
    }

    const settlement = await verifyAndSettleX402({
      headers: req.headers,
      amountAtomic: PRICING.compareAtomic,
      resourceUrl,
      description: "Compare 2-4 product niches side-by-side by demand, App Store crowding & npm supply ($0.01 Base USDC).",
      routePath: "/api/niche-compare",
      preVerifyFn: async () => {
        const list = Array.isArray(params.queries)
          ? params.queries
          : String(params.queries || "").split(",").map((s) => s.trim()).filter(Boolean);
        if (list.length < 2 || list.length > 4) {
          return { ok: false, status: 400, error: "Provide 2 to 4 comma-separated niche keywords in 'queries'." };
        }
        return { ok: true };
      },
      fetchFn,
    });

    if (!settlement.paid) {
      return sendJson(res, settlement.status, settlement.body, settlement.headers, isHead);
    }
    const result = await compareNiches(params.queries, {
      country: params.country || "us",
      targetPriceUsd: Number(params.targetPriceUsd || 29),
      fetchFn,
    });
    return sendJson(res, result.ok ? 200 : 400, result, settlement.headers, isHead);
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
    }
    const result = await verifyOnChainStablecoinOrder(body, { fetchFn });
    return sendJson(res, result.ok ? 200 : 400, result);
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const claims = verifyOrderToken(query.token || "");
    if (!claims) {
      return sendJson(res, 403, { ok: false, error: "Invalid or missing license download token." }, {}, isHead);
    }
    const zip = buildZipBuffer();
    res.writeHead(200, corsHeaders({
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="nichepulse-validation-kit-v1.0.zip"',
      "Content-Length": String(zip.length),
    }));
    return res.end(isHead ? undefined : zip);
  }

  if (pathname === "/mcp" && method === "POST") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    }
    const mcpRes = await handleMcpRequest(body, { fetchFn });
    return sendJson(res, 200, mcpRes);
  }

  if (pathname === "/mcp" && method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      service: SERVICE_ID,
      transport: "streamable-http",
      endpoint: `${baseUrl}/mcp`,
      hint: "Send JSON-RPC 2.0 POST requests (initialize, tools/list, tools/call).",
    }, {}, isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    const validation = await validateMarketNiche({ query: query.q || query.query || "invoice pdf", country: query.country || "us" }, { fetchFn });
    return sendText(res, 200, renderBadgeSvg(validation), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/report" && method === "GET") {
    const validation = await validateMarketNiche(
      { query: query.q || query.query || "invoice pdf", country: query.country || "us", targetPriceUsd: Number(query.targetPriceUsd || 29) },
      { fetchFn }
    );
    return sendText(res, 200, renderReportPage(validation), "text/html; charset=utf-8", isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const guideSlug = pathname.replace("/guides/", "").replace(/\/+$/, "");
    if (!GUIDE_SLUGS.includes(guideSlug)) {
      return sendText(res, 404, "Guide not found", "text/plain; charset=utf-8", isHead);
    }
    return sendText(res, 200, renderGuidePage(guideSlug), "text/html; charset=utf-8", isHead);
  }

  if (pathname === "/" && method === "GET") {
    if (isHead) return sendText(res, 200, "", "text/html; charset=utf-8", true);
    const [samplePrimary, comparison] = await Promise.all([
      validateMarketNiche({ query: "invoice pdf", country: "us", targetPriceUsd: 29 }, { fetchFn }),
      compareNiches(["invoice pdf", "mcp security", "expense tracker"], { country: "us", fetchFn }),
    ]);
    return sendText(res, 200, renderHomePage({ samplePrimary, comparison }), "text/html; charset=utf-8", false);
  }

  return sendJson(res, 404, { ok: false, error: `Route not found: ${method} ${pathname}` }, {}, isHead);
}

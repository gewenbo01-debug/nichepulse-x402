/**
 * Machine-readable discovery documents: x402, MCP, A2A Agent Card, OpenAPI, llms.txt, robots.txt & sitemap.xml.
 */

import {
  CANONICAL_URL,
  GUIDE_SLUGS,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { buildPaymentRequiredBody } from "./x402.js";

export function buildX402Discovery(baseUrl = CANONICAL_URL) {
  const paidChallenge = buildPaymentRequiredBody({
    amountAtomic: PRICING.validateAtomic,
    resourceUrl: `${baseUrl}/api/market-validate`,
    description:
      "Live App Store demand, Hacker News velocity, npm OSS saturation & GTM unit economics oracle ($0.015 Base USDC).",
    routePath: "/api/market-validate",
  });

  return {
    x402Version: 2,
    service: SERVICE_NAME,
    serviceId: SERVICE_ID,
    version: SERVICE_VERSION,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    resources: [
      `${baseUrl}/api/market-validate`,
      `${baseUrl}/api/niche-compare`,
      `${baseUrl}/api/market-quick`,
      `${baseUrl}/api/sample/market-validate`,
    ],
    sampleUrl: `${baseUrl}/api/sample/market-validate?query=invoice%20pdf&country=us`,
    accepts: paidChallenge.accepts,
    extensions: paidChallenge.extensions,
    mcp: `${baseUrl}/mcp`,
    agentCard: `${baseUrl}/.well-known/agent-card.json`,
    openapi: `${baseUrl}/openapi.json`,
    llms: `${baseUrl}/llms.txt`,
  };
}

export function buildMcpDiscovery(baseUrl = CANONICAL_URL) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    name: SERVICE_ID,
    title: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Live Apple App Store, Hacker News & npm market demand vs saturation oracle.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
  };
}

export function buildAgentCard(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_NAME,
    description:
      "Autonomous market validation and saturation oracle. Probes Apple App Store ratings, Hacker News launch density, and npm open-source supply to score SaaS and app opportunities.",
    url: `${baseUrl}/api/market-validate`,
    version: SERVICE_VERSION,
    provider: { organization: "Psyverse", url: "https://psyverse.fun" },
    documentationUrl: `${baseUrl}/llms.txt`,
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ["application/json", "text/plain"],
    defaultOutputModes: ["application/json"],
    skills: [
      {
        id: "market-demand-saturation-oracle",
        name: "App Store, Hacker News & npm Market Validation",
        description:
          "Score demand vs saturation (0-100), detect weak incumbents (<4.25 stars), and compute $10k/mo GTM unit economics.",
        tags: ["market-research", "saas-validation", "app-store", "hacker-news", "base-usdc"],
        examples: [
          "query=invoice%20pdf&country=us&targetPriceUsd=29",
          "queries=invoice%20pdf,mcp%20security&country=us",
        ],
      },
    ],
    payment: {
      protocol: "x402",
      priceUsd: PRICING.validateUsd,
      network: "eip155:8453",
      asset: "USDC",
      payTo: PAY_TO_ADDRESS,
    },
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key market validation & saturation oracle probing Apple App Store, Hacker News Algolia, and npm Registry.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Health check", responses: { 200: { description: "Service healthy" } } },
      },
      "/api/sample/market-validate": {
        get: {
          summary: "Free live sample market demand & saturation report",
          parameters: [
            { name: "query", in: "query", schema: { type: "string", default: "invoice pdf" } },
            { name: "country", in: "query", schema: { type: "string", default: "us" } },
          ],
          responses: { 200: { description: "Market demand scorecard" } },
        },
      },
      "/api/market-quick": {
        get: {
          summary: "Free market demand & saturation check",
          parameters: [
            { name: "query", in: "query", required: true, schema: { type: "string" } },
            { name: "country", in: "query", schema: { type: "string", default: "us" } },
            { name: "targetPriceUsd", in: "query", schema: { type: "number", default: 29 } },
          ],
          responses: { 200: { description: "Market validation verdict" } },
        },
      },
      "/api/market-validate": {
        get: {
          summary: "Paid ($0.015 Base USDC x402) Multi-Oracle Market Validation & GTM Economics",
          parameters: [
            { name: "query", in: "query", schema: { type: "string" } },
            { name: "country", in: "query", schema: { type: "string", default: "us" } },
            { name: "targetPriceUsd", in: "query", schema: { type: "number", default: 29 } },
          ],
          responses: {
            200: { description: "Full market scorecard" },
            402: { description: "x402 Payment Required ($0.015 Base USDC)" },
          },
        },
        post: {
          summary: "Paid ($0.015 Base USDC x402) Multi-Oracle Market Validation (POST)",
          responses: {
            200: { description: "Full market scorecard" },
            402: { description: "x402 Payment Required ($0.015 Base USDC)" },
          },
        },
      },
      "/api/niche-compare": {
        get: {
          summary: "Paid ($0.01 Base USDC x402) Side-by-Side 2-4 Niche Opportunity Ranking",
          parameters: [
            { name: "queries", in: "query", schema: { type: "string" } },
            { name: "country", in: "query", schema: { type: "string", default: "us" } },
          ],
          responses: {
            200: { description: "Ranked niche comparison" },
            402: { description: "x402 Payment Required ($0.01 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key market demand & saturation oracle probing Apple App Store, Hacker News Algolia, and npm Registry.

## Endpoints
- Free quick validation: GET ${baseUrl}/api/market-quick?query=invoice%20pdf&country=us
- Free sample JSON: GET ${baseUrl}/api/sample/market-validate
- Paid x402 validation ($0.015 Base USDC): GET/POST ${baseUrl}/api/market-validate
- Paid x402 niche comparator ($0.01 Base USDC): GET/POST ${baseUrl}/api/niche-compare
- Remote Streamable HTTP MCP: ${baseUrl}/mcp
- Local stdio MCP / CLI: npx -y github:gewenbo01-debug/nichepulse-x402 --stdio
- $29 Market Validation & GTM Kit ZIP: ${baseUrl}/#kit

## Payout Wallet
- Base / EVM USDC & USDT: ${PAY_TO_ADDRESS} (gewenbo.eth)
`;
}

export function buildRobotsTxt(baseUrl = CANONICAL_URL) {
  return `User-agent: *
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

export function buildSitemapXml(baseUrl = CANONICAL_URL) {
  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/report`,
    ...GUIDE_SLUGS.map((s) => `${baseUrl}/guides/${s}`),
  ];
  const entries = urls.map((u) => `  <url><loc>${u}</loc><changefreq>daily</changefreq></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

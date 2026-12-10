/**
 * Streamable HTTP + stdio MCP Server for NichePulse x402 (4 read-only annotated tools).
 */

import { SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { compareNiches, computeGtmEconomics, validateMarketNiche } from "./nicheEngine.js";

const READONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

export const MCP_TOOLS = [
  {
    name: "validate_market_niche",
    description:
      "Probe live Apple App Store ratings, Hacker News stories, and npm packages for a product keyword. Returns demandScore, saturationScore, opportunityScore (0-100), weak-incumbent signals, and recommended monetization wedge.",
    annotations: READONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: {
          type: "string",
          description: "Plain market keyword or niche phrase (e.g. 'invoice pdf', 'ai meeting notes').",
        },
        country: {
          type: "string",
          description: "App Store storefront country code (us, gb, de, jp, ca, au, sg, fr, cn).",
        },
        targetPriceUsd: {
          type: "number",
          description: "Target product price in USD for GTM unit economics (default 29).",
        },
      },
    },
  },
  {
    name: "compare_market_niches",
    description:
      "Compare 2 to 4 candidate market niches side-by-side and rank them by Blue-Ocean Opportunity Score.",
    annotations: READONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["queries"],
      properties: {
        queries: {
          type: "string",
          description: "Comma-separated list of 2 to 4 niche keywords (e.g. 'invoice pdf,mcp security').",
        },
        country: {
          type: "string",
          description: "App Store storefront country code (default us).",
        },
      },
    },
  },
  {
    name: "audit_appstore_saturation",
    description:
      "Return top Apple App Store incumbents, developer rating concentration %, and weak (<4.25 star) incumbent targets for a niche.",
    annotations: READONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: {
          type: "string",
          description: "Software niche keyword to inspect on the App Store.",
        },
        country: {
          type: "string",
          description: "Storefront country code (default us).",
        },
      },
    },
  },
  {
    name: "calculate_gtm_economics",
    description:
      "Compute customers needed, required monthly visitors, and Stripe vs Base USDC fee savings to reach a monthly revenue goal.",
    annotations: READONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["targetPriceUsd"],
      properties: {
        targetPriceUsd: {
          type: "number",
          description: "Product price in USD (e.g. 29).",
        },
        targetMonthlyUsd: {
          type: "number",
          description: "Monthly revenue target in USD (default 10000).",
        },
        opportunityScore: {
          type: "number",
          description: "Niche opportunity score 0-100 to calibrate assumed conversion rate (default 70).",
        },
      },
    },
  },
];

export async function handleMcpRequest(body, deps = {}) {
  if (!body || typeof body !== "object") {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } };
  }

  const { id = null, method, params = {} } = body;
  const fetchFn = deps.fetchFn || fetch;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVICE_NAME, title: SERVICE_ID, version: SERVICE_VERSION },
      },
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      let payload;
      if (toolName === "validate_market_niche") {
        payload = await validateMarketNiche(
          { query: args.query, country: args.country || "us", targetPriceUsd: args.targetPriceUsd ?? 29 },
          { fetchFn }
        );
      } else if (toolName === "compare_market_niches") {
        payload = await compareNiches(args.queries, { country: args.country || "us", fetchFn });
      } else if (toolName === "audit_appstore_saturation") {
        const res = await validateMarketNiche({ query: args.query, country: args.country || "us" }, { fetchFn });
        payload = res.ok
          ? {
              ok: true,
              query: res.query,
              country: res.country,
              sourceMode: res.sourceMode,
              appStore: res.appStore,
            }
          : res;
      } else if (toolName === "calculate_gtm_economics") {
        payload = {
          ok: true,
          ...computeGtmEconomics({
            targetPriceUsd: args.targetPriceUsd,
            targetMonthlyUsd: args.targetMonthlyUsd ?? 10000,
            opportunityScore: args.opportunityScore ?? 70,
          }),
        };
      } else {
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } };
      }

      if (payload && payload.ok === false) {
        return {
          jsonrpc: "2.0",
          id,
          result: { isError: true, content: [{ type: "text", text: JSON.stringify(payload) }] },
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: err?.message || "Tool execution failed" }] },
      };
    }
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

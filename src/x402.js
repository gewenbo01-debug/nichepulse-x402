/**
 * x402 Payment Required (v2 + v1 normalized) verification & settlement via PayAI Facilitator on Base Mainnet.
 */

import { BASE_USDC_ADDRESS, FACILITATOR_URL, PAYMENT_PORTAL, PAY_TO_ADDRESS } from "./config.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
    scheme: "exact",
    network: "eip155:8453",
    amount: String(amountAtomic),
    asset: BASE_USDC_ADDRESS,
    payTo: PAY_TO_ADDRESS,
    maxTimeoutSeconds: 120,
    extra: {
      name: "USD Coin",
      version: "2",
      resource: resourceUrl,
      description,
    },
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  routePath = "/api/market-validate",
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const isCompare = routePath.includes("niche-compare");

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: "NichePulse x402",
        discoverable: true,
        category: "data",
        tags: [
          "market-research",
          "saas-validation",
          "app-store",
          "hacker-news",
          "npm-supply",
          "indie-hacker",
          "base-usdc",
          "mcp",
          "x402",
        ],
        info: {
          input: isCompare
            ? {
                type: "http",
                method: "GET",
                queryParams: { queries: "invoice pdf,mcp security", country: "us" },
                headers: { "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)" },
              }
            : {
                type: "http",
                method: "GET",
                queryParams: {
                  query: "invoice pdf",
                  country: "us",
                  targetPriceUsd: "29",
                },
                headers: { "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)" },
              },
          output: {
            type: "json",
            example: isCompare
              ? {
                  winner: "mcp security",
                  winnerScore: 84,
                  ranked: [{ rank: 1, query: "mcp security", opportunityScore: 84, grade: "A" }],
                }
              : {
                  query: "invoice pdf",
                  opportunityScore: 72,
                  grade: "B",
                  verdict: "WEDGE_AND_UNDERCUT",
                  demandScore: 86,
                  saturationScore: 68,
                },
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: "GET" },
                queryParams: isCompare
                  ? {
                      type: "object",
                      properties: {
                        queries: { type: "string", description: "2 to 4 comma-separated niche keywords" },
                        country: { type: "string", description: "App Store country code (us, gb, de, jp, ca)" },
                      },
                    }
                  : {
                      type: "object",
                      properties: {
                        query: { type: "string", description: "Product niche or keyword to validate" },
                        country: { type: "string", description: "App Store storefront code (default us)" },
                        targetPriceUsd: { type: "string", description: "Target product price in USD (default 29)" },
                      },
                    },
              },
              required: ["method"],
            },
            output: {
              type: "object",
              properties: { type: { type: "string", const: "json" }, example: { type: "object" } },
            },
          },
        },
      },
    },
    links: {
      paymentPortal: PAYMENT_PORTAL,
      facilitator: FACILITATOR_URL,
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function extractPaymentHeader(headers = {}) {
  const normalized = {};
  for (const [k, v] of Object.entries(headers || {})) {
    normalized[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
  }
  const raw = normalized["payment-signature"] || normalized["x-payment"] || "";
  if (!raw || typeof raw !== "string") return null;
  try {
    const trimmed = raw.trim();
    const jsonText = trimmed.startsWith("{")
      ? trimmed
      : Buffer.from(trimmed, "base64").toString("utf8");
    const parsed = JSON.parse(jsonText);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function normalizePaymentPayload(paymentPayload) {
  if (!paymentPayload || typeof paymentPayload !== "object") return paymentPayload;
  if (paymentPayload.accepted && paymentPayload.accepted.network) return paymentPayload;
  return {
    ...paymentPayload,
    x402Version: paymentPayload.x402Version || 2,
    accepted: {
      scheme: paymentPayload.scheme || "exact",
      network: paymentPayload.network || "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
    },
  };
}

export async function verifyAndSettleX402({
  headers,
  amountAtomic,
  resourceUrl,
  description,
  routePath,
  preVerifyFn,
  fetchFn = fetch,
}) {
  const challengeBody = buildPaymentRequiredBody({
    amountAtomic,
    resourceUrl,
    description,
    routePath,
  });
  const paymentPayload = extractPaymentHeader(headers);

  if (!paymentPayload) {
    return {
      paid: false,
      status: 402,
      headers: {
        "PAYMENT-REQUIRED": encodeBase64Json(challengeBody),
        "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
      },
      body: challengeBody,
    };
  }

  if (typeof preVerifyFn === "function") {
    const preCheck = await preVerifyFn();
    if (preCheck && preCheck.ok === false) {
      return {
        paid: false,
        status: preCheck.status || 400,
        headers: {},
        body: { ok: false, error: preCheck.error || "Invalid request input before settlement" },
      };
    }
  }

  const normalizedPayload = normalizePaymentPayload(paymentPayload);
  const paymentRequirements = buildPaymentRequirements({
    amountAtomic,
    resourceUrl,
    description,
  });

  try {
    const verifyRes = await fetchFn(`${FACILITATOR_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        x402Version: normalizedPayload.x402Version || 2,
        paymentPayload: normalizedPayload,
        paymentRequirements,
      }),
    });
    const verifyJson = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyJson.isValid) {
      return {
        paid: false,
        status: 402,
        headers: {
          "PAYMENT-REQUIRED": encodeBase64Json(challengeBody),
          "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
        },
        body: {
          ...challengeBody,
          error: "Payment verification failed",
          invalidReason: verifyJson.invalidReason || verifyJson.error || `HTTP ${verifyRes.status}`,
        },
      };
    }

    const settleRes = await fetchFn(`${FACILITATOR_URL}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        x402Version: normalizedPayload.x402Version || 2,
        paymentPayload: normalizedPayload,
        paymentRequirements,
      }),
    });
    const settleJson = await settleRes.json().catch(() => ({}));
    if (!settleRes.ok || settleJson.success === false) {
      return {
        paid: false,
        status: 402,
        headers: {
          "PAYMENT-REQUIRED": encodeBase64Json(challengeBody),
          "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
        },
        body: {
          ...challengeBody,
          error: "Payment settlement failed",
          invalidReason: settleJson.errorReason || settleJson.error || `HTTP ${settleRes.status}`,
        },
      };
    }

    const encodedReceipt = encodeBase64Json({
      success: true,
      transaction: settleJson.transaction || settleJson.txHash || "",
      network: "eip155:8453",
      payer: settleJson.payer || verifyJson.payer || "",
    });
    return {
      paid: true,
      payer: settleJson.payer || verifyJson.payer || "",
      transaction: settleJson.transaction || settleJson.txHash || "",
      headers: {
        "PAYMENT-RESPONSE": encodedReceipt,
        "X-PAYMENT-RESPONSE": encodedReceipt,
        "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
      },
    };
  } catch (err) {
    return {
      paid: false,
      status: 502,
      headers: {},
      body: { ok: false, error: `Facilitator unreachable: ${err?.message || "network error"}` },
    };
  }
}

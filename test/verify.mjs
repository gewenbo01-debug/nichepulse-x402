import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import {
  analyzeAppStoreData,
  analyzeHackerNewsData,
  analyzeNpmData,
  compareNiches,
  computeGtmEconomics,
  validateMarketNiche,
  validateNicheInput,
} from "../src/nicheEngine.js";
import { handleMcpRequest } from "../src/mcp.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, evaluateReceiptLogs, issueOrderToken, verifyOrderToken } from "../src/txVerifier.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";

function makeMockFetch() {
  return async (url) => {
    const u = String(url);
    if (u.includes("itunes.apple.com/search")) {
      return new Response(
        JSON.stringify({
          resultCount: 3,
          results: [
            { trackName: "Invoice Pro", artistName: "Acme Billing", averageUserRating: 4.8, userRatingCount: 42000, price: 0, trackViewUrl: "https://apps.apple.com/us/app/id1", releaseDate: "2018-01-01T00:00:00Z" },
            { trackName: "Clunky Receipt", artistName: "Legacy Soft", averageUserRating: 3.7, userRatingCount: 1800, price: 4.99, trackViewUrl: "https://apps.apple.com/us/app/id2", releaseDate: "2019-05-01T00:00:00Z" },
            { trackName: "BillFast", artistName: "Solo Dev", averageUserRating: 4.1, userRatingCount: 650, price: 0, trackViewUrl: "https://apps.apple.com/us/app/id3", releaseDate: "2022-03-01T00:00:00Z" },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (u.includes("hn.algolia.com/api/v1/search")) {
      return new Response(
        JSON.stringify({
          nbHits: 280,
          hits: [
            { objectID: "101", title: "Why invoicing tools charge too much", points: 185, num_comments: 64, created_at: new Date(Date.now() - 10 * 86400000).toISOString(), url: "https://news.ycombinator.com/item?id=101" },
            { objectID: "102", title: "Show HN: Minimalist PDF receipt engine", points: 92, num_comments: 21, created_at: new Date(Date.now() - 25 * 86400000).toISOString(), url: "https://news.ycombinator.com/item?id=102" },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (u.includes("registry.npmjs.org/-/v1/search")) {
      return new Response(
        JSON.stringify({
          total: 140,
          objects: [
            { package: { name: "micro-invoice", version: "1.2.0", description: "Tiny PDF invoice builder" }, score: { detail: { quality: 0.88, popularity: 0.62, maintenance: 0.8 } } },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response("{}", { status: 404 });
  };
}

async function runTests() {
  // 1. Input validation & SSRF rejection
  assert.equal(validateNicheInput({ query: "invoice pdf" }).ok, true);
  assert.equal(validateNicheInput({ query: "http://169.254.169.254/latest" }).ok, false);
  assert.equal(validateNicheInput({ query: "" }).ok, false);
  assert.equal(validateNicheInput({ query: "invoice pdf", country: "zz" }).ok, false);

  // 2. Unit analyzers & GTM math
  const appStats = analyzeAppStoreData([
    { trackName: "A", artistName: "Dev1", averageUserRating: 4.8, userRatingCount: 10000, price: 0 },
    { trackName: "B", artistName: "Dev2", averageUserRating: 3.9, userRatingCount: 500, price: 9.99 },
  ]);
  assert.equal(appStats.incumbentCount, 2);
  assert.equal(appStats.weakIncumbentCount, 1);
  assert.equal(appStats.paidAppsCount, 1);

  const hnStats = analyzeHackerNewsData({
    nbHits: 55,
    hits: [{ title: "Show HN: Test", points: 50, num_comments: 12, created_at: new Date().toISOString() }],
  });
  assert.equal(hnStats.showHnCount, 1);
  assert.equal(hnStats.recent180dCount, 1);

  const npmStats = analyzeNpmData({ total: 42, objects: [{ package: { name: "x", version: "1.0.0" }, score: { detail: { popularity: 0.5 } } }] });
  assert.equal(npmStats.npmTotalMatches, 42);

  const econ = computeGtmEconomics({ targetPriceUsd: 29, targetMonthlyUsd: 10000, opportunityScore: 78 });
  assert.equal(econ.customersNeeded, 345);
  assert.ok(econ.monthlyFeeLeakSavedUsd > 300);

  // 3. Multi-oracle validation & comparison
  const mockFetch = makeMockFetch();
  const val = await validateMarketNiche({ query: "invoice pdf", country: "us", targetPriceUsd: 29 }, { fetchFn: mockFetch });
  assert.equal(val.ok, true);
  assert.equal(val.sourceMode, "live_multi_oracle");
  assert.ok(val.opportunityScore > 0 && val.opportunityScore <= 98);
  assert.equal(val.weakIncumbentBonus, 10);

  const cmp = await compareNiches(["invoice pdf", "mcp security"], { fetchFn: mockFetch });
  assert.equal(cmp.ok, true);
  assert.equal(cmp.ranked.length, 2);

  // 4. ZIP build & Arbitrum USDT receipt evaluation + HMAC token
  const zip = buildZipBuffer();
  assert.equal(zip.slice(0, 2).toString(), "PK");
  const arbCfg = EVM_PAYMENT_CHAINS.arbitrum;
  const paddedTo = "0x000000000000000000000000" + PAY_TO_ADDRESS.slice(2).toLowerCase();
  const paddedFrom = "0x000000000000000000000000" + "1111111111111111111111111111111111111111";
  const receiptEval = evaluateReceiptLogs({
    receipt: {
      status: "0x1",
      logs: [{
        address: arbCfg.tokens.USDT.address,
        topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", paddedFrom, paddedTo],
        data: "0x" + (29_000_000n).toString(16),
      }],
    },
    chainCfg: arbCfg,
  });
  assert.equal(receiptEval.matched, true);
  assert.equal(receiptEval.symbol, "USDT");
  assert.equal(receiptEval.amountUsd, 29);

  const tok = issueOrderToken({ payer: "0xabc", chain: "arbitrum", txHash: "0x" + "a".repeat(64), amountUsd: 29 });
  assert.equal(verifyOrderToken(tok).amountUsd, 29);
  assert.equal(verifyOrderToken(tok + "tamper"), null);

  // 5. MCP protocol & read-only annotations
  const listRes = await handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.equal(listRes.result.tools.length, 4);
  for (const t of listRes.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
  }
  const callRes = await handleMcpRequest(
    { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "validate_market_niche", arguments: { query: "invoice pdf" } } },
    { fetchFn: mockFetch }
  );
  assert.equal(callRes.result.isError, undefined);

  // 6. HTTP Router integration (402-first, HEAD /, discovery, kit download)
  const server = http.createServer((req, res) => routeRequest(req, res, { fetchFn: mockFetch }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const r402 = await fetch(`${base}/api/market-validate`);
    assert.equal(r402.status, 402);
    assert.ok(r402.headers.get("payment-required"));
    assert.ok(r402.headers.get("access-control-expose-headers")?.includes("PAYMENT-REQUIRED"));

    const r402Post = await fetch(`${base}/api/niche-compare`, { method: "POST", body: "{}" });
    assert.equal(r402Post.status, 402);

    const rHead = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(rHead.status, 200);

    const rGuide = await fetch(`${base}/guides/how-to-validate-micro-saas-demand-2026`);
    assert.equal(rGuide.status, 200);

    const rBadge = await fetch(`${base}/badge.svg?q=invoice%20pdf`);
    assert.equal(rBadge.status, 200);
    assert.ok((await rBadge.text()).includes("<svg"));

    const rDisc = await fetch(`${base}/.well-known/x402.json`);
    assert.equal(rDisc.status, 200);

    const rZip = await fetch(`${base}/api/download-kit?token=${encodeURIComponent(tok)}`);
    assert.equal(rZip.status, 200);
    const zipBuf = Buffer.from(await rZip.arrayBuffer());
    assert.equal(zipBuf.slice(0, 2).toString(), "PK");
  } finally {
    server.close();
  }

  // 7. stdio CLI round-trip
  const cliOut = spawnSync("node", ["bin/cli.mjs", "--stdio"], {
    input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n",
    encoding: "utf8",
  });
  assert.equal(cliOut.status, 0);
  const parsedCli = JSON.parse(cliOut.stdout.trim());
  assert.equal(parsedCli.result.tools.length, 4);

  console.log("ALL NICHEPULSE TESTS PASSED (7/7 suites)");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * NichePulse x402 CLI & Local stdio MCP Server.
 * Usage:
 *   npx -y github:gewenbo01-debug/nichepulse-x402 --stdio
 *   npx -y github:gewenbo01-debug/nichepulse-x402 --validate "invoice pdf" --country us
 *   npx -y github:gewenbo01-debug/nichepulse-x402 --compare "invoice pdf,mcp security"
 */

import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import { compareNiches, validateMarketNiche } from "../src/nicheEngine.js";

function parseArgs(argv) {
  const out = { stdio: false, compare: "", query: "invoice pdf", country: "us", price: 29 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--stdio") out.stdio = true;
    else if ((a === "--validate" || a === "--scan") && argv[i + 1]) out.query = argv[++i];
    else if (a === "--compare" && argv[i + 1]) out.compare = argv[++i];
    else if (a === "--country" && argv[i + 1]) out.country = argv[++i];
    else if (a === "--price" && argv[i + 1]) out.price = Number(argv[++i]);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

if (args.stdio) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const res = await handleMcpRequest(req);
      process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.compare) {
  const out = await compareNiches(args.compare, { country: args.country, targetPriceUsd: args.price });
  if (!out.ok) {
    console.error(JSON.stringify(out, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify(out, null, 2));
} else {
  const result = await validateMarketNiche({ query: args.query, country: args.country, targetPriceUsd: args.price });
  if (!result.ok) {
    console.error(JSON.stringify(result, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify(result, null, 2));
}

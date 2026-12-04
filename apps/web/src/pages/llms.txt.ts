import type { APIRoute } from "astro";
import { CHAIN_REGISTRY, type ChainConfig } from "@gately/shared";

function formatChainLink(baseUrl: string, chain: ChainConfig): string {
  const modeTag = chain.pooledSupported
    ? "Custodial + Non-Custodial"
    : "Non-Custodial only (pooledSupported: false)";
  const minimums = chain.assets
    .map((a) => `${a.minInvoiceAmount} ${a.symbol}`)
    .join(", ");
  return `- [${chain.name} (${chain.standard})](${baseUrl}/${chain.seoSlug}): ${modeTag}; ${chain.requiredConfirmations} confirmation${chain.requiredConfirmations === 1 ? "" : "s"} (~${chain.avgConfirmSeconds}s); minimums: ${minimums}.`;
}

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() ?? "https://gately.top").replace(/\/+$/, "");
  const chainLines = CHAIN_REGISTRY.map((chain) =>
    formatChainLink(baseUrl, chain)
  ).join("\n");

  const body = `# Gately (gately.top)

> Multi-chain crypto payment gateway with Custodial Mode (0.5% + gas), Non-Custodial Mode ($1 one-time, 0% ongoing fee forever), and Hybrid Mode across 8 EVM, TRON, TON, and UTXO networks.

Gately provides a REST API (\`https://api.gately.top\`), HMAC-SHA256 webhooks, and hosted checkout (\`https://pay.gately.top\`). All monetary amounts are exact decimal strings. Invoices have a 15-minute payment window.

## Documentation & Discovery

- [Full LLM Reference](${baseUrl}/llms-full.txt): Complete inline API reference, all 8 chains with contract addresses, decimals, minimums, confirmations, webhook HMAC-SHA256 verification, rate limits, and error codes.
- [Live Chains Endpoint](https://api.gately.top/v1/chains): \`GET https://api.gately.top/v1/chains\` returns live supported chains, assets, minimums, and confirmation requirements.
- [Developer Documentation](${baseUrl}/docs): Interactive REST API v1 docs with cURL, Node.js, Python, Go, and Java examples.

## Settlement Modes & Pricing

- **Custodial Mode (\`pooled\`)**: \`0.5% + gas\` per settled payment, \`0.2 USDT\` minimum invoice, up to 10 concurrent open invoices per merchant, no gas pre-funding required. Supported on BSC, opBNB, Base, Polygon, and TON.
- **Non-Custodial Mode (\`dedicated\`)**: \`$1\` one-time activation fee, \`0%\` ongoing platform fee forever, isolated BIP-39 HD seed wallet (AES-256-GCM) per merchant with user-managed gas. Supported on all 8 networks; **required** for TRON, Ethereum, and Litecoin (\`pooledSupported: false\`).
- **Hybrid Mode (\`hybrid\`)**: Available after \`$1\` Non-Custodial activation; routes per invoice via optional \`tier\` (\`"pooled"\` or \`"dedicated"\`) or auto-routes by chain.

## Supported Networks (from CHAIN_REGISTRY)

${chainLines}

## REST API Quick Reference (\`https://api.gately.top\`)

- **Authentication**: Pass \`Authorization: Bearer gtl_live_...\` or \`X-API-Key: gtl_live_...\`.
- \`GET /v1/chains\` — List supported chains, assets, contracts, decimals, minimums, and confirmations.
- \`POST /v1/invoices\` — Create a fixed hosted/direct invoice (\`chain\`, \`asset\`, \`fiat_amount\`) or flexible hosted checkout (omit \`chain\` & \`asset\`). Pass \`webhook_id\` to receive webhook events.
- \`GET /v1/checkout/{id}\` & \`POST /v1/checkout/{id}/select\` — Fetch checkout session state or select chain & asset on a flexible checkout.
- \`PUT /v1/merchant/settlement-mode\` — Switch between \`"custodial"\`, \`"non_custodial"\`, and \`"hybrid"\` (returns \`402\` if Non-Custodial is not activated).
- \`GET /v1/merchant/chains/balances\` — Live Non-Custodial index-0 on-chain balances and \`low_gas\` status per activated chain.
- \`POST /v1/merchant/topup\` — Custodial Autopay Top-Up (\`>= $0.50\`, \`0%\` platform fee, sweep gas when HD-derived).
- \`POST /v1/merchant/transfer\` — Transfer funds between merchant balances/wallets.
- \`GET/POST/DELETE /v1/merchant/webhooks\` — Manage webhook endpoints. **No-fallback rule**: webhooks fire only when \`webhook_id\` is explicitly set on \`POST /v1/invoices\`.
- \`POST /v1/payouts\` — Trigger withdrawals; requires \`Idempotency-Key\` header.
- **Rate Limits & Errors**: \`120/min\` general API, \`15/min\` on \`/v1/auth/*\`, \`429 Too Many Requests\` with \`Retry-After: 60\`; \`402 Payment Required\` when Non-Custodial activation is required.

## Optional

- [Gately vs NOWPayments](${baseUrl}/compare/nowpayments): Fee, custody, and chain comparison against NOWPayments.
- [Gately vs Cryptomus](${baseUrl}/compare/cryptomus): Fee, custody, and API comparison against Cryptomus.
- [Gately vs BTCPay Server](${baseUrl}/compare/btcpay): Managed vs self-hosted comparison against BTCPay Server.
- [Telegram Mini App & Bot TON / Jetton Payments](${baseUrl}/use-cases/telegram-ton-payments): Guide for accepting TON and USDT Jetton in Telegram bots and Mini Apps.
- [SaaS & API Billing with Multi-Chain USDT](${baseUrl}/use-cases/saas-usdt-billing): Guide for recurring SaaS and API billing with multi-chain USDT.
- [Merchant Dashboard](https://app.gately.top): Manage API keys, webhooks, settlement modes, and payouts.
- [Hosted Checkout](https://pay.gately.top): Hosted multi-chain checkout app.
- [Sitemap](${baseUrl}/sitemap.xml): XML sitemap of public marketing and documentation pages.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};

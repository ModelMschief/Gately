import type { APIRoute } from "astro";
import { CHAIN_REGISTRY, type ChainConfig } from "@gately/shared";

function formatChainDetail(baseUrl: string, chain: ChainConfig): string {
  const custodySupport = chain.pooledSupported
    ? "Custodial (`pooledSupported: true`) & Non-Custodial (`dedicatedSupported: true`)"
    : "Non-Custodial only (`pooledSupported: false`, `dedicatedSupported: true`)";

  const assetRows = chain.assets
    .map((asset) => {
      const contract = asset.isNative
        ? "native"
        : asset.contractAddress ?? "n/a";
      return `  - \`${asset.symbol}\` (${asset.name}): contract=\`${contract}\`, decimals=\`${asset.decimals}\`, minInvoiceAmount=\`${asset.minInvoiceAmount} ${asset.symbol}\``;
    })
    .join("\n");

  return `### ${chain.name} (\`id: "${chain.id}"\`)
- **Standard**: ${chain.standard} | **Family**: \`${chain.family}\` | **Native Gas**: \`${chain.nativeSymbol}\`
- **Custody Support**: ${custodySupport}
- **Confirmations**: \`${chain.requiredConfirmations}\` (~${chain.avgConfirmSeconds}s average)
- **Docs Page**: ${baseUrl}/${chain.seoSlug}
- **Assets**:
${assetRows}`;
}

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() ?? "https://gately.top").replace(/\/+$/, "");
  const chainsSection = CHAIN_REGISTRY.map((chain) =>
    formatChainDetail(baseUrl, chain)
  ).join("\n\n");

  const body = `# Gately (gately.top) — Full Technical & API Reference

> Multi-chain crypto payment gateway with Custodial Mode (0.5% + gas), Non-Custodial Mode ($1 one-time, 0% ongoing fee forever), and Hybrid Mode across 8 EVM, TRON, TON, and UTXO networks.

- **Marketing & Docs**: ${baseUrl}
- **REST API Base URL**: \`https://api.gately.top\`
- **Hosted Checkout**: \`https://pay.gately.top\`
- **Merchant Dashboard**: \`https://app.gately.top\`
- **Live Chains Endpoint**: \`GET https://api.gately.top/v1/chains\`
- **Invoice Window**: Strict 15-minute payment expiry across webhook monitoring and fallback RPC polling. All monetary amounts are formatted as exact decimal strings.

---

## 1. Settlement Modes & Pricing

1. **Custodial Mode (\`tier: "pooled"\`)**
   - **Fee**: \`0.5% + gas\` per settled payment (and on custodial payouts).
   - **Minimums & Limits**: \`0.2 USDT\` minimum invoice, up to **10 concurrent open invoices** per merchant, no gas pre-funding required.
   - **Address Derivation**: Unique HD per-invoice deposit address derived from the platform master seed (\`derivation_index\`, queued in \`sweep_jobs\`), or legacy 4-decimal suffix / TON \`memo_tag\` fallback.
   - **Supported Chains**: BSC, opBNB, Base, Polygon, TON.

2. **Non-Custodial Mode (\`tier: "dedicated"\`)**
   - **Fee**: \`$1\` one-time activation fee, \`0%\` ongoing platform fee forever.
   - **Wallet Architecture**: Isolated BIP-39 seed wallet per merchant encrypted at rest with **AES-256-GCM**. Every invoice derives a unique per-invoice HD address; funds never mix with any shared pool.
   - **Gas**: User-managed native gas (\`TRX\`, \`ETH\`, \`BNB\`, \`POL\`, \`TON\`, \`LTC\`).
   - **Supported Chains**: All 8 networks. **Required** for TRON, Ethereum, and Litecoin (\`pooledSupported: false\`).

3. **Hybrid Mode (\`settlement_mode: "hybrid"\`)**
   - Unlocks after the \`$1\` Non-Custodial activation.
   - Pass optional \`tier\` (\`"pooled"\` or \`"dedicated"\`) on \`POST /v1/invoices\`, or omit \`tier\` to let Gately auto-route to the optimal mode for that chain.

---

## 2. Authentication

Generate an API key in the Merchant Dashboard (\`https://app.gately.top\`) and send it in either header:

- \`Authorization: Bearer gtl_live_your_api_key\`
- \`X-API-Key: gtl_live_your_api_key\`

---

## 3. Supported Chains, Contracts, Decimals, Minimums & Confirmations

Generated directly from \`CHAIN_REGISTRY\` (\`@gately/shared\`):

${chainsSection}

---

## 4. REST API Endpoints (\`https://api.gately.top\`)

### Chains
- \`GET /v1/chains\`
  - Public endpoint returning live chain configurations, supported assets, contract addresses, decimals, minimums, and \`requiredConfirmations\`.

### Invoices
- \`POST /v1/invoices\`
  - **Fixed Hosted Checkout / Direct Wallet**: Pass \`fiat_amount\`, \`chain\`, \`asset\`, optional \`external_id\`, \`webhook_id\`, \`redirect_url\`, and (in Hybrid mode) optional \`tier\` (\`"pooled"\` | \`"dedicated"\`). Returns \`id\`, \`checkout_url\`, \`deposit_address\`, \`expected_amount\`, optional \`memo_tag\`, and \`expires_at\`.
  - **Flexible Hosted Checkout**: Pass \`fiat_amount\` and omit \`chain\` and \`asset\`. The customer selects chain & token at \`checkout_url\` before the deposit address and quote are generated.
- \`GET /v1/invoices/{id}\`
  - Retrieve live invoice status (\`pending\`, \`confirming\`, \`paid\`, \`underpaid\`, \`overpaid\`, \`expired\`, \`cancelled\`), \`confirmations\`, \`required_confirmations\`, \`paid_amount\`, \`fee_amount\`, \`net_amount\`, and \`tx_hash\`.

### Hosted Checkout Session
- \`GET /v1/checkout/{id}\`
  - Fetch public checkout session state for an invoice or activation checkout.
- \`POST /v1/checkout/{id}/select\`
  - Select \`chain\` and \`asset\` on a flexible checkout session to lock the quote and derive the deposit address.

### Settlement Mode & Non-Custodial Activation
- \`PUT /v1/merchant/settlement-mode\`
  - Body: \`{ "settlement_mode": "custodial" | "non_custodial" | "hybrid" }\`.
  - Returns \`402 Payment Required\` if Non-Custodial is not yet activated.
- \`GET /v1/merchant/non-custodial/status\` — Check Non-Custodial activation status across chains.
- \`POST /v1/merchant/non-custodial/checkout\` — Create a \`$1\` one-time activation checkout session.
- \`POST /v1/merchant/non-custodial/checkout/{id}/cancel\` — Cancel an open activation checkout.
- \`POST /v1/merchant/non-custodial/activate\` & \`POST /v1/merchant/chains/{chain}/activate\` — Finalize Non-Custodial or per-chain activation.

### Balances, Top-Up & Transfers
- \`GET /v1/merchant/balances\`
  - Returns internal double-entry Custodial ledger balances per \`chain\` and \`asset\`.
- \`GET /v1/merchant/chains/balances\`
  - Queries live Non-Custodial index-0 on-chain balances for each activated chain, returning \`{ wallets: [{ chain, address, native_symbol, native_balance, low_gas, balances }] }\`.
- \`POST /v1/merchant/topup\`
  - Body: \`{ "chain": "bsc", "asset": "USDT", "fiat_amount": 10.00 }\`.
  - Custodial Autopay Top-Up with \`$0.50\` minimum clamp, \`0%\` platform fee (\`fee_amount: "0"\`), any-amount settlement, and sweep gas when HD-derived (\`sweep_jobs\`).
- \`POST /v1/merchant/transfer\`
  - Transfer funds between merchant balances/wallets.

### Webhooks (No-Fallback Rule)
- \`GET /v1/merchant/webhooks\` — List registered webhook endpoints.
- \`POST /v1/merchant/webhooks\` — Body: \`{ "url": "https://yourstore.com/webhooks/gately" }\`. Returns \`id\` and signing \`secret\`.
- \`DELETE /v1/merchant/webhooks/{id}\` — Remove a webhook endpoint.
- \`POST /v1/merchant/webhooks/{id}/test\` — Trigger a signed \`webhook.test\` delivery.
- **No-Fallback Rule**: Webhooks are **only** delivered when \`webhook_id\` is explicitly passed on \`POST /v1/invoices\`. There is no fallback to a legacy merchant-level \`webhook_url\`.

### Payouts
- \`POST /v1/payouts\`
  - **Required Header**: \`Idempotency-Key: <unique-key>\` (prevents duplicate broadcasts on retries).
  - Body: \`{ "chain": "tron", "asset": "USDT", "to_address": "...", "amount": "25.00" }\`.
  - **Custodial Payouts**: \`0.5% + estimated EVM native gas\` debited upfront from the internal ledger.
  - **Non-Custodial Payouts**: \`0%\` platform fee; performs a live on-chain native gas balance pre-check (\`native_balance <= 0\` is rejected with \`400 Bad Request\`).

---

## 5. Webhook HMAC-SHA256 Verification

Incoming webhook deliveries include:
- \`X-Gately-Event\`: \`invoice.paid\` | \`invoice.overpaid\` | \`invoice.underpaid\` | \`webhook.test\`
- \`X-Gately-Signature\`: lowercase hex HMAC-SHA256 digest of the raw request body signed with your webhook \`secret\`.

Deliveries retry with exponential backoff on non-2xx responses.

### Node.js Verification
\`\`\`js
import crypto from "node:crypto";

export function verifyGatelyWebhook(rawBody, signature, secret) {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
\`\`\`

### Python Verification
\`\`\`python
import hmac, hashlib

def verify_gately_webhook(raw_body: bytes, signature: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature, expected)
\`\`\`

---

## 6. Rate Limits

Fixed-window per-IP rate limits (resolved from Cloudflare's \`CF-Connecting-IP\` header), backed by Redis with automatic in-memory fail-open fallback:
- **General API**: \`120\` requests per minute per IP.
- **Auth Endpoints (\`/v1/auth/*\`)**: \`15\` requests per minute per IP.
- **Exceeded Response**: HTTP \`429 Too Many Requests\`, header \`Retry-After: 60\`, body \`{"error": "rate limit exceeded"}\`.
- **Custodial Concurrency Cap**: Maximum \`10\` concurrent open invoices per merchant in Custodial Mode.

---

## 7. Error Codes

All errors return JSON \`{"error": "human-readable message"}\`:

- \`400 Bad Request\`: Invalid JSON, unsupported chain/asset, below \`0.2 USDT\` custodial minimum (or \`$0.50\` top-up minimum), 10 open custodial invoice cap reached, insufficient native gas on Non-Custodial payout, missing \`Idempotency-Key\`, or invalid destination address.
- \`401 Unauthorized\`: Missing, invalid, revoked, or expired \`X-API-Key\` or \`Authorization: Bearer\` token.
- \`402 Payment Required\`: Non-Custodial activation required (returned when switching to \`non_custodial\` or \`hybrid\` mode or using dedicated-only chains before completing the \`$1\` activation checkout).
- \`404 Not Found\`: Invoice, webhook, or merchant resource does not exist or does not belong to your account.
- \`409 Conflict\`: Email address is already registered.
- \`429 Too Many Requests\`: Rate limit exceeded (\`120/min\` general or \`15/min\` auth); respect \`Retry-After: 60\`.
- \`500 Internal Server Error\`: Unexpected server or database error; safe to retry idempotent requests with the same \`Idempotency-Key\`.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};

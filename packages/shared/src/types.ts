export type InvoiceTier = "pooled" | "dedicated";

export type InvoiceStatus =
  | "pending"
  | "confirming"
  | "paid"
  | "underpaid"
  | "overpaid"
  | "expired"
  | "cancelled";

export interface Invoice {
  id: string;
  merchant_id: string;
  external_id?: string;
  tier: InvoiceTier;
  chain: string;
  asset: string;
  fiat_currency: string;
  fiat_amount: string;
  quote_rate: string;
  expected_amount: string;
  paid_amount: string;
  fee_amount: string;
  net_amount: string;
  decimal_suffix?: number;
  memo_tag?: string;
  deposit_address: string;
  status: InvoiceStatus;
  tx_hash?: string;
  confirmations: number;
  required_confirmations: number;
  checkout_url: string;
  redirect_url?: string;
  expires_at: string;
  created_at: string;
}

export interface MerchantBalance {
  chain: string;
  asset: string;
  balance: string;
}

export interface LedgerEntry {
  id: string;
  tx_id: string;
  account_type: string;
  chain: string;
  asset: string;
  direction: "debit" | "credit";
  amount: string;
  balance_after: string;
  description: string;
  created_at: string;
}

export interface Payout {
  id: string;
  merchant_id: string;
  idempotency_key: string;
  chain: string;
  asset: string;
  to_address: string;
  amount: string;
  fee_amount: string;
  tx_hash?: string;
  status: "pending" | "broadcasted" | "confirmed" | "failed";
  error_message?: string;
  created_at: string;
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  prefix: string;
  is_active: boolean;
  created_at: string;
}

export interface WebhookEventPayload {
  event: "invoice.paid" | "invoice.overpaid" | "invoice.underpaid" | "webhook.test";
  invoice_id?: string;
  chain?: string;
  asset?: string;
  tier?: InvoiceTier;
  expected_amount?: string;
  paid_amount?: string;
  fee_amount?: string;
  net_amount?: string;
  tx_hash?: string;
  status?: InvoiceStatus;
}

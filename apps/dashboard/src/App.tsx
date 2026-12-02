import React, { useEffect, useState } from "react";
import {
  CHAIN_REGISTRY,
  MAINTENANCE_MODE,
  type ApiKeyInfo,
  type Invoice,
  type LedgerEntry,
  type MerchantBalance,
  type Payout
} from "@gately/shared";
import { API_BASE, ApiError, apiFetch, getToken, setToken } from "./api";
import { ChainIcon } from "./ChainIcon";

const CHECKOUT_URL = import.meta.env.VITE_CHECKOUT_URL || "https://pay.gately.top";
const WEB_URL = import.meta.env.VITE_WEB_URL || "https://gately.top";

type Tab = "overview" | "invoices" | "chains" | "payouts" | "developers" | "settings";
type AuthMode = "login" | "register" | "forgot" | "reset";
type SettlementMode = "custodial" | "non_custodial" | "hybrid";

interface MerchantChainRow {
  spec: { id: string; name: string; standard: string; pooled_supported: boolean };
  tier: string;
  dedicated_address?: string;
}

interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  secret: string;
  is_active: boolean;
  created_at: string;
}

interface NonCustodialWalletBalance {
  chain: string;
  address: string;
  native_symbol: string;
  native_balance: string;
  low_gas: boolean;
  balances: Record<string, string>;
}

const DEMO_ME = {
  email: "founder@gately.top",
  business_name: "Acme Crypto Store (Demo)",
  webhook_url: "https://yourstore.com/webhooks/gately",
  webhook_secret: "whsec_demo_9f8a7b6c5d4e3f2a1b0c"
};

const DEMO_BALANCES: MerchantBalance[] = [
  { chain: "bsc", asset: "USDT", balance: "1420.5000" },
  { chain: "tron", asset: "USDT", balance: "850.0000" },
  { chain: "ton", asset: "TON", balance: "42.1500" }
];

const DEMO_INVOICES: Invoice[] = [
  {
    id: "b7e2a1c4-9c1d-4e2a-8f0b-1a2b3c4d5e6f",
    merchant_id: "demo",
    external_id: "order_1042",
    tier: "pooled",
    chain: "bsc",
    asset: "USDT",
    fiat_currency: "USD",
    fiat_amount: "12.50",
    quote_rate: "1.0000",
    expected_amount: "12.5001",
    paid_amount: "12.5001",
    fee_amount: "0.0625",
    net_amount: "12.4376",
    deposit_address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
    status: "paid",
    confirmations: 5,
    required_confirmations: 5,
    checkout_url: `${CHECKOUT_URL}/?id=b7e2a1c4-9c1d-4e2a-8f0b-1a2b3c4d5e6f`,
    expires_at: new Date(Date.now() + 900_000).toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: "c9d3f2a1-1b2c-4d3e-9f0a-2b3c4d5e6f7a",
    merchant_id: "demo",
    external_id: "order_1043",
    tier: "dedicated",
    chain: "tron",
    asset: "USDT",
    fiat_currency: "USD",
    fiat_amount: "99.00",
    quote_rate: "1.0000",
    expected_amount: "99.0000",
    paid_amount: "0",
    fee_amount: "0",
    net_amount: "0",
    deposit_address: "TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7",
    status: "pending",
    confirmations: 0,
    required_confirmations: 19,
    checkout_url: `${CHECKOUT_URL}/?id=c9d3f2a1-1b2c-4d3e-9f0a-2b3c4d5e6f7a`,
    expires_at: new Date(Date.now() + 800_000).toISOString(),
    created_at: new Date().toISOString()
  }
];

const DEMO_LEDGER: LedgerEntry[] = [
  {
    id: "le-1",
    tx_id: "ltx-1",
    account_type: "merchant_available",
    chain: "bsc",
    asset: "USDT",
    direction: "credit",
    amount: "12.4376",
    balance_after: "1420.5000",
    description: "Invoice b7e2a1c4 settlement (bsc USDT)",
    created_at: new Date().toISOString()
  }
];

const DEMO_PAYOUTS: Payout[] = [
  {
    id: "po-1",
    merchant_id: "demo",
    idempotency_key: "dash-demo-001",
    chain: "tron",
    asset: "USDT",
    to_address: "TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7",
    amount: "150.00",
    fee_amount: "0",
    status: "confirmed",
    created_at: new Date().toISOString()
  }
];

const DEMO_CHAINS: MerchantChainRow[] = CHAIN_REGISTRY.map((c) => ({
  spec: { id: c.id, name: c.name, standard: c.standard, pooled_supported: c.pooledSupported },
  tier: c.id === "tron" ? "dedicated" : c.pooledSupported ? "pooled" : "unactivated",
  dedicated_address: c.id === "tron" ? "TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7" : undefined
}));

const DEMO_KEYS: ApiKeyInfo[] = [
  { id: "key-1", name: "Production Storefront", prefix: "gtl_live_8a91f2", is_active: true, created_at: new Date().toISOString() }
];

const NAV_ITEMS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "invoices", label: "Invoices" },
  { id: "chains", label: "Networks & Wallets" },
  { id: "payouts", label: "Payouts" },
  { id: "developers", label: "Developers" },
  { id: "settings", label: "Settings" }
];

export default function App() {
  if (MAINTENANCE_MODE.enabled) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at top, #eff6ff 0%, #f8fafc 55%, #ffffff 100%)" }}>
        <section style={{ maxWidth: 540, width: "100%", background: "#ffffff", borderRadius: 24, padding: "40px 32px", boxShadow: "0 24px 56px rgba(15, 23, 42, 0.09)", textAlign: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
            <img src="/gately-logo.png" alt="Gately" width={34} height={34} style={{ display: "block", objectFit: "contain" }} />
            <span className="font-display" style={{ fontSize: "1.35rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink)" }}>Gately</span>
          </div>
          <div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 999, background: "var(--primary-soft)", color: "var(--primary)", fontSize: "0.8rem", fontWeight: 700, marginBottom: 18 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--primary)" }} />
              {MAINTENANCE_MODE.badge}
            </span>
          </div>
          <h1 className="font-display" style={{ fontSize: "clamp(1.65rem, 3.2vw, 2.1rem)", lineHeight: 1.15, letterSpacing: "-0.03em", color: "var(--ink)", marginBottom: 14 }}>
            {MAINTENANCE_MODE.title}
          </h1>
          <p style={{ color: "var(--ink-secondary)", fontSize: "0.96rem", lineHeight: 1.65, marginBottom: 24 }}>
            {MAINTENANCE_MODE.description}
          </p>
          <div style={{ padding: "12px 16px", borderRadius: 12, background: "var(--bg-soft)", color: "var(--ink-muted)", fontSize: "0.86rem", fontWeight: 600 }}>
            {MAINTENANCE_MODE.statusNote}
          </div>
        </section>
      </main>
    );
  }

  return <DashboardApp />;
}

function DashboardApp() {
  const [authed, setAuthed] = useState<boolean>(!!getToken());
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [resetToken, setResetToken] = useState<string>("");
  const [showPass, setShowPass] = useState<boolean>(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [settlementMode, setSettlementMode] = useState<SettlementMode>("custodial");
  const [nonCustodialUnlocked, setNonCustodialUnlocked] = useState<boolean>(false);
  const [activationModalOpen, setActivationModalOpen] = useState<boolean>(false);
  const [activationLoading, setActivationLoading] = useState<boolean>(false);
  const [activationInvoice, setActivationInvoice] = useState<Invoice | null>(null);
  const [activationFeeUsd, setActivationFeeUsd] = useState<number>(1);
  const [activationChain, setActivationChain] = useState<string>("bsc");
  const [activationAsset, setActivationAsset] = useState<string>("USDT");
  const [activationSecondsLeft, setActivationSecondsLeft] = useState<number>(0);
  const [activationCancelConfirm, setActivationCancelConfirm] = useState<boolean>(false);
  const [activationError, setActivationError] = useState<string>("");
  const [me, setMe] = useState<{ email: string; business_name: string; avatar_url?: string; webhook_url: string; webhook_secret: string } | null>(null);
  const [avatarErr, setAvatarErr] = useState(false);
  const [balances, setBalances] = useState<MerchantBalance[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [merchantChains, setMerchantChains] = useState<MerchantChainRow[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([]);
  const [newApiKeyRaw, setNewApiKeyRaw] = useState("");

  const [invChain, setInvChain] = useState(CHAIN_REGISTRY[0].id);
  const [invAsset, setInvAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [invFiat, setInvFiat] = useState("10.00");

  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payChain, setPayChain] = useState(CHAIN_REGISTRY[0].id);
  const [payAsset, setPayAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [payTo, setPayTo] = useState("");
  const [payAmount, setPayAmount] = useState("");

  const [whUrl, setWhUrl] = useState("");
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
  const [newWhName, setNewWhName] = useState("");
  const [newWhUrl, setNewWhUrl] = useState("");
  const [invWebhookId, setInvWebhookId] = useState("");
  const [chainBalances, setChainBalances] = useState<NonCustodialWalletBalance[]>([]);
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupMode, setTopupMode] = useState<"custodial" | "non_custodial">("custodial");
  const [topupChain, setTopupChain] = useState(CHAIN_REGISTRY[0].id);
  const [topupAsset, setTopupAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [topupAmount, setTopupAmount] = useState("10.00");
  const [topupInvoice, setTopupInvoice] = useState<Invoice | null>(null);
  const [topupLoading, setTopupLoading] = useState(false);
  const [zeroBalancePromptOpen, setZeroBalancePromptOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferDirection, setTransferDirection] = useState<"custodial_to_non_custodial" | "non_custodial_to_custodial">("custodial_to_non_custodial");
  const [transferChain, setTransferChain] = useState(CHAIN_REGISTRY[0].id);
  const [transferAsset, setTransferAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [transferAmount, setTransferAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1500);
  }

  function handleAuthError(e: unknown, fallback: string) {
    if (e instanceof ApiError && e.status === 401) {
      setToken(null);
      setAuthed(false);
      setError("Session expired. Please sign in again.");
      return;
    }
    setError(e instanceof Error ? e.message : fallback);
  }

  async function loadAll() {
    try {
      const [meRes, balRes, ledRes, invRes, payRes, chRes, keyRes, ncStatus, whRes, cbRes] = await Promise.all([
        apiFetch<{ email: string; business_name: string; avatar_url?: string; webhook_url: string; webhook_secret: string; settlement_mode?: SettlementMode }>("/v1/merchant/me"),
        apiFetch<{ balances: MerchantBalance[] }>("/v1/merchant/balances"),
        apiFetch<{ entries: LedgerEntry[] }>("/v1/merchant/ledger"),
        apiFetch<{ invoices: Invoice[] }>("/v1/invoices"),
        apiFetch<{ payouts: Payout[] }>("/v1/payouts"),
        apiFetch<{ chains: MerchantChainRow[] }>("/v1/merchant/chains"),
        apiFetch<{ api_keys: ApiKeyInfo[] }>("/v1/merchant/api-keys"),
        apiFetch<{ unlocked: boolean; setup_fee_usd: number; active_invoice?: Invoice | null; latest_invoice?: Invoice | null }>(
          "/v1/merchant/non-custodial/status"
        ).catch(() => null),
        apiFetch<{ webhooks: WebhookEndpoint[] }>("/v1/merchant/webhooks").catch(() => ({ webhooks: [] })),
        apiFetch<{ wallets: NonCustodialWalletBalance[] }>("/v1/merchant/chains/balances").catch(() => ({ wallets: [] }))
      ]);
      setMe(meRes);
      setWhUrl(meRes.webhook_url || "");
      if (meRes.settlement_mode) setSettlementMode(meRes.settlement_mode);
      const loadedBalances = balRes.balances || [];
      const loadedChainBalances = cbRes?.wallets || [];
      setBalances(loadedBalances);
      setLedger(ledRes.entries || []);
      setInvoices(invRes.invoices || []);
      setPayouts(payRes.payouts || []);
      const chainsList = chRes.chains || [];
      setMerchantChains(chainsList);
      setApiKeys(keyRes.api_keys || []);
      setWebhooks(whRes?.webhooks || []);
      setChainBalances(loadedChainBalances);

      const custodialSum = loadedBalances.reduce((acc, b) => acc + (parseFloat(b.balance) || 0), 0);
      const nonCustodialSum = loadedChainBalances.reduce((acc, w) => {
        const nativeVal = parseFloat(w.native_balance) || 0;
        const tokenVal = Object.values(w.balances || {}).reduce((s, v) => s + (parseFloat(v) || 0), 0);
        return acc + nativeVal + tokenVal;
      }, 0);
      if (custodialSum <= 0 && nonCustodialSum <= 0) {
        try {
          if (sessionStorage.getItem("gately_zero_bal_prompted") !== "1") {
            sessionStorage.setItem("gately_zero_bal_prompted", "1");
            setZeroBalancePromptOpen(true);
          }
        } catch {}
      }
      const hasDedicated = chainsList.some((c) => c.tier === "dedicated");
      if (ncStatus) {
        setNonCustodialUnlocked(ncStatus.unlocked || hasDedicated);
        if (ncStatus.setup_fee_usd) setActivationFeeUsd(ncStatus.setup_fee_usd);
        const inv = ncStatus.active_invoice || ncStatus.latest_invoice || null;
        if (inv) {
          setActivationInvoice(inv);
          if (inv.chain) setActivationChain(inv.chain);
          if (inv.asset) setActivationAsset(inv.asset);
        }
      } else if (hasDedicated) {
        setNonCustodialUnlocked(true);
      }
    } catch (e: unknown) {
      handleAuthError(e, "Failed to load dashboard data");
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthToken = params.get("token");
    const pwReset = params.get("reset");
    if (oauthToken) {
      setToken(oauthToken);
      setAuthed(true);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (pwReset) {
      setResetToken(pwReset);
      setAuthMode("reset");
      setToken(null);
      setAuthed(false);
      window.history.replaceState({}, "", window.location.pathname);
    }
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "gately_token") {
        setAuthed(!!ev.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAuthNotice("");
    if (authMode === "forgot") {
      if (!email.trim()) {
        setError("Enter your account email to receive reset instructions.");
        return;
      }
      try {
        await apiFetch("/v1/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: email.trim() })
        });
        setAuthNotice(`If an account exists for ${email.trim()}, a password reset link has been sent.`);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to send reset email");
      }
      return;
    }
    if (authMode === "reset") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      try {
        await apiFetch("/v1/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, new_password: password })
        });
        setAuthNotice("Password updated. You can now sign in with your new password.");
        setAuthMode("login");
        setPassword("");
        setConfirmPassword("");
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to reset password");
      }
      return;
    }
    if (authMode === "register" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      const path = authMode === "login" ? "/v1/auth/login" : "/v1/auth/register";
      const body = authMode === "login" ? { email, password } : { email, password, business_name: businessName };
      const res = await apiFetch<{ token: string }>(path, { method: "POST", body: JSON.stringify(body) });
      setToken(res.token);
      setAuthed(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const tier = settlementMode === "non_custodial" ? "dedicated" : settlementMode === "custodial" ? "pooled" : undefined;
      const created = await apiFetch<Invoice>("/v1/invoices", {
        method: "POST",
        body: JSON.stringify({
          chain: invChain,
          asset: invAsset,
          fiat_amount: Number(invFiat),
          ...(tier ? { tier } : {}),
          ...(invWebhookId ? { webhook_id: invWebhookId } : {})
        })
      });
      setNotice(`Invoice ${created.id.slice(0, 8)} created (${created.expected_amount} ${created.asset})`);
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to create invoice");
    }
  }

  useEffect(() => {
    if (!activationInvoice?.expires_at) {
      setActivationSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((new Date(activationInvoice.expires_at).getTime() - Date.now()) / 1000));
      setActivationSecondsLeft(diff);
    };
    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [activationInvoice?.expires_at]);

  useEffect(() => {
    if (!authed) return;
    const isLive = activationInvoice && (activationInvoice.status === "pending" || activationInvoice.status === "confirming");
    if (!activationModalOpen && !isLive) return;
    const poll = setInterval(async () => {
      try {
        const res = await apiFetch<{ unlocked: boolean; setup_fee_usd: number; active_invoice?: Invoice | null; latest_invoice?: Invoice | null }>(
          "/v1/merchant/non-custodial/status"
        );
        if (res.setup_fee_usd) setActivationFeeUsd(res.setup_fee_usd);
        const inv = res.active_invoice || res.latest_invoice || null;
        if (inv) setActivationInvoice(inv);
        if (res.unlocked) {
          setNonCustodialUnlocked(true);
          setSettlementMode("hybrid");
          setNotice("Non-Custodial Tier unlocked ($1 one-time payment confirmed) — Non-Custodial & Hybrid modes are now active.");
          await loadAll();
        }
      } catch {
        // ignore transient poll errors
      }
    }, 4000);
    return () => clearInterval(poll);
  }, [activationModalOpen, activationInvoice?.id, activationInvoice?.status, authed]);

  async function handleActivateAllNonCustodial() {
    setError("");
    setNotice("");
    setActivationError("");
    setActivationCancelConfirm(false);
    setActivationLoading(true);
    setActivationModalOpen(true);
    try {
      const res = await apiFetch<{ status: string; setup_fee_usd?: number; invoice?: Invoice }>("/v1/merchant/non-custodial/checkout", {
        method: "POST",
        body: JSON.stringify({})
      });
      if (res.setup_fee_usd) setActivationFeeUsd(res.setup_fee_usd);
      if (res.status === "already_activated") {
        setNonCustodialUnlocked(true);
        setSettlementMode("hybrid");
        setActivationModalOpen(false);
        setNotice("Non-Custodial Tier is already activated for your account.");
        await loadAll();
        return;
      }
      if (res.invoice) {
        setActivationInvoice(res.invoice);
        if (res.invoice.chain) setActivationChain(res.invoice.chain);
        if (res.invoice.asset) setActivationAsset(res.invoice.asset);
      }
    } catch (e: unknown) {
      setActivationError(e instanceof Error ? e.message : "Failed to initialize activation checkout");
    } finally {
      setActivationLoading(false);
    }
  }

  async function handleSelectActivationAsset(chainId: string, assetSym: string) {
    if (!activationInvoice) return;
    setActivationError("");
    setActivationLoading(true);
    setActivationCancelConfirm(false);
    try {
      const data = await apiFetch<{ invoice: Invoice }>(`/v1/checkout/${activationInvoice.id}/select`, {
        method: "POST",
        body: JSON.stringify({ chain: chainId, asset: assetSym })
      });
      if (data.invoice) {
        setActivationInvoice(data.invoice);
        setActivationChain(data.invoice.chain);
        setActivationAsset(data.invoice.asset);
      }
    } catch (e: unknown) {
      setActivationError(e instanceof Error ? e.message : "Failed to select payment network");
    } finally {
      setActivationLoading(false);
    }
  }

  async function handleStartFreshActivationInvoice() {
    setActivationError("");
    setActivationLoading(true);
    setActivationCancelConfirm(false);
    try {
      const res = await apiFetch<{ status: string; setup_fee_usd?: number; invoice?: Invoice }>("/v1/merchant/non-custodial/checkout", {
        method: "POST",
        body: JSON.stringify({ chain: activationChain, asset: activationAsset })
      });
      if (res.status === "already_activated") {
        setNonCustodialUnlocked(true);
        setSettlementMode("hybrid");
        setActivationModalOpen(false);
        await loadAll();
        return;
      }
      if (res.invoice) setActivationInvoice(res.invoice);
    } catch (e: unknown) {
      setActivationError(e instanceof Error ? e.message : "Failed to create fresh activation invoice");
    } finally {
      setActivationLoading(false);
    }
  }

  async function handleCancelActivationInvoice() {
    if (!activationInvoice) return;
    setActivationError("");
    setActivationLoading(true);
    try {
      await apiFetch(`/v1/merchant/non-custodial/checkout/${activationInvoice.id}/cancel`, { method: "POST" });
      setActivationInvoice({ ...activationInvoice, status: "cancelled" });
      setActivationCancelConfirm(false);
      setActivationModalOpen(false);
      setNotice("Pending activation invoice cancelled. You can restart anytime.");
    } catch (e: unknown) {
      setActivationError(e instanceof Error ? e.message : "Could not cancel invoice");
    } finally {
      setActivationLoading(false);
    }
  }

  async function handleStartTopup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTopupLoading(true);
    try {
      const res = await apiFetch<{ invoice: Invoice }>("/v1/merchant/topup", {
        method: "POST",
        body: JSON.stringify({ chain: topupChain, asset: topupAsset, fiat_amount: Math.max(0.5, Number(topupAmount) || 0.5) })
      });
      setTopupInvoice(res.invoice);
    } catch (err: unknown) {
      handleAuthError(err, "Failed to create autopay top-up");
    } finally {
      setTopupLoading(false);
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setTransferLoading(true);
    try {
      const res = await apiFetch<{
        status: string;
        direction: string;
        tx_hash?: string;
        payout?: Payout;
      }>("/v1/merchant/transfer", {
        method: "POST",
        headers: { "Idempotency-Key": `xfer-${crypto.randomUUID()}` },
        body: JSON.stringify({
          direction: transferDirection,
          chain: transferChain,
          asset: transferAsset,
          amount: transferAmount
        })
      });
      const txHash = res.tx_hash || res.payout?.tx_hash;
      const dirLabel = transferDirection === "custodial_to_non_custodial"
        ? "Custodial → Non-Custodial"
        : "Non-Custodial → Custodial";
      setNotice(`${dirLabel} transfer broadcasted (${transferAmount} ${transferAsset}, 0% fee)${txHash ? ` • Tx: ${txHash.slice(0, 14)}...` : ""}`);
      setTransferModalOpen(false);
      setTransferAmount("");
      await loadAll();
    } catch (err: unknown) {
      handleAuthError(err, "Transfer failed");
    } finally {
      setTransferLoading(false);
    }
  }

  async function handleCreatePayout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const idempKey = `dash-${crypto.randomUUID()}`;
      const p = await apiFetch<Payout>("/v1/payouts", {
        method: "POST",
        headers: { "Idempotency-Key": idempKey },
        body: JSON.stringify({ chain: payChain, asset: payAsset, to_address: payTo, amount: payAmount })
      });
      setNotice(`Payout ${p.id.slice(0, 8)} queued (${p.status})`);
      setShowPayoutModal(false);
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Payout failed");
    }
  }

  async function handleCreateKey() {
    setError("");
    try {
      const res = await apiFetch<{ key: string }>("/v1/merchant/api-keys", {
        method: "POST",
        body: JSON.stringify({ name: `Key ${new Date().toLocaleDateString()}` })
      });
      setNewApiKeyRaw(res.key);
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to create API key");
    }
  }

  async function handleRevokeKey(id: string) {
    setError("");
    try {
      await apiFetch(`/v1/merchant/api-keys/${id}`, { method: "DELETE" });
      setNotice("API key revoked");
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to revoke API key");
    }
  }

  async function handleSaveWebhook(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/v1/merchant/webhook", { method: "PUT", body: JSON.stringify({ webhook_url: whUrl }) });
      setNotice("Webhook URL saved");
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to save webhook URL");
    }
  }

  async function handleTestWebhook() {
    setError("");
    try {
      await apiFetch("/v1/merchant/webhook/test", { method: "POST" });
      setNotice("Test webhook dispatched with HMAC-SHA256 signature");
    } catch (e: unknown) {
      handleAuthError(e, "Failed to send test webhook");
    }
  }

  async function handleCreateWebhookEndpoint(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/v1/merchant/webhooks", {
        method: "POST",
        body: JSON.stringify({ name: newWhName || "Webhook Endpoint", url: newWhUrl })
      });
      setNewWhName("");
      setNewWhUrl("");
      setNotice("Webhook endpoint created");
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to create webhook endpoint");
    }
  }

  async function handleDeleteWebhookEndpoint(id: string) {
    setError("");
    try {
      await apiFetch(`/v1/merchant/webhooks/${id}`, { method: "DELETE" });
      if (invWebhookId === id) setInvWebhookId("");
      setNotice("Webhook endpoint removed");
      await loadAll();
    } catch (e: unknown) {
      handleAuthError(e, "Failed to delete webhook endpoint");
    }
  }

  async function handleTestWebhookEndpoint(id: string) {
    setError("");
    try {
      await apiFetch(`/v1/merchant/webhooks/${id}/test`, { method: "POST" });
      setNotice(`Test event queued for webhook ${id.slice(0, 8)}`);
    } catch (e: unknown) {
      handleAuthError(e, "Failed to test webhook endpoint");
    }
  }

  async function handleSelectSettlementMode(mode: SettlementMode) {
    setError("");
    try {
      await apiFetch("/v1/merchant/settlement-mode", {
        method: "PUT",
        body: JSON.stringify({ settlement_mode: mode })
      });
      setSettlementMode(mode);
      setNotice(`Saved default settlement mode: ${mode.replace("_", "-")}`);
    } catch (e: unknown) {
      handleAuthError(e, "Failed to update settlement mode");
    }
  }

  if (!authed) {
    return (
      <div className="auth-shell">
        <div className="auth-hero">
          <picture style={{ display: "contents" }}>
            <source srcSet="/hero-bg.webp" type="image/webp" />
            <img src="/hero-bg.jpg" alt="" className="auth-bg-img" width={1376} height={768} loading="eager" decoding="sync" fetchPriority="high" />
          </picture>
          <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} viewBox="0 0 900 900" preserveAspectRatio="xMidYMid slice">
            <path d="M-40 680 C 220 560, 420 760, 680 440 C 780 315, 840 340, 960 220" fill="none" stroke="rgba(37, 99, 235, 0.24)" strokeWidth="2.2" className="rail-flow" />
            <path d="M-40 760 C 260 660, 480 540, 740 590 C 830 610, 890 480, 960 400" fill="none" stroke="rgba(5, 150, 105, 0.22)" strokeWidth="2" className="rail-flow-slow" />
          </svg>

          <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 10 }}>
            <img src="/gately-logo.png" alt="Gately" width={32} height={32} style={{ display: "block", objectFit: "contain" }} />
            <strong className="font-display" style={{ fontSize: 22, letterSpacing: "-0.03em" }}>Gately</strong>
          </div>

          <div style={{ position: "relative", zIndex: 1, maxWidth: 460 }}>
            <span style={{ display: "inline-block", padding: "5px 12px", borderRadius: 999, background: "#ffffff", color: "var(--primary)", fontSize: 12, fontWeight: 700, boxShadow: "var(--shadow-sm)", marginBottom: 18 }}>
              Merchant Infrastructure
            </span>
            <h1 style={{ fontSize: "2.5rem", lineHeight: 1.1, letterSpacing: "-0.035em", marginBottom: 16 }}>
              Accept crypto globally with 0.5% Custodial or 0% Non-Custodial.
            </h1>
            <p style={{ color: "var(--ink-secondary)", fontSize: "1.02rem", marginBottom: 28 }}>
              Manage invoices, double-entry ledger balances, $1 isolated non-custodial seed wallets, and HMAC-SHA256 webhooks from one clean console.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {CHAIN_REGISTRY.map((c) => (
                <div key={c.id} style={{ background: "#ffffff", padding: "6px 10px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, boxShadow: "var(--shadow-sm)", fontSize: 12, fontWeight: 600 }}>
                  <ChainIcon id={c.id} size={18} />
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: "relative", zIndex: 1, fontSize: 13, color: "var(--ink-muted)" }}>
            <a href={WEB_URL} style={{ color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>← Back to gately.top</a>
          </div>
        </div>

        <div className="auth-panel">
          <form onSubmit={handleAuth} className="dash-card fade-in" style={{ width: "100%", maxWidth: 420, padding: 32, boxShadow: "var(--shadow-lg)", display: "grid", gap: 16 }}>
            <div style={{ display: "flex", gap: 8, background: "var(--bg-soft)", padding: 5, borderRadius: 12 }}>
              <button
                type="button"
                onClick={() => { setAuthMode("login"); setError(""); setAuthNotice(""); }}
                className="btn"
                style={{ flex: 1, padding: "8px 12px", background: authMode === "login" ? "#ffffff" : "transparent", boxShadow: authMode === "login" ? "var(--shadow-sm)" : "none", color: "var(--ink)" }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode("register"); setError(""); setAuthNotice(""); }}
                className="btn"
                style={{ flex: 1, padding: "8px 12px", background: authMode === "register" ? "#ffffff" : "transparent", boxShadow: authMode === "register" ? "var(--shadow-sm)" : "none", color: "var(--ink)" }}
              >
                Create Account
              </button>
            </div>

            <div>
              <h2 style={{ fontSize: 22, marginBottom: 4 }}>
                {authMode === "login" ? "Welcome back" : authMode === "register" ? "Create merchant account" : "Reset password"}
              </h2>
              <p style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                {authMode === "login"
                  ? "Sign in to access your balances, wallets, and API keys."
                  : authMode === "register"
                    ? "Start free on Custodial Tier or activate $1 Non-Custodial chains."
                    : "Enter your registered email to receive password reset instructions."}
              </p>
            </div>

            {authMode !== "forgot" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => { window.location.href = `${API_BASE}/v1/auth/oauth/google`; }}
                    className="btn btn-soft"
                    style={{ background: "#ffffff", border: "1px solid rgba(15,23,42,0.1)", color: "var(--ink)", padding: "10px 12px" }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                    </svg>
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { window.location.href = `${API_BASE}/v1/auth/oauth/github`; }}
                    className="btn btn-soft"
                    style={{ background: "#ffffff", border: "1px solid rgba(15,23,42,0.1)", color: "var(--ink)", padding: "10px 12px" }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="#0b0f19" aria-hidden="true">
                      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.4-.5-1.6.2-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z" />
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--ink-muted)", fontSize: 12 }}>
                  <span style={{ flex: 1, height: 1, background: "rgba(15,23,42,0.08)" }} />
                  <span>or continue with email</span>
                  <span style={{ flex: 1, height: 1, background: "rgba(15,23,42,0.08)" }} />
                </div>
              </>
            )}

            {error && <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--danger-soft)", color: "var(--danger)", fontSize: 13 }}>{error}</div>}
            {authNotice && <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--emerald-soft)", color: "var(--emerald)", fontSize: 13 }}>{authNotice}</div>}

            {authMode === "register" && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Business Name</label>
                <input className="dash-input" placeholder="Acme Store" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
              </div>
            )}

            {authMode !== "reset" && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Email Address</label>
                <input className="dash-input" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            )}

            {authMode !== "forgot" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)" }}>Password</label>
                  {authMode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setAuthMode("forgot"); setError(""); setAuthNotice(""); }}
                      style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div style={{ position: "relative" }}>
                  <input
                    className="dash-input"
                    type={showPass ? "text" : "password"}
                    placeholder="Min 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: 60 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--ink-muted)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            )}

            {(authMode === "register" || authMode === "reset") && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Confirm Password</label>
                <input
                  className="dash-input"
                  type={showPass ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "12px 18px" }}>
              {authMode === "login" ? "Sign In" : authMode === "register" ? "Create Account" : authMode === "reset" ? "Update Password" : "Send Reset Link"}
            </button>

            {(authMode === "forgot" || authMode === "reset") && (
              <button
                type="button"
                onClick={() => { setAuthMode("login"); setError(""); setAuthNotice(""); }}
                className="btn btn-soft"
                style={{ width: "100%" }}
              >
                Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  const selectedInvChain = CHAIN_REGISTRY.find((c) => c.id === invChain) || CHAIN_REGISTRY[0];
  const selectedPayChain = CHAIN_REGISTRY.find((c) => c.id === payChain) || CHAIN_REGISTRY[0];

  return (
    <div>
      {/* Mobile Header */}
      <div className="mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img src="/gately-logo.png" alt="Gately" width={26} height={26} style={{ display: "block", objectFit: "contain" }} />
          <strong className="font-display">Gately</strong>
        </div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className="btn"
              style={{
                padding: "6px 10px",
                fontSize: 12,
                background: tab === item.id ? "var(--primary-soft)" : "transparent",
                color: tab === item.id ? "var(--primary)" : "var(--ink-secondary)"
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="app-shell">
        {/* Left Sidebar */}
        <aside className="app-sidebar">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 10px 24px" }}>
              <img src="/gately-logo.png" alt="Gately" width={30} height={30} style={{ display: "block", objectFit: "contain" }} />
              <strong className="font-display" style={{ fontSize: 20, letterSpacing: "-0.02em" }}>Gately</strong>
            </div>

            <nav style={{ display: "grid", gap: 4 }}>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`nav-item ${tab === item.id ? "active" : ""}`}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div style={{ borderTop: "1px solid rgba(15,23,42,0.06)", paddingTop: 16, display: "grid", gap: 12 }}>
            {me && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 4px" }}>
                {me.avatar_url && !avatarErr ? (
                  <img
                    src={me.avatar_url}
                    alt={me.business_name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarErr(true)}
                    style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: "1px solid rgba(15,23,42,0.08)" }}
                  />
                ) : (
                  <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--primary-soft)", color: "var(--primary)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                    {(me.business_name || me.email || "G").slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{me.business_name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{me.email}</div>
                </div>
              </div>
            )}
            <button
              onClick={() => { setToken(null); setAuthed(false); }}
              className="btn"
              style={{
                width: "100%",
                justifyContent: "center",
                gap: 7,
                background: "#fef2f2",
                color: "#b91c1c",
                border: "1px solid rgba(220, 38, 38, 0.2)",
                fontWeight: 600,
                padding: "9px 12px"
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="app-main">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22, flexWrap: "wrap", gap: 12 }}>
            <div>
              <h1 style={{ fontSize: "1.65rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
                {NAV_ITEMS.find((n) => n.id === tab)?.label}
              </h1>
              <p style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                Manage your multi-chain settlements, non-custodial wallets, and API integration.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a href={`${WEB_URL}/docs`} target="_blank" rel="noreferrer" className="btn btn-soft" style={{ textDecoration: "none" }}>
                API Docs
              </a>
              <button className="btn btn-soft" onClick={() => { setTopupInvoice(null); setTopupMode("custodial"); setTopupModalOpen(true); }}>
                + Top Up
              </button>
              <button className="btn btn-soft" onClick={() => setTransferModalOpen(true)}>
                ⇄ Transfer
              </button>
              <button className="btn btn-primary" onClick={() => setShowPayoutModal(true)}>
                + New Payout
              </button>
            </div>
          </div>

          {error && <div className="dash-card fade-in" style={{ background: "var(--danger-soft)", color: "var(--danger)", marginBottom: 18, padding: "12px 16px" }}>{error}</div>}
          {notice && <div className="dash-card fade-in" style={{ background: "var(--emerald-soft)", color: "var(--emerald)", marginBottom: 18, padding: "12px 16px", fontWeight: 500 }}>{notice}</div>}

          {tab === "overview" && (
            <div key="overview" className="fade-in" style={{ display: "grid", gap: 22 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 16 }}>
                {balances.length === 0 ? (
                  <div className="dash-card">
                    <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>Settled Balances</div>
                    <div style={{ marginTop: 8, fontSize: 15, color: "var(--ink-muted)" }}>No settled balances yet</div>
                  </div>
                ) : (
                  balances.map((b) => (
                    <div key={`${b.chain}-${b.asset}`} className="dash-card dash-card-hover">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                        <ChainIcon id={b.chain} size={24} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-secondary)", textTransform: "uppercase" }}>
                          {b.chain} • {b.asset}
                        </span>
                      </div>
                      <div className="font-display" style={{ fontSize: 26, fontWeight: 800 }}>
                        {b.balance} <span style={{ fontSize: 14, color: "var(--ink-muted)", fontWeight: 600 }}>{b.asset}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="dash-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 17, marginBottom: 2 }}>Top Up Autopay Balance</h3>
                    <p style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                      Fund your Custodial payout balance (any amount ≥ $0.50, 0% platform fee + sweep gas only). For Non-Custodial, send directly to your Index 0 wallet in Networks &amp; Wallets.
                    </p>
                  </div>
                </div>
                <form
                  onSubmit={async (e) => {
                    await handleStartTopup(e);
                    setTopupModalOpen(true);
                  }}
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, alignItems: "end" }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Network</label>
                    <select
                      className="dash-input"
                      value={topupChain}
                      onChange={(e) => {
                        const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value)!;
                        setTopupChain(next.id);
                        setTopupAsset(next.assets[0].symbol);
                      }}
                    >
                      {CHAIN_REGISTRY.filter((c) => c.pooledSupported).map((c) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Asset</label>
                    <select className="dash-input" value={topupAsset} onChange={(e) => setTopupAsset(e.target.value)}>
                      {(CHAIN_REGISTRY.find((c) => c.id === topupChain)?.assets || []).map((a) => (
                        <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Amount (USD, min $0.50)</label>
                    <input className="dash-input" type="number" step="0.01" min="0.5" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} required />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ height: 42 }} disabled={topupLoading}>
                    {topupLoading ? "Generating..." : "Top Up Balance"}
                  </button>
                </form>
              </div>

              <div className="dash-card">
                <h3 style={{ marginBottom: 14, fontSize: 17 }}>Double-Entry Ledger History</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "var(--ink-muted)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
                        <th style={{ padding: "10px 6px" }}>Direction</th>
                        <th>Chain / Asset</th>
                        <th>Amount</th>
                        <th>Balance After</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledger.map((e) => (
                        <tr key={e.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)" }}>
                          <td style={{ padding: "10px 6px" }}>
                            <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: e.direction === "credit" ? "var(--emerald-soft)" : "#fef3c7", color: e.direction === "credit" ? "var(--emerald)" : "#b45309" }}>
                              {e.direction}
                            </span>
                          </td>
                          <td>{e.chain.toUpperCase()} / {e.asset}</td>
                          <td className="font-mono">{e.amount}</td>
                          <td className="font-mono">{e.balance_after}</td>
                          <td style={{ color: "var(--ink-secondary)" }}>{e.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === "invoices" && (
            <div key="invoices" className="fade-in" style={{ display: "grid", gap: 20 }}>
              <div className="dash-card">
                <h3 style={{ marginBottom: 14, fontSize: 17 }}>Create Test Invoice</h3>
                <form onSubmit={handleCreateInvoice} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, alignItems: "end" }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Network</label>
                    <select
                      className="dash-input"
                      value={invChain}
                      onChange={(e) => {
                        const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value)!;
                        setInvChain(next.id);
                        setInvAsset(next.assets[0].symbol);
                      }}
                    >
                      {CHAIN_REGISTRY.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Asset</label>
                    <select className="dash-input" value={invAsset} onChange={(e) => setInvAsset(e.target.value)}>
                      {selectedInvChain.assets.map((a) => (
                        <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Amount (USD)</label>
                    <input className="dash-input" type="number" step="0.01" min="0.2" value={invFiat} onChange={(e) => setInvFiat(e.target.value)} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Webhook (Optional)</label>
                    <select className="dash-input" value={invWebhookId} onChange={(e) => setInvWebhookId(e.target.value)}>
                      <option value="">None (Poll status only)</option>
                      {webhooks.map((w) => (
                        <option key={w.id} value={w.id}>{w.name} ({w.id.slice(0, 8)})</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ height: 42 }}>Create Invoice</button>
                </form>
              </div>

              <div className="dash-card">
                <h3 style={{ marginBottom: 14, fontSize: 17 }}>Invoice Explorer</h3>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "var(--ink-muted)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
                      <th style={{ padding: "10px 6px" }}>ID</th>
                      <th>Tier</th>
                      <th>Network</th>
                      <th>Expected</th>
                      <th>Status</th>
                      <th>Checkout</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)" }}>
                        <td className="font-mono" style={{ padding: "10px 6px" }}>{inv.id.slice(0, 8)}</td>
                        <td>{inv.tier === "dedicated" ? "Non-Custodial" : "Custodial"}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <ChainIcon id={inv.chain} size={18} />
                            {inv.chain.toUpperCase()} / {inv.asset}
                          </span>
                        </td>
                        <td className="font-mono">{inv.expected_amount}</td>
                        <td>
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: inv.status === "paid" ? "var(--emerald-soft)" : "var(--primary-soft)", color: inv.status === "paid" ? "var(--emerald)" : "var(--primary)" }}>
                            {inv.status}
                          </span>
                        </td>
                        <td>
                          <a href={inv.checkout_url} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
                            Open Checkout →
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </div>
            </div>
          )}

          {tab === "chains" && (
            <div key="chains" className="fade-in" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
              {CHAIN_REGISTRY.map((c) => {
                const row = merchantChains.find((m) => m.spec.id === c.id);
                const isDedicated = row?.tier === "dedicated";
                return (
                  <div key={c.id} className="dash-card dash-card-hover">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <ChainIcon id={c.id} size={30} />
                        <div>
                          <strong style={{ display: "block", fontSize: 15 }}>{c.name}</strong>
                          <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>{c.standard}</span>
                        </div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: isDedicated ? "var(--primary-soft)" : "var(--emerald-soft)", color: isDedicated ? "var(--primary)" : "var(--emerald)" }}>
                        {isDedicated ? "Non-Custodial" : c.pooledSupported ? "Custodial" : "Unactivated"}
                      </span>
                    </div>

                    {isDedicated && row?.dedicated_address ? (
                      <div style={{ display: "grid", gap: 10 }}>
                        <div style={{ background: "var(--bg-soft)", padding: 10, borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 2 }}>INDEX 0 WALLET (GAS &amp; TOP-UP)</div>
                            <code style={{ fontSize: 11, wordBreak: "break-all", color: "var(--ink-secondary)" }}>{row.dedicated_address}</code>
                          </div>
                          <button className="btn btn-soft" style={{ padding: "4px 10px", fontSize: 11, flexShrink: 0 }} onClick={() => copyText(c.id, row.dedicated_address!)}>
                            {copiedId === c.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                        {(() => {
                          const cb = chainBalances.find((b) => b.chain === c.id);
                          if (!cb) return null;
                          return (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: 11.5 }}>
                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", color: "var(--ink-secondary)" }}>
                                {Object.entries(cb.balances).map(([sym, val]) => (
                                  <span key={sym} className="font-mono" style={{ background: "#f8fafc", padding: "2px 7px", borderRadius: 6, border: "1px solid rgba(15,23,42,0.06)" }}>
                                    {val} {sym}
                                  </span>
                                ))}
                              </div>
                              {cb.low_gas && (
                                <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#fef2f2", color: "#b91c1c" }}>
                                  Low {cb.native_symbol} Gas
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, paddingTop: 4 }}>
                        <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                          {c.pooledSupported ? "Using shared Custodial pool (0.5%)" : "Requires Non-Custodial plan"}
                        </span>
                        <button className="btn btn-soft" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => setTab("settings")}>
                          Upgrade in Settings →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "payouts" && (
            <div key="payouts" className="dash-card fade-in">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                <h3 style={{ fontSize: 17 }}>Payout History</h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-soft" onClick={() => { setTopupInvoice(null); setTopupModalOpen(true); }}>
                    Top Up Autopay Balance
                  </button>
                  <button className="btn btn-primary" onClick={() => setShowPayoutModal(true)}>Withdraw Funds</button>
                </div>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "var(--ink-muted)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
                      <th style={{ padding: "10px 6px" }}>ID</th>
                      <th>Network</th>
                      <th>Amount</th>
                      <th>Destination</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => (
                      <tr key={p.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)" }}>
                        <td className="font-mono" style={{ padding: "10px 6px" }}>{p.id.slice(0, 8)}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <ChainIcon id={p.chain} size={18} />
                            {p.chain.toUpperCase()} / {p.asset}
                          </span>
                        </td>
                        <td className="font-mono">{p.amount}</td>
                        <td className="font-mono" style={{ fontSize: 12 }}>{p.to_address}</td>
                        <td>
                          <span style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: p.status === "failed" ? "#fef2f2" : p.status === "confirmed" ? "var(--emerald-soft)" : "var(--primary-soft)",
                            color: p.status === "failed" ? "#b91c1c" : p.status === "confirmed" ? "var(--emerald)" : "var(--primary)"
                          }}>
                            {p.status}
                          </span>
                          {p.tx_hash && (
                            <div className="font-mono" style={{ fontSize: 10.5, color: "var(--ink-muted)", marginTop: 2 }}>
                              {p.tx_hash.slice(0, 14)}…
                            </div>
                          )}
                          {p.error_message && (
                            <div style={{ fontSize: 11, color: "#b91c1c", marginTop: 2 }}>{p.error_message}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "developers" && (
            <div key="developers" className="fade-in" style={{ display: "grid", gap: 20 }}>
              <div className="dash-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h3 style={{ fontSize: 17 }}>API Keys</h3>
                  <button className="btn btn-primary" onClick={handleCreateKey}>Generate API Key</button>
                </div>
                {newApiKeyRaw && (
                  <div style={{ padding: 12, background: "var(--emerald-soft)", color: "var(--emerald)", borderRadius: 10, marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <code style={{ fontSize: 13 }}>Copy now (shown once): {newApiKeyRaw}</code>
                    <button className="btn btn-emerald" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => copyText("apikey", newApiKeyRaw)}>
                      {copiedId === "apikey" ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}
                {apiKeys.map((k) => (
                  <div key={k.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid rgba(15,23,42,0.06)", fontSize: 13, gap: 10 }}>
                    <span><strong>{k.name}</strong> (<code style={{ color: "var(--ink-secondary)" }}>{k.prefix}...</code>)</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ color: k.is_active ? "var(--emerald)" : "var(--danger)", fontWeight: 600 }}>{k.is_active ? "Active" : "Revoked"}</span>
                      {k.is_active && (
                        <button type="button" className="btn btn-soft" style={{ padding: "4px 10px", fontSize: 12, color: "#b91c1c" }} onClick={() => handleRevokeKey(k.id)}>
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="dash-card">
                <h3 style={{ marginBottom: 6, fontSize: 17 }}>Webhooks (HMAC-SHA256)</h3>
                <p style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 14 }}>
                  Create multiple webhook endpoints and pass <code>webhook_id</code> on <code>POST /v1/invoices</code>. Invoices without a <code>webhook_id</code> do not send webhooks (poll <code>GET /v1/invoices/&#123;id&#125;</code> instead).
                </p>

                <form onSubmit={handleCreateWebhookEndpoint} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
                  <input className="dash-input" style={{ width: 180 }} placeholder="Label (e.g. Store A)" value={newWhName} onChange={(e) => setNewWhName(e.target.value)} required />
                  <input className="dash-input" style={{ flex: 1, minWidth: 240 }} placeholder="https://yourstore.com/webhooks/gately" value={newWhUrl} onChange={(e) => setNewWhUrl(e.target.value)} required />
                  <button type="submit" className="btn btn-primary">Add Webhook</button>
                </form>

                {webhooks.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--ink-muted)", marginBottom: 12 }}>No webhooks saved yet. Create one above to get its <code>webhook_id</code>.</p>
                ) : (
                  <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
                    {webhooks.map((w) => (
                      <div key={w.id} style={{ padding: 12, borderRadius: 10, background: "var(--bg-soft)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                        <div style={{ display: "grid", gap: 4 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{w.name}</div>
                          <div style={{ fontSize: 12, color: "var(--ink-secondary)", wordBreak: "break-all" }}>{w.url}</div>
                          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11.5, color: "var(--ink-muted)" }}>
                            <span>ID: <code style={{ color: "var(--ink)" }}>{w.id}</code></span>
                            <span>Secret: <code style={{ color: "var(--ink)" }}>{w.secret}</code></span>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button type="button" className="btn btn-soft" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => copyText(`whid-${w.id}`, w.id)}>
                            {copiedId === `whid-${w.id}` ? "Copied ID" : "Copy ID"}
                          </button>
                          <button type="button" className="btn btn-soft" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => copyText(`whsec-${w.id}`, w.secret)}>
                            {copiedId === `whsec-${w.id}` ? "Copied Secret" : "Copy Secret"}
                          </button>
                          <button type="button" className="btn btn-soft" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => handleTestWebhookEndpoint(w.id)}>
                            Test
                          </button>
                          <button type="button" className="btn btn-soft" style={{ padding: "5px 10px", fontSize: 12, color: "#b91c1c" }} onClick={() => handleDeleteWebhookEndpoint(w.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {me && (
                  <details style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    <summary style={{ cursor: "pointer", marginBottom: 8 }}>Legacy Single Webhook URL (optional)</summary>
                    <form onSubmit={handleSaveWebhook} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
                      <input className="dash-input" style={{ flex: 1, minWidth: 260 }} placeholder="https://yourstore.com/webhooks/gately" value={whUrl} onChange={(e) => setWhUrl(e.target.value)} />
                      <button type="submit" className="btn btn-soft">Save URL</button>
                      <button type="button" onClick={handleTestWebhook} className="btn btn-soft">Test</button>
                    </form>
                  </details>
                )}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div key="settings" className="fade-in" style={{ display: "grid", gap: 20 }}>
              {/* Settlement Mode Switcher */}
              <div className="dash-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                  <div>
                    <h3 style={{ fontSize: 18, marginBottom: 4 }}>Settlement Mode</h3>
                    <p style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                      Switch how your account handles incoming invoices. Custodial is enabled by default; Non-Custodial and Hybrid unlock after the $1 one-time activation.
                    </p>
                  </div>
                  {!nonCustodialUnlocked && (
                    <button className="btn btn-primary" onClick={handleActivateAllNonCustodial}>
                      {activationInvoice && (activationInvoice.status === "pending" || activationInvoice.status === "confirming") && activationSecondsLeft > 0
                        ? "Resume $1 Activation Payment"
                        : `Activate Non-Custodial ($${activationFeeUsd} One-Time)`}
                    </button>
                  )}
                </div>

                {!nonCustodialUnlocked && activationInvoice && (
                  <div
                    style={{
                      marginBottom: 16,
                      padding: "12px 16px",
                      borderRadius: 12,
                      background:
                        activationInvoice.status === "underpaid"
                          ? "#fef2f2"
                          : activationInvoice.status === "confirming"
                            ? "#eff6ff"
                            : "#fffbeb",
                      border:
                        activationInvoice.status === "underpaid"
                          ? "1px solid #fecaca"
                          : activationInvoice.status === "confirming"
                            ? "1px solid #bfdbfe"
                            : "1px solid #fde68a",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10
                    }}
                  >
                    <div style={{ fontSize: 13, color: "var(--ink)" }}>
                      {activationInvoice.status === "confirming" && (
                        <>
                          <strong>Activation payment confirming:</strong> {activationInvoice.confirmations}/{activationInvoice.required_confirmations} confirmations on {activationInvoice.chain.toUpperCase()}.
                        </>
                      )}
                      {activationInvoice.status === "pending" && activationSecondsLeft > 0 && (
                        <>
                          <strong>Activation payment pending:</strong>{" "}
                          {activationInvoice.deposit_address
                            ? `${activationInvoice.expected_amount} ${activationInvoice.asset} on ${activationInvoice.chain.toUpperCase()} (${Math.floor(activationSecondsLeft / 60)}:${String(activationSecondsLeft % 60).padStart(2, "0")} left)`
                            : `Select a network to pay $${activationFeeUsd.toFixed(2)}.`}
                        </>
                      )}
                      {activationInvoice.status === "underpaid" && (
                        <>
                          <strong>Underpaid activation invoice:</strong> Received {activationInvoice.paid_amount} {activationInvoice.asset} of {activationInvoice.expected_amount} {activationInvoice.asset}.
                        </>
                      )}
                      {(activationInvoice.status === "expired" || activationInvoice.status === "cancelled" || (activationInvoice.status === "pending" && activationSecondsLeft === 0)) && (
                        <>
                          <strong>Previous activation invoice {activationInvoice.status === "cancelled" ? "cancelled" : "expired"}.</strong> Generate a fresh $${activationFeeUsd} invoice to unlock Non-Custodial mode.
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => {
                        setActivationError("");
                        setActivationCancelConfirm(false);
                        setActivationModalOpen(true);
                      }}
                    >
                      Open Checkout
                    </button>
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 14 }}>
                  {(
                    [
                      {
                        id: "custodial" as SettlementMode,
                        title: "Custodial Mode",
                        badge: "Default • Available to All",
                        desc: "Shared pool infrastructure with 0.5% + gas fee. Zero setup required.",
                        locked: false
                      },
                      {
                        id: "non_custodial" as SettlementMode,
                        title: "Non-Custodial Mode",
                        badge: nonCustodialUnlocked ? "Unlocked • 0% Fee" : "Requires $1 Activation",
                        desc: "Isolated per-user BIP-39 seed wallets across all chains. You manage gas.",
                        locked: !nonCustodialUnlocked
                      },
                      {
                        id: "hybrid" as SettlementMode,
                        title: "Hybrid Mode",
                        badge: nonCustodialUnlocked ? "Unlocked • Flexible" : "Requires $1 Activation",
                        desc: "Use either Custodial or Non-Custodial per invoice via the optional tier field (auto-selects best route when omitted).",
                        locked: !nonCustodialUnlocked
                      }
                    ]
                  ).map((mode) => {
                    const active = settlementMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        disabled={mode.locked}
                        onClick={() => handleSelectSettlementMode(mode.id)}
                        style={{
                          textAlign: "left",
                          padding: 18,
                          borderRadius: 14,
                          border: active ? "2px solid var(--primary)" : "1px solid rgba(15,23,42,0.08)",
                          background: active ? "var(--primary-soft)" : mode.locked ? "var(--bg-soft)" : "#ffffff",
                          opacity: mode.locked ? 0.68 : 1,
                          cursor: mode.locked ? "not-allowed" : "pointer",
                          transition: "0.15s ease"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <strong style={{ fontSize: 15, color: "var(--ink)" }}>{mode.title}</strong>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: active ? "#ffffff" : "var(--bg-muted)", color: active ? "var(--primary)" : "var(--ink-secondary)" }}>
                            {active ? "Active" : mode.badge}
                          </span>
                        </div>
                        <p style={{ fontSize: 12.5, color: "var(--ink-secondary)", lineHeight: 1.5 }}>{mode.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {me && (
                <div className="dash-card">
                  <h3 style={{ marginBottom: 12, fontSize: 17 }}>Account Profile</h3>
                  <div style={{ display: "grid", gap: 10, fontSize: 14, color: "var(--ink-secondary)" }}>
                    <div><strong>Business Name:</strong> {me.business_name}</div>
                    <div><strong>Email:</strong> {me.email}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {zeroBalancePromptOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setZeroBalancePromptOpen(false); }}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.48)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 70 }}
        >
          <div className="dash-card fade-in" style={{ width: "100%", maxWidth: 480, display: "grid", gap: 16, boxShadow: "var(--shadow-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 999, background: "var(--primary-soft)", color: "var(--primary)", fontSize: 11, fontWeight: 700 }}>
                Welcome to Gately
              </span>
              <button type="button" className="btn btn-soft" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => setZeroBalancePromptOpen(false)}>Skip</button>
            </div>
            <div>
              <h3 style={{ fontSize: 20, marginBottom: 6 }}>Fund your account to get started</h3>
              <p style={{ fontSize: 13, color: "var(--ink-secondary)", lineHeight: 1.55 }}>
                Your Custodial Platform Balance and Non-Custodial Index 0 wallets currently have no crypto. Choose how you want to top up:
              </p>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <button
                type="button"
                className="dash-card"
                style={{ textAlign: "left", cursor: "pointer", border: "1px solid rgba(37,99,235,0.22)", background: "var(--primary-soft)" }}
                onClick={() => {
                  setZeroBalancePromptOpen(false);
                  setTopupInvoice(null);
                  setTopupMode("custodial");
                  setTopupModalOpen(true);
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--primary)", marginBottom: 4 }}>1. Top Up Custodial Platform Balance →</div>
                <div style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>
                  Deposit any amount ≥ $0.50 (0% top-up fee). Great for instant API autopay &amp; pooled settlements without managing gas.
                </div>
              </button>
              <button
                type="button"
                className="dash-card"
                style={{ textAlign: "left", cursor: "pointer", border: "1px solid rgba(15,23,42,0.1)" }}
                onClick={() => {
                  setZeroBalancePromptOpen(false);
                  setTopupInvoice(null);
                  setTopupMode("non_custodial");
                  setTopupModalOpen(true);
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)", marginBottom: 4 }}>2. Top Up Non-Custodial Wallet (Index 0) →</div>
                <div style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>
                  Pick an activated chain and send crypto or native gas directly to your isolated Index 0 address (0% ongoing fee).
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {topupModalOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setTopupModalOpen(false); }}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 65 }}
        >
          <div className="dash-card fade-in" style={{ width: "100%", maxWidth: 490, display: "grid", gap: 14, boxShadow: "var(--shadow-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: 19 }}>Top Up Account</h3>
              <button type="button" className="btn btn-soft" onClick={() => setTopupModalOpen(false)}>Close</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, background: "var(--bg-soft)", padding: 4, borderRadius: 12 }}>
              <button
                type="button"
                className={topupMode === "custodial" ? "btn btn-primary" : "btn btn-soft"}
                style={{ padding: "8px 10px", fontSize: 12.5 }}
                onClick={() => { setTopupMode("custodial"); setTopupInvoice(null); }}
              >
                Custodial Balance
              </button>
              <button
                type="button"
                className={topupMode === "non_custodial" ? "btn btn-primary" : "btn btn-soft"}
                style={{ padding: "8px 10px", fontSize: 12.5 }}
                onClick={() => { setTopupMode("non_custodial"); setTopupInvoice(null); }}
              >
                Non-Custodial (Index 0)
              </button>
            </div>

            {topupMode === "custodial" ? (
              <>
                <p style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                  Custodial top-ups accept any amount ≥ $0.50 with <strong>0% platform fee</strong> (only sweep gas applies) and credit your Platform Balance automatically.
                </p>
                {!topupInvoice ? (
                  <form onSubmit={handleStartTopup} style={{ display: "grid", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Network</label>
                      <select
                        className="dash-input"
                        value={topupChain}
                        onChange={(e) => {
                          const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value)!;
                          setTopupChain(next.id);
                          setTopupAsset(next.assets[0].symbol);
                        }}
                      >
                        {CHAIN_REGISTRY.filter((c) => c.pooledSupported).map((c) => (
                          <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Asset</label>
                      <select className="dash-input" value={topupAsset} onChange={(e) => setTopupAsset(e.target.value)}>
                        {(CHAIN_REGISTRY.find((c) => c.id === topupChain)?.assets || []).map((a) => (
                          <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Estimated Amount (USD, min $0.50)</label>
                      <input className="dash-input" type="number" step="0.01" min="0.5" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={topupLoading}>
                      {topupLoading ? "Generating Address..." : "Generate Custodial Top-Up Address"}
                    </button>
                  </form>
                ) : (
                  <div style={{ display: "grid", gap: 10, padding: 14, borderRadius: 12, background: "var(--bg-soft)" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)" }}>
                      {topupInvoice.chain.toUpperCase()} • {topupInvoice.asset} (Status: {topupInvoice.status})
                    </div>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 4 }}>DEPOSIT ADDRESS (ANY AMOUNT ≥ $0.50 ACCEPTED)</div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <code style={{ fontSize: 12, wordBreak: "break-all" }}>{topupInvoice.deposit_address}</code>
                        <button type="button" className="btn btn-soft" onClick={() => copyText("topup-addr", topupInvoice.deposit_address)}>
                          {copiedId === "topup-addr" ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                    <a href={`${CHECKOUT_URL}/?id=${topupInvoice.id}`} target="_blank" rel="noreferrer" className="btn btn-soft" style={{ textDecoration: "none", justifySelf: "start" }}>
                      Open Hosted QR Checkout ↗
                    </a>
                  </div>
                )}
              </>
            ) : (
              (() => {
                const dedicatedChains = merchantChains.filter((c) => c.tier === "dedicated" && c.dedicated_address);
                const selectedDedicated = dedicatedChains.find((c) => c.spec.id === topupChain) || dedicatedChains[0];
                const selectedBal = selectedDedicated ? chainBalances.find((w) => w.chain === selectedDedicated.spec.id) : undefined;
                if (dedicatedChains.length === 0) {
                  return (
                    <div style={{ display: "grid", gap: 12, padding: 16, borderRadius: 12, background: "var(--bg-soft)" }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>No Non-Custodial Wallets Activated Yet</div>
                      <p style={{ fontSize: 12.5, color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                        Unlock the $1 one-time Non-Custodial tier to generate your isolated Index 0 wallets across all chains with 0% ongoing platform fee.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => { setTopupModalOpen(false); setTab("chains"); }}
                      >
                        Go to Networks &amp; Wallets →
                      </button>
                    </div>
                  );
                }
                return (
                  <div style={{ display: "grid", gap: 12 }}>
                    <p style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                      Choose a chain and send tokens or native gas directly to your dedicated <strong>Index 0</strong> wallet. Balance updates directly from the blockchain (0% fee).
                    </p>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Select Activated Chain</label>
                      <select
                        className="dash-input"
                        value={selectedDedicated?.spec.id || ""}
                        onChange={(e) => setTopupChain(e.target.value)}
                      >
                        {dedicatedChains.map((c) => (
                          <option key={c.spec.id} value={c.spec.id}>{c.spec.name} ({c.spec.standard})</option>
                        ))}
                      </select>
                    </div>
                    {selectedDedicated?.dedicated_address && (
                      <div style={{ display: "grid", gap: 10, padding: 14, borderRadius: 12, background: "var(--bg-soft)" }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--ink-muted)" }}>
                          YOUR {selectedDedicated.spec.name.toUpperCase()} INDEX 0 DEPOSIT ADDRESS
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <code style={{ fontSize: 12, wordBreak: "break-all" }}>{selectedDedicated.dedicated_address}</code>
                          <button type="button" className="btn btn-soft" onClick={() => copyText("nc-topup-addr", selectedDedicated.dedicated_address!)}>
                            {copiedId === "nc-topup-addr" ? "Copied" : "Copy"}
                          </button>
                        </div>
                        {selectedBal && (
                          <div style={{ fontSize: 12, color: "var(--ink-secondary)", borderTop: "1px solid rgba(15,23,42,0.06)", paddingTop: 8 }}>
                            <div>Native Gas: <strong>{selectedBal.native_balance} {selectedBal.native_symbol}</strong> {selectedBal.low_gas ? "(Low Gas — top up for token payouts)" : ""}</div>
                            {Object.entries(selectedBal.balances || {}).map(([sym, amt]) => (
                              <div key={sym}>{sym}: <strong>{amt}</strong></div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {transferModalOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setTransferModalOpen(false); }}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 65 }}
        >
          <form onSubmit={handleTransfer} className="dash-card fade-in" style={{ width: "100%", maxWidth: 490, display: "grid", gap: 14, boxShadow: "var(--shadow-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: 19 }}>Transfer Between Custodial &amp; Non-Custodial</h3>
              <button type="button" className="btn btn-soft" onClick={() => setTransferModalOpen(false)}>Close</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, background: "var(--bg-soft)", padding: 4, borderRadius: 12 }}>
              <button
                type="button"
                className={transferDirection === "custodial_to_non_custodial" ? "btn btn-primary" : "btn btn-soft"}
                style={{ padding: "8px 10px", fontSize: 12 }}
                onClick={() => setTransferDirection("custodial_to_non_custodial")}
              >
                Custodial → Non-Custodial
              </button>
              <button
                type="button"
                className={transferDirection === "non_custodial_to_custodial" ? "btn btn-primary" : "btn btn-soft"}
                style={{ padding: "8px 10px", fontSize: 12 }}
                onClick={() => setTransferDirection("non_custodial_to_custodial")}
              >
                Non-Custodial → Custodial
              </button>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Network (Same-Chain Transfer)</label>
              <select
                className="dash-input"
                value={transferChain}
                onChange={(e) => {
                  const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value)!;
                  setTransferChain(next.id);
                  setTransferAsset(next.assets[0].symbol);
                }}
              >
                {CHAIN_REGISTRY.filter((c) => c.pooledSupported).map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Asset (Same-Asset, No Swap)</label>
              <select className="dash-input" value={transferAsset} onChange={(e) => setTransferAsset(e.target.value)}>
                {(CHAIN_REGISTRY.find((c) => c.id === transferChain)?.assets || []).map((a) => (
                  <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Amount ({transferAsset})</label>
              <input className="dash-input" type="number" step="0.0001" min="0.0001" placeholder="10.00" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} required />
            </div>
            <div style={{ padding: 12, borderRadius: 12, background: "var(--primary-soft)", color: "var(--ink-secondary)", fontSize: 12, lineHeight: 1.55 }}>
              <div style={{ fontWeight: 700, color: "var(--primary)", marginBottom: 4 }}>Fee &amp; Gas Guidance (0% Platform Fee)</div>
              {transferDirection === "custodial_to_non_custodial" ? (
                <span>
                  Moves <strong>{transferAsset}</strong> from your Custodial Balance to your Non-Custodial Index 0 wallet on <strong>{transferChain.toUpperCase()}</strong>. Platform fee is <strong>0%</strong>; only network gas applies.
                </span>
              ) : (
                <span>
                  Sends <strong>{transferAsset}</strong> from your Non-Custodial Index 0 wallet to your Custodial Platform Balance on <strong>{transferChain.toUpperCase()}</strong>. Platform fee is <strong>0%</strong>; requires native gas in your Index 0 wallet to broadcast.
                </span>
              )}
            </div>
            <button type="submit" className="btn btn-primary" disabled={transferLoading}>
              {transferLoading ? "Broadcasting Transfer..." : "Confirm & Transfer"}
            </button>
          </form>
        </div>
      )}

      {showPayoutModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 60 }}>
          <form onSubmit={handleCreatePayout} className="dash-card fade-in" style={{ width: "100%", maxWidth: 440, display: "grid", gap: 14, boxShadow: "var(--shadow-lg)" }}>
            <h3 style={{ fontSize: 19 }}>Direct Payout Withdrawal</h3>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Network</label>
              <select
                className="dash-input"
                value={payChain}
                onChange={(e) => {
                  const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value)!;
                  setPayChain(next.id);
                  setPayAsset(next.assets[0].symbol);
                }}
              >
                {CHAIN_REGISTRY.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Asset</label>
              <select className="dash-input" value={payAsset} onChange={(e) => setPayAsset(e.target.value)}>
                {selectedPayChain.assets.map((a) => (
                  <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Destination Address</label>
              <input className="dash-input" placeholder="0x... / T... / ltc1..." value={payTo} onChange={(e) => setPayTo(e.target.value)} required />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Amount</label>
              <input className="dash-input" placeholder="25.00" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
              <button type="button" onClick={() => setShowPayoutModal(false)} className="btn btn-soft">Cancel</button>
              <button type="submit" className="btn btn-primary">Broadcast Payout</button>
            </div>
          </form>
        </div>
      )}

      {activationModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActivationCancelConfirm(false);
              setActivationModalOpen(false);
            }
          }}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20, zIndex: 70 }}
        >
          <div className="dash-card fade-in" style={{ width: "100%", maxWidth: 520, display: "grid", gap: 16, boxShadow: "var(--shadow-lg)", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <h3 style={{ fontSize: 19, marginBottom: 4 }}>Non-Custodial Tier Activation</h3>
                <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                  One-time ${activationFeeUsd.toFixed(2)} USD payment to unlock isolated BIP-39 wallets &amp; 0% fee mode across all chains.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => {
                  setActivationCancelConfirm(false);
                  setActivationModalOpen(false);
                }}
                aria-label="Close activation checkout"
              >
                Close
              </button>
            </div>

            {activationError && (
              <div style={{ padding: "10px 12px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
                {activationError}
              </div>
            )}

            {nonCustodialUnlocked || activationInvoice?.status === "paid" || activationInvoice?.status === "overpaid" ? (
              <div style={{ padding: 18, borderRadius: 12, background: "#ecfdf5", border: "1px solid #a7f3d0", display: "grid", gap: 8 }}>
                <strong style={{ color: "#065f46", fontSize: 16 }}>Non-Custodial Tier Unlocked!</strong>
                <p style={{ fontSize: 13, color: "#047857" }}>
                  Your ${activationFeeUsd.toFixed(2)} payment has been confirmed. Non-Custodial and Hybrid settlement modes are now active across all supported chains.
                </p>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
                  <button type="button" className="btn btn-primary" onClick={() => setActivationModalOpen(false)}>
                    Done
                  </button>
                </div>
              </div>
            ) : activationInvoice?.status === "confirming" ? (
              <div style={{ padding: 16, borderRadius: 12, background: "#eff6ff", border: "1px solid #bfdbfe", display: "grid", gap: 8 }}>
                <strong style={{ color: "#1e40af", fontSize: 15 }}>Payment Detected — Confirming On-Chain</strong>
                <p style={{ fontSize: 13, color: "#1d4ed8" }}>
                  Confirmations: <strong>{activationInvoice.confirmations} / {activationInvoice.required_confirmations}</strong> on {activationInvoice.chain.toUpperCase()}
                </p>
                {activationInvoice.tx_hash && (
                  <div style={{ fontSize: 12, fontFamily: "monospace", wordBreak: "break-all", color: "var(--ink-secondary)" }}>
                    Tx: {activationInvoice.tx_hash}
                  </div>
                )}
                <p style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                  You can safely close this window—your account will unlock automatically once confirmations complete.
                </p>
              </div>
            ) : activationInvoice?.status === "underpaid" ? (
              <div style={{ padding: 16, borderRadius: 12, background: "#fef2f2", border: "1px solid #fecaca", display: "grid", gap: 10 }}>
                <strong style={{ color: "#991b1b", fontSize: 15 }}>Underpaid Invoice Detected</strong>
                <p style={{ fontSize: 13, color: "#7f1d1d" }}>
                  Received <strong>{activationInvoice.paid_amount} {activationInvoice.asset}</strong>, but <strong>{activationInvoice.expected_amount} {activationInvoice.asset}</strong> was required. Underpaid invoices cannot auto-unlock.
                </p>
                <button type="button" className="btn btn-primary" disabled={activationLoading} onClick={handleStartFreshActivationInvoice}>
                  {activationLoading ? "Creating..." : `Start New $${activationFeeUsd.toFixed(2)} Invoice`}
                </button>
              </div>
            ) : !activationInvoice || activationInvoice.status === "expired" || activationInvoice.status === "cancelled" || (activationInvoice.status === "pending" && activationInvoice.expires_at && activationSecondsLeft === 0) ? (
              <div style={{ padding: 16, borderRadius: 12, background: "var(--bg-soft)", border: "1px solid rgba(15,23,42,0.08)", display: "grid", gap: 12 }}>
                <div style={{ fontSize: 13, color: "var(--ink-secondary)" }}>
                  {activationInvoice ? `This activation invoice is ${activationInvoice.status === "cancelled" ? "cancelled" : "expired"}.` : "Ready to generate your $1 activation invoice."}
                </div>
                <button type="button" className="btn btn-primary" disabled={activationLoading} onClick={handleStartFreshActivationInvoice}>
                  {activationLoading ? "Generating..." : `Generate Fresh $${activationFeeUsd.toFixed(2)} Invoice`}
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>
                      Payment Network
                    </label>
                    <select
                      className="dash-input"
                      value={activationChain}
                      disabled={activationLoading}
                      onChange={(e) => {
                        const next = CHAIN_REGISTRY.find((c) => c.id === e.target.value);
                        if (!next) return;
                        setActivationChain(next.id);
                        setActivationAsset(next.assets[0].symbol);
                      }}
                    >
                      {CHAIN_REGISTRY.filter((c) => c.pooledSupported).map((c) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.standard})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>
                      Coin / Token
                    </label>
                    <select
                      className="dash-input"
                      value={activationAsset}
                      disabled={activationLoading}
                      onChange={(e) => setActivationAsset(e.target.value)}
                    >
                      {(CHAIN_REGISTRY.find((c) => c.id === activationChain)?.assets || []).map((a) => (
                        <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {(!activationInvoice.deposit_address ||
                  activationInvoice.chain !== activationChain ||
                  activationInvoice.asset !== activationAsset) && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={activationLoading}
                    onClick={() => handleSelectActivationAsset(activationChain, activationAsset)}
                  >
                    {activationLoading
                      ? "Generating Deposit Address..."
                      : activationInvoice.deposit_address
                        ? `Switch Payment to ${activationAsset} on ${activationChain.toUpperCase()}`
                        : `Continue with ${activationAsset} on ${activationChain.toUpperCase()}`}
                  </button>
                )}

                {activationInvoice.deposit_address && (
                  <div style={{ padding: 16, borderRadius: 12, background: "var(--bg-soft)", border: "1px solid rgba(15,23,42,0.08)", display: "grid", gap: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
                      <span style={{ fontWeight: 700, color: "var(--primary)" }}>
                        {activationInvoice.chain.toUpperCase()} • {activationInvoice.asset}
                      </span>
                      <span style={{ fontWeight: 600, color: activationSecondsLeft < 120 ? "#dc2626" : "var(--ink-secondary)" }}>
                        Expires in {Math.floor(activationSecondsLeft / 60)}:{String(activationSecondsLeft % 60).padStart(2, "0")}
                      </span>
                    </div>

                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 4 }}>
                        EXACT AMOUNT TO SEND (DO NOT ROUND)
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <code style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>
                          {activationInvoice.expected_amount} {activationInvoice.asset}
                        </code>
                        <button
                          type="button"
                          className="btn btn-soft"
                          onClick={() => copyText("act-amt", activationInvoice.expected_amount)}
                        >
                          {copiedId === "act-amt" ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 4 }}>
                        DEPOSIT ADDRESS
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <code style={{ fontSize: 12.5, wordBreak: "break-all", color: "var(--ink)" }}>
                          {activationInvoice.deposit_address}
                        </code>
                        <button
                          type="button"
                          className="btn btn-soft"
                          onClick={() => copyText("act-addr", activationInvoice.deposit_address)}
                        >
                          {copiedId === "act-addr" ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>

                    {activationInvoice.memo_tag && (
                      <div style={{ padding: 10, borderRadius: 8, background: "#fffbeb", border: "1px solid #fde68a" }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#92400e", marginBottom: 4 }}>
                          REQUIRED MEMO / COMMENT TAG
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <code style={{ fontSize: 13, fontWeight: 700, color: "#78350f" }}>{activationInvoice.memo_tag}</code>
                          <button
                            type="button"
                            className="btn btn-soft"
                            onClick={() => copyText("act-memo", activationInvoice.memo_tag || "")}
                          >
                            {copiedId === "act-memo" ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, paddingTop: 4 }}>
                      <a
                        href={`${CHECKOUT_URL}/?id=${activationInvoice.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-soft"
                        style={{ textDecoration: "none" }}
                      >
                        Open Hosted QR Checkout ↗
                      </a>
                      <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                        Closing this modal keeps your invoice active.
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  {!activationCancelConfirm ? (
                    <button
                      type="button"
                      className="btn btn-soft"
                      style={{ color: "#b91c1c" }}
                      disabled={activationLoading}
                      onClick={() => setActivationCancelConfirm(true)}
                    >
                      Cancel Invoice
                    </button>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12, color: "#991b1b" }}>Already sent funds? Don&apos;t cancel.</span>
                      <button
                        type="button"
                        className="btn btn-soft"
                        style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                        disabled={activationLoading}
                        onClick={handleCancelActivationInvoice}
                      >
                        Confirm Cancel
                      </button>
                      <button type="button" className="btn btn-soft" onClick={() => setActivationCancelConfirm(false)}>
                        Keep
                      </button>
                    </div>
                  )}
                  <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>Auto-checking every 4s…</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

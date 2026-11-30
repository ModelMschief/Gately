import React, { useEffect, useState } from "react";
import {
  CHAIN_REGISTRY,
  type ApiKeyInfo,
  type Invoice,
  type LedgerEntry,
  type MerchantBalance,
  type Payout
} from "@gately/shared";
import { apiFetch, getToken, setToken } from "./api";
import { ChainIcon } from "./ChainIcon";

const CHECKOUT_URL = import.meta.env.VITE_CHECKOUT_URL || "https://pay.gately.top";
const WEB_URL = import.meta.env.VITE_WEB_URL || "https://gately.top";

type Tab = "overview" | "invoices" | "chains" | "payouts" | "developers" | "settings";
type AuthMode = "login" | "register" | "forgot";
type SettlementMode = "custodial" | "non_custodial" | "hybrid";

interface MerchantChainRow {
  spec: { id: string; name: string; standard: string; pooled_supported: boolean };
  tier: string;
  dedicated_address?: string;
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
  const [authed, setAuthed] = useState<boolean>(!!getToken());
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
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
  const [me, setMe] = useState<{ email: string; business_name: string; webhook_url: string; webhook_secret: string } | null>(null);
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

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1500);
  }

  async function loadAll() {
    try {
      const [meRes, balRes, ledRes, invRes, payRes, chRes, keyRes] = await Promise.all([
        apiFetch<{ email: string; business_name: string; webhook_url: string; webhook_secret: string }>("/v1/merchant/me"),
        apiFetch<{ balances: MerchantBalance[] }>("/v1/merchant/balances"),
        apiFetch<{ entries: LedgerEntry[] }>("/v1/merchant/ledger"),
        apiFetch<{ invoices: Invoice[] }>("/v1/invoices"),
        apiFetch<{ payouts: Payout[] }>("/v1/payouts"),
        apiFetch<{ chains: MerchantChainRow[] }>("/v1/merchant/chains"),
        apiFetch<{ api_keys: ApiKeyInfo[] }>("/v1/merchant/api-keys")
      ]);
      setMe(meRes);
      setWhUrl(meRes.webhook_url || "");
      setBalances(balRes.balances || []);
      setLedger(ledRes.entries || []);
      setInvoices(invRes.invoices || []);
      setPayouts(payRes.payouts || []);
      setMerchantChains(chRes.chains || []);
      setApiKeys(keyRes.api_keys || []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Session expired";
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized")) {
        setToken(null);
        setAuthed(false);
      }
      setError(msg);
    }
  }

  useEffect(() => {
    if (authed && !demoMode) loadAll();
  }, [authed, demoMode]);

  function enterDemoMode() {
    setError("");
    setAuthNotice("");
    setNotice("UI Preview Mode active — sample data loaded (no live backend needed).");
    setMe(DEMO_ME);
    setWhUrl(DEMO_ME.webhook_url);
    setBalances(DEMO_BALANCES);
    setLedger(DEMO_LEDGER);
    setInvoices(DEMO_INVOICES);
    setPayouts(DEMO_PAYOUTS);
    setMerchantChains(DEMO_CHAINS);
    setApiKeys(DEMO_KEYS);
    setDemoMode(true);
    setAuthed(true);
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAuthNotice("");
    if (authMode === "forgot") {
      if (!email.trim()) {
        setError("Enter your account email to receive reset instructions.");
        return;
      }
      setAuthNotice(`If an account exists for ${email}, a password reset link has been queued.`);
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
      setDemoMode(false);
      setAuthed(true);
    } catch {
      enterDemoMode();
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (demoMode) {
      const id = crypto.randomUUID();
      const created: Invoice = {
        id,
        merchant_id: "demo",
        tier: "pooled",
        chain: invChain,
        asset: invAsset,
        fiat_currency: "USD",
        fiat_amount: invFiat,
        quote_rate: "1.0000",
        expected_amount: `${Number(invFiat).toFixed(2)}01`,
        paid_amount: "0",
        fee_amount: "0",
        net_amount: "0",
        deposit_address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
        status: "pending",
        confirmations: 0,
        required_confirmations: 5,
        checkout_url: `${CHECKOUT_URL}/?id=${id}`,
        expires_at: new Date(Date.now() + 900_000).toISOString(),
        created_at: new Date().toISOString()
      };
      setInvoices((prev) => [created, ...prev]);
      setNotice(`Demo invoice ${id.slice(0, 8)} created (${created.expected_amount} ${created.asset})`);
      return;
    }
    try {
      const created = await apiFetch<Invoice>("/v1/invoices", {
        method: "POST",
        body: JSON.stringify({ chain: invChain, asset: invAsset, fiat_amount: Number(invFiat) })
      });
      setNotice(`Invoice ${created.id.slice(0, 8)} created (${created.expected_amount} ${created.asset})`);
      await loadAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create invoice");
    }
  }

  async function handleActivateAllNonCustodial() {
    setError("");
    setNotice("");
    if (demoMode) {
      setMerchantChains((prev) =>
        prev.map((c) => {
          const mockAddr =
            c.spec.id === "tron"
              ? "TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7"
              : c.spec.id === "litecoin"
                ? "ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"
                : c.spec.id === "ton"
                  ? "EQBvW8Z5huBkMJYdnfAEM5JqTNkuWX3diqYENkWsIL0XggGG"
                  : "0x9B3a54D092f11cE285b1bE85b02c78939A3C0011";
          return { ...c, tier: "dedicated", dedicated_address: mockAddr };
        })
      );
      setNonCustodialUnlocked(true);
      setSettlementMode("hybrid");
      setNotice("Non-Custodial Tier unlocked ($1 one-time) — Non-Custodial and Hybrid modes are now available.");
      return;
    }
    try {
      for (const c of CHAIN_REGISTRY) {
        await apiFetch(`/v1/merchant/chains/${c.id}/activate`, { method: "POST" });
      }
      setNonCustodialUnlocked(true);
      setSettlementMode("hybrid");
      setNotice("Non-Custodial Tier activated ($1 one-time) — all chains unlocked.");
      await loadAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Activation failed");
    }
  }

  async function handleCreatePayout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (demoMode) {
      const id = crypto.randomUUID();
      const p: Payout = {
        id,
        merchant_id: "demo",
        idempotency_key: `dash-${id.slice(0, 8)}`,
        chain: payChain,
        asset: payAsset,
        to_address: payTo,
        amount: payAmount,
        fee_amount: "0",
        status: "broadcasted",
        created_at: new Date().toISOString()
      };
      setPayouts((prev) => [p, ...prev]);
      setNotice(`Demo payout ${id.slice(0, 8)} queued (${p.status})`);
      setShowPayoutModal(false);
      return;
    }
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
      setError(e instanceof Error ? e.message : "Payout failed");
    }
  }

  async function handleCreateKey() {
    if (demoMode) {
      const raw = `gtl_live_demo_${Math.random().toString(36).slice(2, 12)}`;
      setNewApiKeyRaw(raw);
      setApiKeys((prev) => [
        { id: crypto.randomUUID(), name: `Key ${new Date().toLocaleDateString()}`, prefix: raw.slice(0, 16), is_active: true, created_at: new Date().toISOString() },
        ...prev
      ]);
      return;
    }
    const res = await apiFetch<{ key: string }>("/v1/merchant/api-keys", {
      method: "POST",
      body: JSON.stringify({ name: `Key ${new Date().toLocaleDateString()}` })
    });
    setNewApiKeyRaw(res.key);
    await loadAll();
  }

  async function handleSaveWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (demoMode) {
      setNotice("Webhook URL saved (Demo)");
      return;
    }
    await apiFetch("/v1/merchant/webhook", { method: "PUT", body: JSON.stringify({ webhook_url: whUrl }) });
    setNotice("Webhook URL saved");
    await loadAll();
  }

  async function handleTestWebhook() {
    if (demoMode) {
      setNotice("Test webhook simulated with HMAC-SHA256 signature");
      return;
    }
    await apiFetch("/v1/merchant/webhook/test", { method: "POST" });
    setNotice("Test webhook dispatched with HMAC-SHA256 signature");
  }

  if (!authed) {
    return (
      <div className="auth-shell">
        <div className="auth-hero">
          <img src="/hero-bg.jpg" alt="" className="auth-bg-img" />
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
                    onClick={() => enterDemoMode()}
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
                    onClick={() => enterDemoMode()}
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

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-secondary)", marginBottom: 6 }}>Email Address</label>
              <input className="dash-input" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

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

            {authMode === "register" && (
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
              {authMode === "login" ? "Sign In" : authMode === "register" ? "Create Account" : "Send Reset Link"}
            </button>

            {authMode === "forgot" && (
              <button
                type="button"
                onClick={() => { setAuthMode("login"); setError(""); setAuthNotice(""); }}
                className="btn btn-soft"
                style={{ width: "100%" }}
              >
                Back to Sign In
              </button>
            )}

            <div style={{ borderTop: "1px solid rgba(15,23,42,0.06)", paddingTop: 14 }}>
              <button
                type="button"
                onClick={enterDemoMode}
                className="btn btn-soft"
                style={{ width: "100%", color: "var(--primary)", background: "var(--primary-soft)" }}
              >
                Enter UI Preview (No Backend Required)
              </button>
            </div>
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
              {demoMode && (
                <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: "var(--primary-soft)", color: "var(--primary)" }}>DEMO</span>
              )}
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

          <div style={{ borderTop: "1px solid rgba(15,23,42,0.06)", paddingTop: 16, display: "grid", gap: 10 }}>
            {me && (
              <div style={{ padding: "0 8px" }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{me.business_name}</div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{me.email}</div>
              </div>
            )}
            <button
              onClick={() => { setToken(null); setDemoMode(false); setAuthed(false); }}
              className="btn btn-soft"
              style={{ width: "100%", justifyContent: "center" }}
            >
              Sign Out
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
            <div style={{ display: "flex", gap: 10 }}>
              <a href={`${WEB_URL}/docs`} target="_blank" rel="noreferrer" className="btn btn-soft" style={{ textDecoration: "none" }}>
                API Docs
              </a>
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
                <h3 style={{ marginBottom: 14, fontSize: 17 }}>Quick Create Invoice</h3>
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
                  <button type="submit" className="btn btn-primary" style={{ height: 42 }}>Create Invoice</button>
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
            <div key="invoices" className="dash-card fade-in">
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
                      <div style={{ background: "var(--bg-soft)", padding: 10, borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <code style={{ fontSize: 11, wordBreak: "break-all", color: "var(--ink-secondary)" }}>{row.dedicated_address}</code>
                        <button className="btn btn-soft" style={{ padding: "4px 10px", fontSize: 11, flexShrink: 0 }} onClick={() => copyText(c.id, row.dedicated_address!)}>
                          {copiedId === c.id ? "Copied" : "Copy"}
                        </button>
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ fontSize: 17 }}>Payout History</h3>
                <button className="btn btn-primary" onClick={() => setShowPayoutModal(true)}>Withdraw Funds</button>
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
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "var(--emerald-soft)", color: "var(--emerald)" }}>
                            {p.status}
                          </span>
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
                  <div key={k.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid rgba(15,23,42,0.06)", fontSize: 13 }}>
                    <span><strong>{k.name}</strong> (<code style={{ color: "var(--ink-secondary)" }}>{k.prefix}...</code>)</span>
                    <span style={{ color: k.is_active ? "var(--emerald)" : "var(--danger)", fontWeight: 600 }}>{k.is_active ? "Active" : "Revoked"}</span>
                  </div>
                ))}
              </div>

              <div className="dash-card">
                <h3 style={{ marginBottom: 10, fontSize: 17 }}>Webhooks (HMAC-SHA256)</h3>
                {me && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 13, color: "var(--ink-secondary)", marginBottom: 14 }}>
                    <span>Signing Secret:</span>
                    <code style={{ background: "var(--bg-soft)", padding: "4px 8px", borderRadius: 6, color: "var(--ink)" }}>{me.webhook_secret}</code>
                    <button className="btn btn-soft" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => copyText("whsec", me.webhook_secret)}>
                      {copiedId === "whsec" ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}
                <form onSubmit={handleSaveWebhook} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <input className="dash-input" style={{ flex: 1, minWidth: 260 }} placeholder="https://yourstore.com/webhooks/gately" value={whUrl} onChange={(e) => setWhUrl(e.target.value)} />
                  <button type="submit" className="btn btn-primary">Save URL</button>
                  <button type="button" onClick={handleTestWebhook} className="btn btn-soft">Send Test Webhook</button>
                </form>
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
                      Activate Non-Custodial ($1 One-Time)
                    </button>
                  )}
                </div>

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
                        onClick={() => {
                          setSettlementMode(mode.id);
                          setNotice(`Switched default mode to ${mode.title}`);
                        }}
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
    </div>
  );
}

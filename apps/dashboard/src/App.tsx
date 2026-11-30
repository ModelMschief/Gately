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

type Tab = "overview" | "invoices" | "chains" | "payouts" | "developers";

interface MerchantChainRow {
  spec: { id: string; name: string; standard: string; pooled_supported: boolean };
  tier: string;
  dedicated_address?: string;
}

const cardStyle: React.CSSProperties = {
  background: "#121b2e",
  border: "1px solid rgba(148,163,184,0.14)",
  borderRadius: 14,
  padding: 20
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 8,
  background: "#070b14",
  border: "1px solid rgba(148,163,184,0.22)",
  color: "#f8fafc",
  fontSize: 14,
  boxSizing: "border-box"
};

const btnPrimary: React.CSSProperties = {
  background: "#10b981",
  color: "#032016",
  border: "none",
  borderRadius: 8,
  padding: "10px 16px",
  fontWeight: 600,
  cursor: "pointer"
};

export default function App() {
  const [authed, setAuthed] = useState<boolean>(!!getToken());
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [me, setMe] = useState<{ email: string; business_name: string; webhook_url: string; webhook_secret: string } | null>(null);
  const [balances, setBalances] = useState<MerchantBalance[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [merchantChains, setMerchantChains] = useState<MerchantChainRow[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([]);
  const [newApiKeyRaw, setNewApiKeyRaw] = useState("");

  // Invoice quick-create state
  const [invChain, setInvChain] = useState(CHAIN_REGISTRY[0].id);
  const [invAsset, setInvAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [invFiat, setInvFiat] = useState("10.00");

  // Payout modal state
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payChain, setPayChain] = useState(CHAIN_REGISTRY[0].id);
  const [payAsset, setPayAsset] = useState(CHAIN_REGISTRY[0].assets[0].symbol);
  const [payTo, setPayTo] = useState("");
  const [payAmount, setPayAmount] = useState("");

  // Webhook URL state
  const [whUrl, setWhUrl] = useState("");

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
    if (authed) loadAll();
  }, [authed]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const path = authMode === "login" ? "/v1/auth/login" : "/v1/auth/register";
      const body = authMode === "login" ? { email, password } : { email, password, business_name: businessName };
      const res = await apiFetch<{ token: string }>(path, { method: "POST", body: JSON.stringify(body) });
      setToken(res.token);
      setAuthed(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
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

  async function handleActivateDedicated(chainId: string) {
    setError("");
    setNotice("");
    try {
      const res = await apiFetch<{ wallet_address: string; setup_fee_usd: string }>(`/v1/merchant/chains/${chainId}/activate`, {
        method: "POST"
      });
      setNotice(`Dedicated ${chainId.toUpperCase()} wallet activated ($${res.setup_fee_usd}): ${res.wallet_address}`);
      await loadAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Activation failed");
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
      setError(e instanceof Error ? e.message : "Payout failed");
    }
  }

  async function handleCreateKey() {
    const res = await apiFetch<{ key: string }>("/v1/merchant/api-keys", {
      method: "POST",
      body: JSON.stringify({ name: `Key ${new Date().toLocaleDateString()}` })
    });
    setNewApiKeyRaw(res.key);
    await loadAll();
  }

  async function handleSaveWebhook(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/v1/merchant/webhook", { method: "PUT", body: JSON.stringify({ webhook_url: whUrl }) });
    setNotice("Webhook URL saved");
    await loadAll();
  }

  async function handleTestWebhook() {
    await apiFetch("/v1/merchant/webhook/test", { method: "POST" });
    setNotice("Test webhook dispatched with HMAC-SHA256 signature");
  }

  if (!authed) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <form onSubmit={handleAuth} style={{ ...cardStyle, width: "100%", maxWidth: 400, display: "grid", gap: 14 }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>Gately Merchant Portal</h1>
          <p style={{ margin: 0, color: "#94a3b8", fontSize: 14 }}>
            {authMode === "login" ? "Sign in to manage invoices, wallets, and payouts." : "Create your merchant account."}
          </p>
          {error && <div style={{ color: "#f87171", fontSize: 13 }}>{error}</div>}
          {authMode === "register" && (
            <input style={inputStyle} placeholder="Business Name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
          )}
          <input style={inputStyle} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={inputStyle} type="password" placeholder="Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" style={btnPrimary}>{authMode === "login" ? "Sign In" : "Create Account"}</button>
          <button
            type="button"
            onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
            style={{ background: "transparent", border: "none", color: "#38bdf8", cursor: "pointer", fontSize: 13 }}
          >
            {authMode === "login" ? "Need an account? Register" : "Already registered? Sign in"}
          </button>
        </form>
      </div>
    );
  }

  const selectedInvChain = CHAIN_REGISTRY.find((c) => c.id === invChain) || CHAIN_REGISTRY[0];
  const selectedPayChain = CHAIN_REGISTRY.find((c) => c.id === payChain) || CHAIN_REGISTRY[0];

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 20px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <strong style={{ fontSize: 20 }}>Gately Dashboard</strong>
          {me && <div style={{ fontSize: 13, color: "#94a3b8" }}>{me.business_name} ({me.email})</div>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["overview", "invoices", "chains", "payouts", "developers"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid rgba(148,163,184,0.2)",
                background: tab === t ? "#10b981" : "#121b2e",
                color: tab === t ? "#032016" : "#f8fafc",
                fontWeight: 600,
                cursor: "pointer",
                textTransform: "capitalize"
              }}
            >
              {t}
            </button>
          ))}
          <button
            onClick={() => { setToken(null); setAuthed(false); }}
            style={{ padding: "8px 12px", borderRadius: 8, background: "transparent", border: "1px solid rgba(148,163,184,0.2)", color: "#94a3b8", cursor: "pointer" }}
          >
            Sign Out
          </button>
        </div>
      </header>

      {error && <div style={{ ...cardStyle, borderColor: "#ef4444", color: "#fca5a5", marginBottom: 16 }}>{error}</div>}
      {notice && <div style={{ ...cardStyle, borderColor: "#10b981", color: "#6ee7b7", marginBottom: 16 }}>{notice}</div>}

      {tab === "overview" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
            <div style={cardStyle}>
              <div style={{ color: "#94a3b8", fontSize: 13 }}>Active Balances</div>
              {balances.length === 0 ? (
                <div style={{ marginTop: 8, fontSize: 15, color: "#64748b" }}>No settled balances yet</div>
              ) : (
                balances.map((b) => (
                  <div key={`${b.chain}-${b.asset}`} style={{ marginTop: 8, fontWeight: 700, fontSize: 18 }}>
                    {b.balance} {b.asset} <span style={{ fontSize: 12, color: "#94a3b8" }}>({b.chain})</span>
                  </div>
                ))
              )}
            </div>
            <div style={cardStyle}>
              <div style={{ color: "#94a3b8", fontSize: 13 }}>Total Invoices</div>
              <div style={{ marginTop: 8, fontSize: 28, fontWeight: 700 }}>{invoices.length}</div>
            </div>
            <div style={cardStyle}>
              <div style={{ color: "#94a3b8", fontSize: 13 }}>Quick Withdraw</div>
              <button style={{ ...btnPrimary, marginTop: 12 }} onClick={() => setShowPayoutModal(true)}>New Payout</button>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Quick Create Invoice</h3>
            <form onSubmit={handleCreateInvoice} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, alignItems: "end" }}>
              <div>
                <label style={{ fontSize: 12, color: "#94a3b8" }}>Chain</label>
                <select
                  style={inputStyle}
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
                <label style={{ fontSize: 12, color: "#94a3b8" }}>Asset</label>
                <select style={inputStyle} value={invAsset} onChange={(e) => setInvAsset(e.target.value)}>
                  {selectedInvChain.assets.map((a) => (
                    <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#94a3b8" }}>Amount (USD)</label>
                <input style={inputStyle} type="number" step="0.01" min="0.2" value={invFiat} onChange={(e) => setInvFiat(e.target.value)} />
              </div>
              <button type="submit" style={btnPrimary}>Create Invoice</button>
            </form>
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Double-Entry Ledger History</h3>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", color: "#94a3b8", borderBottom: "1px solid rgba(148,163,184,0.14)" }}>
                  <th style={{ padding: "8px 4px" }}>Direction</th>
                  <th>Chain / Asset</th>
                  <th>Amount</th>
                  <th>Balance After</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((e) => (
                  <tr key={e.id} style={{ borderBottom: "1px solid rgba(148,163,184,0.08)" }}>
                    <td style={{ padding: "8px 4px", color: e.direction === "credit" ? "#10b981" : "#f59e0b" }}>{e.direction}</td>
                    <td>{e.chain.toUpperCase()} / {e.asset}</td>
                    <td>{e.amount}</td>
                    <td>{e.balance_after}</td>
                    <td style={{ color: "#94a3b8" }}>{e.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "invoices" && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Invoice Explorer</h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#94a3b8", borderBottom: "1px solid rgba(148,163,184,0.14)" }}>
                <th style={{ padding: "8px 4px" }}>ID</th>
                <th>Tier</th>
                <th>Chain / Asset</th>
                <th>Expected</th>
                <th>Status</th>
                <th>Checkout</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} style={{ borderBottom: "1px solid rgba(148,163,184,0.08)" }}>
                  <td style={{ padding: "8px 4px", fontFamily: "JetBrains Mono, monospace" }}>{inv.id.slice(0, 8)}</td>
                  <td>{inv.tier}</td>
                  <td>{inv.chain.toUpperCase()} / {inv.asset}</td>
                  <td>{inv.expected_amount}</td>
                  <td>{inv.status}</td>
                  <td><a href={inv.checkout_url} target="_blank" rel="noreferrer" style={{ color: "#38bdf8" }}>Open Checkout</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "chains" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}>
          {CHAIN_REGISTRY.map((c) => {
            const row = merchantChains.find((m) => m.spec.id === c.id);
            const isDedicated = row?.tier === "dedicated";
            return (
              <div key={c.id} style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{c.name}</strong>
                  <span style={{ fontSize: 12, color: "#94a3b8" }}>{c.standard}</span>
                </div>
                <div style={{ margin: "10px 0", fontSize: 13, color: "#94a3b8" }}>
                  Status: <strong style={{ color: isDedicated ? "#38bdf8" : "#10b981" }}>{row?.tier || (c.pooledSupported ? "pooled" : "unactivated")}</strong>
                </div>
                {isDedicated && row?.dedicated_address ? (
                  <code style={{ display: "block", fontSize: 11, wordBreak: "break-all", color: "#cbd5e1", background: "#070b14", padding: 8, borderRadius: 6 }}>
                    {row.dedicated_address}
                  </code>
                ) : (
                  <button style={btnPrimary} onClick={() => handleActivateDedicated(c.id)}>
                    Activate Dedicated ($1 one-time)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "payouts" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Payouts</h3>
            <button style={btnPrimary} onClick={() => setShowPayoutModal(true)}>Withdraw Funds</button>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#94a3b8", borderBottom: "1px solid rgba(148,163,184,0.14)" }}>
                <th style={{ padding: "8px 4px" }}>ID</th>
                <th>Chain / Asset</th>
                <th>Amount</th>
                <th>Destination</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid rgba(148,163,184,0.08)" }}>
                  <td style={{ padding: "8px 4px", fontFamily: "JetBrains Mono, monospace" }}>{p.id.slice(0, 8)}</td>
                  <td>{p.chain.toUpperCase()} / {p.asset}</td>
                  <td>{p.amount}</td>
                  <td style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>{p.to_address}</td>
                  <td>{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "developers" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>API Keys</h3>
              <button style={btnPrimary} onClick={handleCreateKey}>Generate API Key</button>
            </div>
            {newApiKeyRaw && (
              <div style={{ padding: 12, background: "#070b14", border: "1px solid #10b981", borderRadius: 8, marginBottom: 12, fontFamily: "JetBrains Mono, monospace", fontSize: 13 }}>
                Copy now (shown once): {newApiKeyRaw}
              </div>
            )}
            {apiKeys.map((k) => (
              <div key={k.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(148,163,184,0.08)", fontSize: 13 }}>
                <span>{k.name} (<code>{k.prefix}...</code>)</span>
                <span style={{ color: k.is_active ? "#10b981" : "#ef4444" }}>{k.is_active ? "Active" : "Revoked"}</span>
              </div>
            ))}
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Webhooks (HMAC-SHA256)</h3>
            {me && (
              <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12 }}>
                Signing Secret: <code style={{ color: "#f8fafc" }}>{me.webhook_secret}</code>
              </div>
            )}
            <form onSubmit={handleSaveWebhook} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input style={{ ...inputStyle, flex: 1, minWidth: 260 }} placeholder="https://yourstore.com/webhooks/gately" value={whUrl} onChange={(e) => setWhUrl(e.target.value)} />
              <button type="submit" style={btnPrimary}>Save URL</button>
              <button type="button" onClick={handleTestWebhook} style={{ ...btnPrimary, background: "#38bdf8", color: "#082f49" }}>Send Test Webhook</button>
            </form>
          </div>
        </div>
      )}

      {showPayoutModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", display: "grid", placeItems: "center", padding: 20 }}>
          <form onSubmit={handleCreatePayout} style={{ ...cardStyle, width: "100%", maxWidth: 420, display: "grid", gap: 12 }}>
            <h3 style={{ margin: 0 }}>Direct Payout Withdrawal</h3>
            <select
              style={inputStyle}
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
            <select style={inputStyle} value={payAsset} onChange={(e) => setPayAsset(e.target.value)}>
              {selectedPayChain.assets.map((a) => (
                <option key={a.symbol} value={a.symbol}>{a.symbol}</option>
              ))}
            </select>
            <input style={inputStyle} placeholder="Destination Address" value={payTo} onChange={(e) => setPayTo(e.target.value)} required />
            <input style={inputStyle} placeholder="Amount" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setShowPayoutModal(false)} style={{ padding: "10px 14px", borderRadius: 8, background: "transparent", border: "1px solid rgba(148,163,184,0.2)", color: "#f8fafc", cursor: "pointer" }}>
                Cancel
              </button>
              <button type="submit" style={btnPrimary}>Broadcast Payout</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

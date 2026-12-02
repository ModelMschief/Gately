import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CHAIN_REGISTRY, MAINTENANCE_MODE, getChainById, type Invoice } from "@gately/shared";
import { ChainIcon } from "./ChainIcon";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const COOKIE_KEY = "gately_active_invoice";

function setInvoiceCookie(id: string) {
  try {
    sessionStorage.setItem(COOKIE_KEY, id);
  } catch {}
}

function getSavedInvoiceId(): string {
  try {
    return sessionStorage.getItem(COOKIE_KEY) || "";
  } catch {
    return "";
  }
}

function clearInvoiceCookie() {
  try {
    sessionStorage.removeItem(COOKIE_KEY);
  } catch {}
}

function getInvoiceIdFromURL(): string {
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts[0] === "i" && pathParts[1]) return pathParts[1];
  const params = new URLSearchParams(window.location.search);
  return params.get("id") || "";
}

export default function App() {
  if (MAINTENANCE_MODE.enabled) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at top, #eff6ff 0%, #f8fafc 55%, #ffffff 100%)" }}>
        <section style={{ maxWidth: 520, width: "100%", background: "#ffffff", borderRadius: 24, padding: "40px 32px", boxShadow: "0 24px 56px rgba(15, 23, 42, 0.09)", textAlign: "center" }}>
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
          <h1 className="font-display" style={{ fontSize: "clamp(1.6rem, 3.2vw, 2.05rem)", lineHeight: 1.15, letterSpacing: "-0.03em", color: "var(--ink)", marginBottom: 14 }}>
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

  return <CheckoutApp />;
}

function CheckoutApp() {
  const urlId = getInvoiceIdFromURL();
  const [invoiceId, setInvoiceId] = useState<string>(() => urlId || getSavedInvoiceId());
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [selectingLoading, setSelectingLoading] = useState<boolean>(false);
  const [isFlexibleMode, setIsFlexibleMode] = useState<boolean>(false);
  const [selectingChain, setSelectingChain] = useState<boolean>(false);
  const [pickedChain, setPickedChain] = useState<string>("bsc");
  const [pickedAsset, setPickedAsset] = useState<string>("USDT");
  const [resumedFromCookie, setResumedFromCookie] = useState<boolean>(!urlId && !!getSavedInvoiceId());
  const [error, setError] = useState("");
  const [copiedField, setCopiedField] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(900);

  useEffect(() => {
    if (!invoiceId) {
      setError("Missing invoice ID. Please open a valid Gately checkout link.");
      return;
    }
    setInvoiceCookie(invoiceId);

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll() {
      let nextDelay = 3000;
      try {
        const res = await fetch(`${API_BASE}/v1/checkout/${invoiceId}`);
        if (res.status === 429) {
          const retryAfter = Number(res.headers.get("Retry-After") || "15");
          nextDelay = Math.max(5000, retryAfter * 1000);
          if (!cancelled) setError("Too many requests — slowing down status checks.");
        } else {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Invoice not found");
          if (!cancelled) {
            setError("");
            const inv = data.invoice as Invoice;
            setInvoice(inv);
            if (!inv.chain || !inv.deposit_address) {
              setIsFlexibleMode(true);
              setSelectingChain(true);
            }
            const diff = Math.max(0, Math.floor((new Date(inv.expires_at).getTime() - Date.now()) / 1000));
            setSecondsLeft(diff);
            const done = inv.status === "paid" || inv.status === "overpaid" || inv.status === "expired" || inv.status === "cancelled";
            if (done) {
              clearInvoiceCookie();
              return;
            }
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load invoice");
        }
      }
      if (!cancelled) {
        timer = setTimeout(poll, nextDelay);
      }
    }

    poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [invoiceId]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!invoice) return;
    const isActive = invoice.status === "pending" || invoice.status === "confirming";
    if (!isActive) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [invoice]);

  useEffect(() => {
    if (invoice && (invoice.status === "paid" || invoice.status === "overpaid") && invoice.redirect_url) {
      const timer = setTimeout(() => {
        window.location.href = invoice.redirect_url!;
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [invoice]);

  function copy(label: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(""), 1500);
  }

  async function handleConfirmSelection() {
    if (!invoice || selectingLoading) return;
    const chainCfg = getChainById(pickedChain);
    if (!chainCfg) return;

    setSelectingLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/v1/checkout/${invoice.id}/select`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chain: pickedChain, asset: pickedAsset })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Selection failed");
      setInvoice(data.invoice);
      setSelectingChain(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to select network");
    } finally {
      setSelectingLoading(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / 900) * 100));

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div className="fade-in" style={{ background: "#ffffff", boxShadow: "0 20px 50px rgba(15,23,42,0.08)", borderRadius: 20, padding: 28, maxWidth: 420, textAlign: "center" }}>
          <h2 style={{ marginBottom: 8 }}>Checkout Unavailable</h2>
          <p style={{ color: "var(--ink-secondary)", fontSize: 14 }}>{error}</p>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, color: error ? "#b91c1c" : "var(--ink-muted)" }}>
        {error ? (
          <div style={{ background: "#ffffff", padding: 24, borderRadius: 16, boxShadow: "0 12px 32px rgba(15,23,42,0.08)", maxWidth: 420, textAlign: "center" }}>
            <strong style={{ display: "block", fontSize: 16, marginBottom: 8, color: "#0f172a" }}>Checkout Unavailable</strong>
            <span style={{ fontSize: 13 }}>{error}</span>
          </div>
        ) : (
          "Loading secure checkout..."
        )}
      </div>
    );
  }

  const chainCfg = getChainById(invoice.chain);
  const badgeLabel = chainCfg?.badgeLabel || `${invoice.chain.toUpperCase()} / ${invoice.asset}`;
  const isPaid = invoice.status === "paid" || invoice.status === "overpaid";
  const isConfirming = invoice.status === "confirming";
  const isFinal = isPaid || invoice.status === "underpaid" || invoice.status === "expired" || invoice.status === "cancelled";
  const activeChainObj = getChainById(pickedChain) || CHAIN_REGISTRY[0];

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px 16px" }}>
      <div className="fade-in" style={{ width: "100%", maxWidth: 470, background: "#ffffff", boxShadow: "0 24px 64px rgba(15,23,42,0.1)", borderRadius: 24, padding: 26 }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <img src="/gately-logo.png" alt="Gately" width={26} height={26} style={{ display: "block", objectFit: "contain" }} />
            <strong className="font-display" style={{ fontSize: 17 }}>Gately Pay</strong>
          </div>
          <span className="font-mono" style={{ fontSize: 13, fontWeight: 600, padding: "4px 10px", borderRadius: 999, background: secondsLeft < 120 ? "#fef2f2" : "var(--emerald-soft)", color: secondsLeft < 120 ? "#dc2626" : "var(--emerald)" }}>
            {isFinal ? invoice.status.toUpperCase() : `${mm}:${ss}`}
          </span>
        </div>

        {/* Countdown progress bar */}
        {!isFinal && (
          <div style={{ height: 4, borderRadius: 999, background: "var(--bg-muted)", overflow: "hidden", marginBottom: 14 }}>
            <div style={{ width: `${progressPct}%`, height: "100%", background: secondsLeft < 120 ? "#dc2626" : "var(--primary)", transition: "width 1s linear" }} />
          </div>
        )}

        {resumedFromCookie && !isFinal && (
          <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--primary-soft)", color: "var(--primary)", fontSize: 12, fontWeight: 600, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Resumed your active payment session</span>
            <button onClick={() => { clearInvoiceCookie(); setResumedFromCookie(false); setInvoiceId(""); }} style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 700, cursor: "pointer", fontSize: 11 }}>
              Dismiss
            </button>
          </div>
        )}

        {selectingChain && !isFinal ? (
          <div className="fade-in" style={{ display: "grid", gap: 14 }}>
            <div style={{ background: "var(--bg-soft)", padding: 14, borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "var(--ink-secondary)", fontWeight: 600 }}>Order Total</span>
              <strong className="font-display" style={{ fontSize: 20 }}>${invoice.fiat_amount} USD</strong>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 8 }}>1. SELECT BLOCKCHAIN NETWORK</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {CHAIN_REGISTRY.map((c) => {
                  const selected = pickedChain === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setPickedChain(c.id);
                        setPickedAsset(c.assets[0].symbol);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: selected ? "2px solid var(--primary)" : "1px solid rgba(15,23,42,0.08)",
                        background: selected ? "var(--primary-soft)" : "#ffffff",
                        cursor: "pointer",
                        textAlign: "left"
                      }}
                    >
                      <ChainIcon id={c.id} size={22} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", lineHeight: 1.2 }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>{c.standard}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 8 }}>2. SELECT ASSET</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {activeChainObj.assets.map((a) => {
                  const active = pickedAsset === a.symbol;
                  return (
                    <button
                      key={a.symbol}
                      type="button"
                      onClick={() => setPickedAsset(a.symbol)}
                      style={{
                        padding: "8px 16px",
                        borderRadius: 999,
                        border: active ? "2px solid var(--primary)" : "1px solid rgba(15,23,42,0.1)",
                        background: active ? "var(--primary-soft)" : "#ffffff",
                        color: active ? "var(--primary)" : "var(--ink)",
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: "pointer"
                      }}
                    >
                      {a.symbol}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={selectingLoading}
              onClick={handleConfirmSelection}
              style={{
                width: "100%",
                padding: "13px 18px",
                borderRadius: 12,
                border: "none",
                background: "var(--primary)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
                boxShadow: "0 6px 18px rgba(37,99,235,0.28)"
              }}
            >
              Generate {pickedAsset} Deposit Address →
            </button>
          </div>
        ) : (
          <>
            {isFlexibleMode && !isFinal && (
              <div style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  onClick={() => setSelectingChain(true)}
                  style={{ background: "none", border: "none", color: "var(--primary)", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
                >
                  ← Change network or asset
                </button>
              </div>
            )}

            {/* Network Warning Banner */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 12, background: "#fffbeb", color: "#92400e", fontSize: 12.5, fontWeight: 600, marginBottom: 16 }}>
              <ChainIcon id={invoice.chain} size={22} />
              <span>
                Send ONLY <strong>{invoice.asset}</strong> on <strong>{badgeLabel}</strong>. Wrong network transfers cannot be recovered.
              </span>
            </div>

            {/* 3-Step Status Tracker */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 18, textAlign: "center", fontSize: 11, fontWeight: 600 }}>
              <div style={{ padding: "6px 4px", borderRadius: 8, background: !isConfirming && !isPaid ? "var(--primary-soft)" : "var(--emerald-soft)", color: !isConfirming && !isPaid ? "var(--primary)" : "var(--emerald)" }}>
                1. Awaiting Funds
              </div>
              <div style={{ padding: "6px 4px", borderRadius: 8, background: isConfirming ? "var(--primary-soft)" : isPaid ? "var(--emerald-soft)" : "var(--bg-soft)", color: isConfirming ? "var(--primary)" : isPaid ? "var(--emerald)" : "var(--ink-muted)" }}>
                2. Confirming ({invoice.confirmations}/{invoice.required_confirmations})
              </div>
              <div style={{ padding: "6px 4px", borderRadius: 8, background: isPaid ? "var(--emerald-soft)" : "var(--bg-soft)", color: isPaid ? "var(--emerald)" : "var(--ink-muted)" }}>
                3. Confirmed
              </div>
            </div>

            {isPaid ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <div style={{ width: 54, height: 54, borderRadius: "50%", background: "var(--emerald-soft)", color: "var(--emerald)", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 800, margin: "0 auto 12px" }}>✓</div>
                <h2 style={{ marginBottom: 6, color: "var(--emerald)" }}>
                  {invoice.status === "overpaid" ? "Payment Confirmed (Overpaid)" : "Payment Confirmed"}
                </h2>
                <p style={{ color: "var(--ink-secondary)", fontSize: 14 }}>
                  Received <strong className="font-mono">{invoice.paid_amount || invoice.expected_amount} {invoice.asset}</strong>
                  {invoice.status === "overpaid" && ` (Expected ${invoice.expected_amount} ${invoice.asset})`}
                </p>
                {invoice.redirect_url && (
                  <a href={invoice.redirect_url} style={{ display: "inline-block", marginTop: 14, color: "var(--primary)", fontWeight: 600, fontSize: 14, textDecoration: "none" }}>
                    Returning to merchant...
                  </a>
                )}
              </div>
            ) : invoice.status === "expired" || invoice.status === "cancelled" ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <h2 style={{ marginBottom: 6, color: "#b91c1c" }}>
                  {invoice.status === "cancelled" ? "Invoice Cancelled" : "Invoice Expired"}
                </h2>
                <p style={{ color: "var(--ink-secondary)", fontSize: 13.5 }}>
                  This payment window has closed. Please request a new checkout link from the merchant.
                </p>
              </div>
            ) : (
              <>
                {invoice.status === "underpaid" && (
                  <div style={{ padding: "12px 14px", borderRadius: 12, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13, marginBottom: 14 }}>
                    <strong>Underpaid:</strong> Received <code className="font-mono">{invoice.paid_amount} {invoice.asset}</code> of{" "}
                    <code className="font-mono">{invoice.expected_amount} {invoice.asset}</code>.{" "}
                    Remaining balance:{" "}
                    <strong className="font-mono">
                      {Math.max(0, Number(invoice.expected_amount) - Number(invoice.paid_amount || "0")).toFixed(6)} {invoice.asset}
                    </strong>
                  </div>
                )}
                <div style={{ position: "relative", display: "grid", placeItems: "center", background: "#ffffff", padding: 14, borderRadius: 16, width: "fit-content", margin: "0 auto 18px", boxShadow: "0 4px 18px rgba(15,23,42,0.08)" }}>
                  <QRCodeSVG value={invoice.deposit_address} size={176} level="M" fgColor="#0b0f19" />
                  <div style={{ position: "absolute", width: 38, height: 38, borderRadius: 10, background: "#ffffff", padding: 5, display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(15,23,42,0.16)" }}>
                    <img src="/gately-logo.png" alt="Gately" width={26} height={26} style={{ display: "block", objectFit: "contain" }} />
                  </div>
                </div>

                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ background: "var(--bg-soft)", padding: 14, borderRadius: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 4 }}>
                      EXACT AMOUNT TO SEND {invoice.tier === "pooled" ? "(INCLUDES UNIQUE MATCH SUFFIX)" : ""}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <code style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)" }}>
                        {invoice.expected_amount} {invoice.asset}
                      </code>
                      <button onClick={() => copy("amount", invoice.expected_amount)} style={{ background: "#ffffff", border: "none", boxShadow: "0 2px 6px rgba(15,23,42,0.06)", color: "var(--primary)", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                        {copiedField === "amount" ? "Copied ✓" : "Copy"}
                      </button>
                    </div>
                  </div>

                  <div style={{ background: "var(--bg-soft)", padding: 14, borderRadius: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--ink-muted)", marginBottom: 4 }}>DEPOSIT ADDRESS</div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <code style={{ fontSize: 12.5, wordBreak: "break-all", color: "var(--ink-secondary)" }}>{invoice.deposit_address}</code>
                      <button onClick={() => copy("address", invoice.deposit_address)} style={{ background: "#ffffff", border: "none", boxShadow: "0 2px 6px rgba(15,23,42,0.06)", color: "var(--primary)", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
                        {copiedField === "address" ? "Copied ✓" : "Copy"}
                      </button>
                    </div>
                  </div>

                  {invoice.memo_tag && (
                    <div style={{ background: "var(--primary-soft)", padding: 14, borderRadius: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)", marginBottom: 4 }}>REQUIRED TON MEMO / COMMENT TAG</div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <code style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{invoice.memo_tag}</code>
                        <button onClick={() => copy("memo", invoice.memo_tag!)} style={{ background: "#ffffff", border: "none", color: "var(--primary)", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                          {copiedField === "memo" ? "Copied ✓" : "Copy"}
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

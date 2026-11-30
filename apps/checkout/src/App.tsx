import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getChainById, type Invoice } from "@gately/shared";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

function getInvoiceIdFromURL(): string {
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts[0] === "i" && pathParts[1]) return pathParts[1];
  const params = new URLSearchParams(window.location.search);
  return params.get("id") || "";
}

export default function App() {
  const [invoiceId] = useState<string>(getInvoiceIdFromURL);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");
  const [copiedField, setCopiedField] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(900);

  useEffect(() => {
    if (!invoiceId) {
      setError("Missing invoice ID in URL (expected /i/<invoice_id> or ?id=<invoice_id>)");
      return;
    }

    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch(`${API_BASE}/v1/checkout/${invoiceId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Invoice not found");
        if (!cancelled) {
          setInvoice(data.invoice);
          const diff = Math.max(0, Math.floor((new Date(data.invoice.expires_at).getTime() - Date.now()) / 1000));
          setSecondsLeft(diff);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load invoice");
      }
    }

    poll();
    const pollTimer = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(pollTimer);
    };
  }, [invoiceId]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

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

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ background: "#121b2e", border: "1px solid rgba(239,68,68,0.4)", borderRadius: 16, padding: 28, maxWidth: 420, textAlign: "center" }}>
          <h2 style={{ marginTop: 0 }}>Checkout Unavailable</h2>
          <p style={{ color: "#94a3b8", fontSize: 14 }}>{error}</p>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#94a3b8" }}>
        Loading checkout...
      </div>
    );
  }

  const chainCfg = getChainById(invoice.chain);
  const badgeLabel = chainCfg?.badgeLabel || `${invoice.chain.toUpperCase()} / ${invoice.asset}`;
  const isFinal = invoice.status === "paid" || invoice.status === "overpaid" || invoice.status === "underpaid" || invoice.status === "expired";

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 440, background: "#121b2e", border: "1px solid rgba(148,163,184,0.16)", borderRadius: 18, padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <strong style={{ fontSize: 16 }}>Gately Pay</strong>
          <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 13, color: secondsLeft < 120 ? "#f87171" : "#10b981" }}>
            {isFinal ? invoice.status.toUpperCase() : `${mm}:${ss}`}
          </span>
        </div>

        <div style={{ padding: "8px 12px", borderRadius: 10, background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.35)", color: "#fcd34d", fontSize: 13, fontWeight: 600, textAlign: "center", marginBottom: 18 }}>
          Send ONLY {invoice.asset} on {badgeLabel}
        </div>

        {invoice.status === "paid" || invoice.status === "overpaid" ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>✓</div>
            <h2 style={{ margin: "0 0 8px", color: "#10b981" }}>Payment Confirmed</h2>
            <p style={{ color: "#94a3b8", fontSize: 14 }}>
              Received {invoice.paid_amount} {invoice.asset}
            </p>
            {invoice.redirect_url && (
              <a href={invoice.redirect_url} style={{ display: "inline-block", marginTop: 14, color: "#38bdf8", fontSize: 14 }}>
                Returning to merchant...
              </a>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: "grid", placeItems: "center", background: "#ffffff", padding: 14, borderRadius: 14, width: "fit-content", margin: "0 auto 18px" }}>
              <QRCodeSVG value={invoice.deposit_address} size={172} />
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ background: "#070b14", padding: 12, borderRadius: 10, border: "1px solid rgba(148,163,184,0.14)" }}>
                <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>EXACT AMOUNT TO SEND</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <code style={{ fontSize: 17, fontWeight: 600, color: "#10b981" }}>
                    {invoice.expected_amount} {invoice.asset}
                  </code>
                  <button onClick={() => copy("amount", invoice.expected_amount)} style={{ background: "rgba(255,255,255,0.08)", border: "none", color: "#f8fafc", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>
                    {copiedField === "amount" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div style={{ background: "#070b14", padding: 12, borderRadius: 10, border: "1px solid rgba(148,163,184,0.14)" }}>
                <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>DEPOSIT ADDRESS</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <code style={{ fontSize: 12, wordBreak: "break-all" }}>{invoice.deposit_address}</code>
                  <button onClick={() => copy("address", invoice.deposit_address)} style={{ background: "rgba(255,255,255,0.08)", border: "none", color: "#f8fafc", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", flexShrink: 0 }}>
                    {copiedField === "address" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {invoice.memo_tag && (
                <div style={{ background: "#070b14", padding: 12, borderRadius: 10, border: "1px solid rgba(56,189,248,0.35)" }}>
                  <div style={{ fontSize: 11, color: "#38bdf8", marginBottom: 4 }}>REQUIRED TON MEMO / COMMENT TAG</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <code style={{ fontSize: 14, fontWeight: 600 }}>{invoice.memo_tag}</code>
                    <button onClick={() => copy("memo", invoice.memo_tag!)} style={{ background: "rgba(56,189,248,0.16)", border: "none", color: "#38bdf8", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>
                      {copiedField === "memo" ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8", paddingTop: 4 }}>
                <span>Status: <strong style={{ color: "#f8fafc" }}>{invoice.status}</strong></span>
                <span>Confirmations: {invoice.confirmations} / {invoice.required_confirmations}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

"use client";
import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { getPerms } from "@/lib/auth";
import { fmtCurrency, fmtNum, fmtDate } from "@/lib/utils";
import { useDashboard, useTransactions } from "@/lib/use-product-api";
import { ErrorBanner } from "@/components/ui/data-state";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

/* ─── constants ──────────────────────────────────────────────────── */
const PRODUCT_LABEL: Record<string, string> = {
  durapayment: "DuraPayment", durapay: "DuraPay", durabiz: "DuraBiz",
};

const STATUS_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  Completed:  { label: "Completed",  color: "#166534", bg: "#dcfce7", border: "#bbf7d0" },
  Delivered:  { label: "Delivered",  color: "#166534", bg: "#dcfce7", border: "#bbf7d0" },
  Pending:    { label: "Pending",    color: "#854d0e", bg: "#fef9c3", border: "#fde68a" },
  Processing: { label: "Processing", color: "#854d0e", bg: "#fef9c3", border: "#fde68a" },
  Failed:     { label: "Failed",     color: "#991b1b", bg: "#fee2e2", border: "#fecaca" },
  Cancelled:  { label: "Cancelled",  color: "#991b1b", bg: "#fee2e2", border: "#fecaca" },
};

const TOP_PRODUCTS = [
  { name: "DuraPayment Gateway", sales: 12429, stock: 132, status: "Available", initials: "PG", color: "#3d52d5", bg: "#eef0fb" },
  { name: "DuraPay Personal",    sales: 11021, stock: 92,  status: "Available", initials: "PB", color: "#1a7a4a", bg: "#edf7f1" },
  { name: "DuraBiz Suite",       sales: 10321, stock: 72,  status: "Available", initials: "BS", color: "#5b3fa0", bg: "#f0ecfb" },
];

/* Initial balances per platform (in Naira) */
const INITIAL_BALANCES: Record<string, number> = {
  DuraPayment: 312_000_000,
  DuraPay:     284_000_000,
  DuraBiz:     251_000_000,
};
const PLATFORMS = ["DuraPayment", "DuraPay", "DuraBiz"] as const;
type Platform = typeof PLATFORMS[number];

/* ─── chart tooltip ──────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 10, padding: "10px 14px", fontSize: 12, boxShadow: "0 4px 20px rgba(17,19,24,0.1)", minWidth: 140 }}>
      <p style={{ fontWeight: 700, color: "#111318", marginBottom: 6, fontSize: 11 }}>Average · {label} 2024</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 3 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5, color: "#7c8494", fontSize: 11 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: p.color, display: "inline-block" }} />
            {p.name === "revenue" ? "Revenue" : "Orders"}
          </span>
          <span style={{ fontWeight: 700, color: "#111318", fontSize: 11 }}>
            {p.name === "revenue" ? `₦${(p.value / 1000).toFixed(1)}K` : p.value.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── dropdown ───────────────────────────────────────────────────── */
function Dropdown({ open, setOpen, trigger, children }: {
  open: boolean; setOpen: (v: boolean) => void; trigger: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div style={{ position: "relative" }}>
      <div onClick={() => setOpen(!open)}>{trigger}</div>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 50, background: "#fff", border: "1px solid #e5e7ec", borderRadius: 10, boxShadow: "0 8px 32px rgba(17,19,24,0.12)", minWidth: 190, overflow: "hidden" }}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── main page ─────────────────────────────────────────────────── */
export default function OverviewPage() {
  const { user, product } = useApp();
  if (!user) return null;

  const perms  = getPerms(user.role);
  const dash   = useDashboard();
  const txHook = useTransactions();
  const allTx  = useMemo(() => {
    const raw = (txHook.data as any)?.data ?? txHook.data ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [txHook.data]);

  /* ── Balance & Transfer state (CEO only) ── */
  const [balances, setBalances]       = useState<Record<string, number>>({ ...INITIAL_BALANCES });
  const [txFrom,   setTxFrom]         = useState<Platform>("DuraPayment");
  const [txTo,     setTxTo]           = useState<Platform>("DuraPay");
  const [txAmount, setTxAmount]       = useState("");
  const [txNote,   setTxNote]         = useState("");
  const [txStatus, setTxStatus]       = useState<"idle" | "success" | "error">("idle");
  const [txMsg,    setTxMsg]          = useState("");
  const [txLoading, setTxLoading]     = useState(false);
  const [txHistory, setTxHistory]     = useState<{ from: string; to: string; amount: number; note: string; time: string }[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const totalBalance = Object.values(balances).reduce((a, b) => a + b, 0);

  function fmtBal(n: number) {
    if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000)     return `₦${(n / 1_000).toFixed(0)}K`;
    return `₦${n.toLocaleString()}`;
  }

  async function handleTransfer() {
    setTxStatus("idle"); setTxMsg("");
    const raw = txAmount.replace(/[,₦\s]/g, "");
    const amt = parseFloat(raw);

    if (!raw || isNaN(amt) || amt <= 0) {
      setTxStatus("error"); setTxMsg("Enter a valid amount greater than ₦0."); return;
    }
    if (txFrom === txTo) {
      setTxStatus("error"); setTxMsg("Source and destination must be different platforms."); return;
    }
    if (amt > balances[txFrom]) {
      setTxStatus("error"); setTxMsg(`Insufficient funds. ${txFrom} balance is ${fmtBal(balances[txFrom])}.`); return;
    }

    setTxLoading(true);
    await new Promise(r => setTimeout(r, 800));

    setBalances(prev => ({
      ...prev,
      [txFrom]: prev[txFrom] - amt,
      [txTo]:   prev[txTo]   + amt,
    }));

    const entry = {
      from: txFrom, to: txTo, amount: amt,
      note: txNote || "—",
      time: new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" }),
    };
    setTxHistory(prev => [entry, ...prev]);
    setTxStatus("success");
    setTxMsg(`₦${amt.toLocaleString()} transferred from ${txFrom} to ${txTo} successfully.`);
    setTxAmount(""); setTxNote("");
    setTxLoading(false);
    setTimeout(() => setTxStatus("idle"), 5000);
  }

  /* ── Table state ── */
  const [search,     setSearch]     = useState("");
  const [statusFlt,  setStatusFlt]  = useState("All");
  const [productFlt, setProductFlt] = useState("All");
  const [page,       setPage]       = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);

  const ALL_COLS = [
    { id: "id",      label: "Order ID"   },
    { id: "product", label: "Product"    },
    { id: "date",    label: "Order Date" },
    { id: "amount",  label: "Price"      },
    { id: "method",  label: "Payment"    },
    { id: "status",  label: "Status"     },
  ];
  const [visCols, setVisCols] = useState(ALL_COLS.map(c => c.id));
  const PER_PAGE = 5;

  const dashData  = dash.data as any;
  const chartRows = dashData?.chart ?? dashData ?? [];
  const kpi       = dashData?.kpis  ?? {};

  const filtered = useMemo(() => allTx.filter((tx: any) => {
    const q = search.toLowerCase();
    return (
      (!q || tx.id?.toLowerCase().includes(q) || tx.customer?.toLowerCase().includes(q)) &&
      (statusFlt  === "All" || tx.status  === statusFlt) &&
      (productFlt === "All" || tx.product === productFlt)
    );
  }), [allTx, search, statusFlt, productFlt]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function toggleCol(id: string) {
    setVisCols(p => p.includes(id) ? (p.length > 1 ? p.filter(c => c !== id) : p) : [...p, id]);
  }
  function exportCSV() {
    const cols = ALL_COLS.filter(c => visCols.includes(c.id));
    const rows = filtered.map((tx: any) => cols.map(c => {
      if (c.id === "amount") return perms.canViewRevenue ? fmtCurrency(tx.amount) : "—";
      if (c.id === "date")   return fmtDate(tx.date);
      return (tx as any)[c.id] ?? "";
    }).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[cols.map(c => c.label).join(","), ...rows].join("\n")], { type: "text/csv" }));
    a.download = "orders.csv"; a.click(); setExportOpen(false);
  }

  const avgOrder = fmtCurrency(kpi.avgOrderValue    ?? 72980, true);
  const totalOrd = fmtNum(     kpi.totalOrders       ?? 2219);
  const lifetime = perms.canViewRevenue ? fmtCurrency(kpi.platformRevenue ?? 560000, true) : "—";

  /* ── Derived: which platform can send to which ── */
  const toOptions = PLATFORMS.filter(p => p !== txFrom);

  return (
    <>
      <style>{`
        .kpi-row { display:grid; grid-template-columns:1.35fr 1fr 1fr; gap:16px; margin-bottom:20px; }
        @media(max-width:900px)  { .kpi-row { grid-template-columns:1fr 1fr; } }
        @media(max-width:520px)  { .kpi-row { grid-template-columns:1fr; } }

        .mid-row { display:grid; grid-template-columns:1fr 340px; gap:16px; margin-bottom:20px; }
        @media(max-width:1000px) { .mid-row { grid-template-columns:1fr; } }

        .orders-table-wrap { overflow-x:auto; }
        .ord-tbl { width:100%; border-collapse:collapse; min-width:520px; }
        .ord-tbl thead th { padding:10px 16px; text-align:left; font-size:11px; font-weight:600; color:#adb4c0; letter-spacing:.06em; text-transform:uppercase; border-bottom:1px solid #e5e7ec; background:#f7f8fa; white-space:nowrap; }
        .ord-tbl tbody td { padding:13px 16px; border-bottom:1px solid #f0f1f4; font-size:13px; color:#3d424f; white-space:nowrap; }
        .ord-tbl tbody tr:last-child td { border-bottom:none; }
        .ord-tbl tbody tr:hover td { background:#fafbfc; }

        .srch-inp { border:1.5px solid #e5e7ec; border-radius:8px; padding:7px 12px 7px 34px; font-size:12.5px; font-family:inherit; color:#111318; background:#f7f8fa; outline:none; transition:border-color .14s,background .14s; width:clamp(100px,22vw,160px); }
        .srch-inp:focus { border-color:#3d52d5; background:#fff; box-shadow:0 0 0 3px rgba(61,82,213,.09); }
        .srch-inp::placeholder { color:#adb4c0; }

        .act-btn { display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; font-size:12.5px; font-weight:600; cursor:pointer; border:1.5px solid #e5e7ec; background:#fff; color:#3d424f; transition:all .13s; font-family:inherit; white-space:nowrap; }
        .act-btn:hover { background:#f4f5f7; border-color:#c8ccd6; color:#111318; }

        .s-pill { display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:20px; font-size:11.5px; font-weight:600; white-space:nowrap; }

        .pg-btn { min-width:30px; height:28px; padding:0 7px; border-radius:7px; border:1.5px solid #e5e7ec; background:#fff; font-size:12px; font-weight:600; cursor:pointer; color:#3d424f; font-family:inherit; transition:all .13s; }
        .pg-btn:hover:not(:disabled) { background:#f4f5f7; }
        .pg-btn:disabled { opacity:.4; cursor:not-allowed; }
        .pg-btn.active { background:#111318; color:#fff; border-color:#111318; }

        /* CEO balance+transfer card */
        .bal-card { background:#111318; border-radius:18px; padding:26px 28px; margin-bottom:20px; position:relative; overflow:hidden; }
        .bal-inp { background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.14); border-radius:10px; padding:10px 14px 10px 30px; color:#fff; font-size:18px; font-weight:700; font-family:inherit; outline:none; width:100%; box-sizing:border-box; letter-spacing:-0.02em; transition:border-color .14s; }
        .bal-inp:focus { border-color:rgba(255,255,255,0.4); }
        .bal-inp::placeholder { color:rgba(255,255,255,0.22); font-weight:400; }
        .bal-sel { background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.14); border-radius:10px; padding:10px 12px; color:#fff; font-size:13px; font-family:inherit; width:100%; box-sizing:border-box; outline:none; cursor:pointer; transition:border-color .14s; }
        .bal-sel:focus { border-color:rgba(255,255,255,0.4); }
        .bal-sel option { background:#1e2028; color:#fff; }
        .bal-note { background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.14); border-radius:10px; padding:9px 12px; color:#fff; font-size:13px; font-family:inherit; width:100%; box-sizing:border-box; outline:none; transition:border-color .14s; }
        .bal-note:focus { border-color:rgba(255,255,255,0.4); }
        .bal-note::placeholder { color:rgba(255,255,255,0.25); }
        .sub-cell { background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.09); border-radius:10px; padding:11px 14px; flex:1; min-width:0; transition:background .15s; }
        .xfer-btn { background:#fff; border:none; border-radius:10px; color:#111318; font-size:13px; font-weight:700; padding:10px 22px; cursor:pointer; font-family:inherit; display:flex; align-items:center; gap:7px; white-space:nowrap; transition:all .14s; letter-spacing:-0.01em; }
        .xfer-btn:hover:not(:disabled) { background:#e8e8e8; }
        .xfer-btn:disabled { opacity:.45; cursor:not-allowed; }
        .hist-row { display:flex; align-items:center; justify-content:space-between; padding:9px 0; border-bottom:1px solid rgba(255,255,255,0.07); gap:12px; }
        .hist-row:last-child { border-bottom:none; }

        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column" }}>

        {/* ── Page heading ── */}
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ fontSize: "clamp(20px,3vw,26px)", fontWeight: 700, color: "#111318", letterSpacing: "-0.03em", lineHeight: 1.2, marginBottom: 4 }}>
            Welcome back, {user.name.split(" ")[0]}!
          </h1>
          <p style={{ fontSize: 13.5, color: "#7c8494" }}>
            Here's your current {PRODUCT_LABEL[product] ?? "platform"} overview
          </p>
        </div>

        {/* API errors */}
        {dash.error   && <ErrorBanner message={dash.error}   onRetry={dash.refetch}   />}
        {txHook.error && <ErrorBanner message={txHook.error} onRetry={txHook.refetch} />}

        {/* ═══════════════════════════════════════
            CEO ONLY — Total Balance + Transfer
        ═══════════════════════════════════════ */}
        {perms.canViewBalance && perms.canTransfer && (
          <div className="bal-card">

            {/* Decorative rings */}
            <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.04)", pointerEvents: "none" }} />
            <div style={{ position: "absolute", top: -25, right: -25, width: 130, height: 130, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.04)", pointerEvents: "none" }} />

            {/* ── Top row: label + CEO badge ── */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(255,255,255,0.09)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <WalletIcon />
                </div>
                <div>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: 0, textTransform: "uppercase", letterSpacing: "0.09em", fontWeight: 600 }}>Total Balance</p>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.22)", margin: 0 }}>All platforms combined</p>
                </div>
              </div>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, padding: "3px 10px", fontSize: 11, color: "rgba(255,255,255,0.45)", letterSpacing: "0.02em" }}>
                <LockIcon /> CEO only
              </span>
            </div>

            {/* ── Balance number + sub-cells ── */}
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
              <div>
                <p style={{ fontSize: "clamp(28px,5vw,40px)", fontWeight: 700, color: "#fff", letterSpacing: "-0.04em", margin: "0 0 6px", lineHeight: 1 }}>
                  {fmtBal(totalBalance)}
                </p>
                <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.35)", margin: 0 }}>
                  <span style={{ color: "#4ade80", fontWeight: 700 }}>↑ 18.4%</span>&nbsp;vs last quarter
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PLATFORMS.map(pl => (
                  <div key={pl} className="sub-cell">
                    <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.09em", margin: "0 0 5px", fontWeight: 600 }}>{pl}</p>
                    <p style={{ fontSize: 15, fontWeight: 700, color: "rgba(255,255,255,0.88)", margin: 0, letterSpacing: "-0.02em" }}>{fmtBal(balances[pl])}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Divider ── */}
            <div style={{ height: 1, background: "rgba(255,255,255,0.08)", marginBottom: 20 }} />

            {/* ── Transfer form row ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr 1.1fr auto", gap: 10, alignItems: "flex-end", marginBottom: txStatus !== "idle" ? 12 : 0 }}>

              {/* Amount */}
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: 7, fontWeight: 600 }}>Amount</label>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: "rgba(255,255,255,0.4)", fontWeight: 600, pointerEvents: "none" }}>₦</span>
                  <input className="bal-inp" type="text" inputMode="decimal" placeholder="0.00"
                    value={txAmount}
                    onChange={e => { setTxAmount(e.target.value.replace(/[^\d.]/g, "")); setTxStatus("idle"); }} />
                </div>
              </div>

              {/* From */}
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: 7, fontWeight: 600 }}>From</label>
                <select className="bal-sel" value={txFrom}
                  onChange={e => {
                    const v = e.target.value as Platform;
                    setTxFrom(v);
                    if (txTo === v) setTxTo(PLATFORMS.find(p => p !== v)!);
                    setTxStatus("idle");
                  }}>
                  {PLATFORMS.map(p => (
                    <option key={p} value={p}>{p} · {fmtBal(balances[p])}</option>
                  ))}
                </select>
              </div>

              {/* To */}
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: 7, fontWeight: 600 }}>To</label>
                <select className="bal-sel" value={txTo}
                  onChange={e => { setTxTo(e.target.value as Platform); setTxStatus("idle"); }}>
                  {toOptions.map(p => (
                    <option key={p} value={p}>{p} · {fmtBal(balances[p])}</option>
                  ))}
                </select>
              </div>

              {/* Note */}
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: 7, fontWeight: 600 }}>Note</label>
                <input className="bal-note" type="text" placeholder="Optional note…"
                  value={txNote} onChange={e => setTxNote(e.target.value)} />
              </div>

              {/* Send button */}
              <button className="xfer-btn" onClick={handleTransfer} disabled={txLoading}>
                {txLoading
                  ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: "spin 0.75s linear infinite" }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> Sending…</>
                  : <><SendIcon /> Transfer</>
                }
              </button>
            </div>

            {/* Status message */}
            {txStatus !== "idle" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 13px", borderRadius: 9, background: txStatus === "success" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.12)", border: `1px solid ${txStatus === "success" ? "rgba(74,222,128,0.2)" : "rgba(248,113,113,0.25)"}` }}>
                <span style={{ fontSize: 14 }}>{txStatus === "success" ? "✓" : "✕"}</span>
                <p style={{ fontSize: 12.5, color: txStatus === "success" ? "#4ade80" : "#f87171", margin: 0, fontWeight: 600 }}>{txMsg}</p>
              </div>
            )}

            {/* Transfer history toggle */}
            {txHistory.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <button onClick={() => setShowHistory(v => !v)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "rgba(255,255,255,0.4)", fontFamily: "inherit", padding: 0, display: "flex", alignItems: "center", gap: 5 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ transform: showHistory ? "rotate(90deg)" : "none", transition: "transform .15s" }}><polyline points="9 18 15 12 9 6"/></svg>
                  {showHistory ? "Hide" : "Show"} transfer history ({txHistory.length})
                </button>
                {showHistory && (
                  <div style={{ marginTop: 10 }}>
                    {txHistory.map((h, i) => (
                      <div key={i} className="hist-row">
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", fontWeight: 600, fontFamily: "monospace" }}>{h.time}</span>
                          <span style={{ fontSize: 12.5, color: "rgba(255,255,255,0.75)", fontWeight: 600 }}>₦{h.amount.toLocaleString()}</span>
                          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>{h.from} → {h.to}</span>
                        </div>
                        <span style={{ fontSize: 11.5, color: "rgba(255,255,255,0.3)", fontStyle: "italic", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════
            KPI CARDS
        ═══════════════════════════════════════ */}
        <div className="kpi-row">
          {/* Hero — dark */}
          <div style={{ background: "#111318", borderRadius: 16, padding: "clamp(18px,3vw,24px)", position: "relative", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,.5)", letterSpacing: "-0.01em" }}>Avg. Order Value</p>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <DatabaseIcon />
              </div>
            </div>
            <p style={{ fontSize: "clamp(26px,4vw,34px)", fontWeight: 700, color: "#fff", letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 10 }}>{avgOrder}</p>
            <p style={{ fontSize: 12.5, color: "rgba(255,255,255,.35)" }}><span style={{ color: "#4ade80", fontWeight: 700 }}>+3.16%</span> from last month</p>
          </div>

          {/* Total Orders */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 16, padding: "clamp(18px,3vw,24px)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "#7c8494" }}>Total Orders</p>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: "#f7f8fa", border: "1px solid #e5e7ec", display: "flex", alignItems: "center", justifyContent: "center" }}><ListIcon /></div>
            </div>
            <p style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 700, color: "#111318", letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 10 }}>{totalOrd}</p>
            <p style={{ fontSize: 12.5, color: "#adb4c0" }}><span style={{ color: "#1a7a4a", fontWeight: 700 }}>+1.18%</span> from last month</p>
          </div>

          {/* Lifetime Value */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 16, padding: "clamp(18px,3vw,24px)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "#7c8494" }}>Lifetime Value</p>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: "#f7f8fa", border: "1px solid #e5e7ec", display: "flex", alignItems: "center", justifyContent: "center" }}><CircleIcon /></div>
            </div>
            <p style={{ fontSize: "clamp(24px,4vw,32px)", fontWeight: 700, color: "#111318", letterSpacing: "-0.04em", lineHeight: 1, marginBottom: 10 }}>{lifetime}</p>
            <p style={{ fontSize: 12.5, color: "#adb4c0" }}><span style={{ color: "#1a7a4a", fontWeight: 700 }}>+2.42%</span> from last month</p>
          </div>
        </div>

        {/* ═══════════════════════════════════════
            MID ROW — Chart + Top Selling
        ═══════════════════════════════════════ */}
        <div className="mid-row">
          {/* Chart */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 16, padding: "clamp(18px,3vw,24px)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em" }}>Sales Overtime</p>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#5b3fa0", fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#5b3fa0", display: "inline-block" }} />Revenue
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#3d52d5", fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#3d52d5", display: "inline-block" }} />Order
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={Array.isArray(chartRows) ? chartRows : []} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f4" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#adb4c0" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#adb4c0" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                <Tooltip content={<ChartTooltip />} />
                {perms.canViewRevenue && <Line type="monotone" dataKey="revenue" name="revenue" stroke="#5b3fa0" strokeWidth={2.5} dot={{ r: 4, fill: "#5b3fa0", strokeWidth: 0 }} activeDot={{ r: 6 }} />}
                <Line type="monotone" dataKey="transactions" name="transactions" stroke="#3d52d5" strokeWidth={2.5} dot={{ r: 4, fill: "#3d52d5", strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Top Selling Product */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 16, padding: "clamp(18px,3vw,24px)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <p style={{ fontSize: 15, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em" }}>Top Selling Product</p>
              <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12.5, color: "#3d52d5", fontWeight: 600, fontFamily: "inherit" }}>See All Product</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {TOP_PRODUCTS.map((p, i) => (
                <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderBottom: i < TOP_PRODUCTS.length - 1 ? "1px solid #f4f5f7" : "none" }}>
                  <div style={{ width: 46, height: 46, borderRadius: 10, flexShrink: 0, background: p.bg, border: "1px solid #e5e7ec", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: p.color }}>{p.initials}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: "#111318", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>{p.name}</p>
                    <p style={{ fontSize: 11.5, color: "#adb4c0" }}>{p.sales.toLocaleString()} Sales</p>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p style={{ fontSize: 11.5, color: "#1a7a4a", fontWeight: 700, marginBottom: 3 }}>• {p.status}</p>
                    <p style={{ fontSize: 11, color: "#adb4c0" }}>{p.stock} stocks remaining</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════
            LATEST ORDERS TABLE
        ═══════════════════════════════════════ */}
        <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 16, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #f0f1f4", flexWrap: "wrap", gap: 10 }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em" }}>Latest Orders</p>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#adb4c0", pointerEvents: "none", display: "flex" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                </span>
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search…" className="srch-inp" />
              </div>

              <Dropdown open={customOpen} setOpen={setCustomOpen} trigger={
                <button className="act-btn">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                  Customize
                </button>
              }>
                <div style={{ padding: "12px 14px" }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: "#adb4c0", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Columns</p>
                  {ALL_COLS.map(col => (
                    <button key={col.id} onClick={() => toggleCol(col.id)} style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "6px 4px", border: "none", background: "transparent", cursor: "pointer", borderRadius: 6, fontFamily: "inherit" }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#f7f8fa"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      <div style={{ width: 14, height: 14, borderRadius: 4, border: `2px solid ${visCols.includes(col.id) ? "#3d52d5" : "#c8ccd6"}`, background: visCols.includes(col.id) ? "#3d52d5" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .12s" }}>
                        {visCols.includes(col.id) && <svg width="7" height="7" viewBox="0 0 12 12" fill="none"><polyline points="1.5,6 4.5,9 10.5,3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span style={{ fontSize: 12.5, color: "#3d424f" }}>{col.label}</span>
                    </button>
                  ))}
                </div>
              </Dropdown>

              <Dropdown open={filterOpen} setOpen={setFilterOpen} trigger={
                <button className="act-btn" style={{ background: (statusFlt !== "All" || productFlt !== "All") ? "#111318" : undefined, color: (statusFlt !== "All" || productFlt !== "All") ? "#fff" : undefined, borderColor: (statusFlt !== "All" || productFlt !== "All") ? "#111318" : undefined }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                  Filter
                </button>
              }>
                <div style={{ padding: "12px 14px", minWidth: 195 }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: "#adb4c0", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 7 }}>Status</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 12 }}>
                    {["All","Completed","Pending","Failed"].map(s => (
                      <button key={s} onClick={() => { setStatusFlt(s); setPage(1); }} className="act-btn" style={{ padding: "4px 10px", fontSize: 11.5, background: statusFlt === s ? "#111318" : undefined, color: statusFlt === s ? "#fff" : undefined, borderColor: statusFlt === s ? "#111318" : undefined }}>{s}</button>
                    ))}
                  </div>
                  <p style={{ fontSize: 10, fontWeight: 700, color: "#adb4c0", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 7 }}>Product</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {["All","DuraPay","DuraBiz","DuraPayment"].map(p => (
                      <button key={p} onClick={() => { setProductFlt(p); setPage(1); }} className="act-btn" style={{ padding: "4px 10px", fontSize: 11.5, background: productFlt === p ? "#111318" : undefined, color: productFlt === p ? "#fff" : undefined, borderColor: productFlt === p ? "#111318" : undefined }}>{p}</button>
                    ))}
                  </div>
                  {(statusFlt !== "All" || productFlt !== "All") && (
                    <button onClick={() => { setStatusFlt("All"); setProductFlt("All"); setPage(1); }} style={{ marginTop: 10, width: "100%", padding: "6px", background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>Clear filters</button>
                  )}
                </div>
              </Dropdown>

              <Dropdown open={exportOpen} setOpen={setExportOpen} trigger={
                <button className="act-btn">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Export
                </button>
              }>
                {[{ l: "Export CSV", fn: exportCSV }, { l: "Export JSON", fn: () => setExportOpen(false) }].map((e, i) => (
                  <button key={e.l} onClick={e.fn} style={{ display: "flex", width: "100%", padding: "11px 14px", border: "none", borderTop: i ? "1px solid #f0f1f4" : "none", background: "transparent", fontSize: 13, color: "#3d424f", cursor: "pointer", fontFamily: "inherit", gap: 8, alignItems: "center" }}
                    onMouseEnter={el => (el.currentTarget as HTMLElement).style.background = "#f7f8fa"}
                    onMouseLeave={el => (el.currentTarget as HTMLElement).style.background = "transparent"}>
                    {e.l}
                  </button>
                ))}
              </Dropdown>
            </div>
          </div>

          <div className="orders-table-wrap">
            <table className="ord-tbl">
              <thead>
                <tr>{ALL_COLS.filter(c => visCols.includes(c.id)).map(col => <th key={col.id}>{col.label}</th>)}<th>Action</th></tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr><td colSpan={visCols.length + 1} style={{ textAlign: "center", padding: "40px 0", color: "#adb4c0", fontSize: 13 }}>No orders found</td></tr>
                ) : paged.map((tx: any) => {
                  const sm = STATUS_META[tx.status] ?? STATUS_META.Completed;
                  return (
                    <tr key={tx.id}>
                      {visCols.includes("id")      && <td style={{ fontFamily: "monospace", fontWeight: 700, color: "#111318", fontSize: 12.5 }}>{tx.id}</td>}
                      {visCols.includes("product") && <td style={{ fontWeight: 500, color: "#111318" }}>{tx.product}</td>}
                      {visCols.includes("date")    && <td style={{ color: "#7c8494" }}>{fmtDate(tx.date, "short")}</td>}
                      {visCols.includes("amount")  && <td style={{ fontWeight: 700, color: "#111318" }}>{perms.canViewRevenue ? fmtCurrency(tx.amount) : "—"}</td>}
                      {visCols.includes("method")  && <td style={{ color: "#7c8494" }}>{tx.method}</td>}
                      {visCols.includes("status")  && <td><span className="s-pill" style={{ background: sm.bg, color: sm.color, border: `1px solid ${sm.border}` }}>{sm.label}</span></td>}
                      <td><button style={{ background: "none", border: "none", cursor: "pointer", padding: "3px 5px", borderRadius: 5, color: "#adb4c0" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#111318"} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "#adb4c0"}><DotsIcon /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderTop: "1px solid #f0f1f4", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#adb4c0" }}>
              Showing {Math.min((page - 1) * PER_PAGE + 1, filtered.length)}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length} orders
            </span>
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="pg-btn">←</button>
              {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)} className={`pg-btn${page === p ? " active" : ""}`}>{p}</button>
              ))}
              <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="pg-btn">→</button>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}

/* ─── Icons ─────────────────────────────────────────────────────── */
function WalletIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>; }
function LockIcon()   { return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>; }
function SendIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>; }
function DatabaseIcon(){ return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>; }
function ListIcon()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3d424f" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function CircleIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3d424f" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function DotsIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>; }

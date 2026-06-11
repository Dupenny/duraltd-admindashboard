"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { getPerms } from "@/lib/auth";
import { fmtCurrency } from "@/lib/utils";
import { AreaChart, Area, Tooltip, ResponsiveContainer } from "recharts";

const PRODUCTS = [
  {
    id:          "durapayment" as const,
    name:        "DuraPayment",
    tagline:     "Payment Gateway",
    description: "Enterprise-grade payment infrastructure for merchants. Accept cards, bank transfers, USSD, QR and POS payments at scale.",
    color:       "#3d52d5",
    colorLight:  "#eef0fb",
    colorMid:    "#c8d0f4",
    initials:    "PG",
    metrics: {
      revenue:     312_000_000,
      users:       1_204,
      txToday:     284,
      uptime:      99.98,
      growth:      14.2,
      successRate: 98.6,
    },
    features: ["Card Processing", "Bank Transfer", "USSD Payments", "QR Codes", "POS Terminal", "Payment Links", "Recurring Billing", "Fraud Detection"],
    chart: [
      { m: "Jun", v: 52 }, { m: "Jul", v: 71 }, { m: "Aug", v: 63 },
      { m: "Sep", v: 89 }, { m: "Oct", v: 78 }, { m: "Nov", v: 102 }, { m: "Dec", v: 124 },
    ],
  },
  {
    id:          "durapay" as const,
    name:        "DuraPay",
    tagline:     "Personal Banking",
    description: "Consumer-first digital wallet and banking. Instant transfers, bill payments, savings goals and investment access for individuals.",
    color:       "#1a7a4a",
    colorLight:  "#edf7f1",
    colorMid:    "#b8dfc9",
    initials:    "PB",
    metrics: {
      revenue:     284_000_000,
      users:       4_320,
      txToday:     891,
      uptime:      99.95,
      growth:      22.8,
      successRate: 99.1,
    },
    features: ["Instant Transfers", "Bill Payments", "Savings Goals", "Investment Access", "Virtual Cards", "Airtime & Data", "Split Bills", "Spending Insights"],
    chart: [
      { m: "Jun", v: 38 }, { m: "Jul", v: 55 }, { m: "Aug", v: 49 },
      { m: "Sep", v: 74 }, { m: "Oct", v: 82 }, { m: "Nov", v: 95 }, { m: "Dec", v: 118 },
    ],
  },
  {
    id:          "durabiz" as const,
    name:        "DuraBiz",
    tagline:     "Business Banking",
    description: "End-to-end financial operations for businesses. Payroll, invoicing, expense management, corporate cards and treasury tools.",
    color:       "#5b3fa0",
    colorLight:  "#f0ecfb",
    colorMid:    "#d0c4ef",
    initials:    "BB",
    metrics: {
      revenue:     251_000_000,
      users:       892,
      txToday:     645,
      uptime:      99.99,
      growth:      31.4,
      successRate: 97.9,
    },
    features: ["Payroll Processing", "Invoicing", "Expense Management", "Corporate Cards", "Multi-user Access", "API Integration", "Tax Reports", "Treasury Tools"],
    chart: [
      { m: "Jun", v: 28 }, { m: "Jul", v: 41 }, { m: "Aug", v: 36 },
      { m: "Sep", v: 58 }, { m: "Oct", v: 67 }, { m: "Nov", v: 79 }, { m: "Dec", v: 98 },
    ],
  },
];

function SparkTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--text)", color: "#fff", borderRadius: 6, padding: "4px 9px", fontSize: 11, fontWeight: 600 }}>
      {payload[0].value}K
    </div>
  );
}

export default function ProductsPage() {
  const router = useRouter();
  const { setProduct, product: activeProduct } = useApp();
  const { user } = useApp();
  const perms = user ? getPerms(user.role) : null;

  const [mounted, setMounted]         = useState(false);
  const [expanded, setExpanded]       = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compared, setCompared]       = useState<string[]>([]);

  useEffect(() => { setMounted(true); }, []);

  function openProduct(id: typeof PRODUCTS[0]["id"]) {
    setProduct(id);
    router.push("/dashboard");
  }

  function toggleCompare(id: string) {
    setCompared(prev =>
      prev.includes(id) ? prev.filter(x => x !== id)
      : prev.length < 2 ? [...prev, id] : prev
    );
  }

  const totalRevenue = PRODUCTS.reduce((s, p) => s + p.metrics.revenue, 0);
  const totalUsers   = PRODUCTS.reduce((s, p) => s + p.metrics.users, 0);
  const totalTxToday = PRODUCTS.reduce((s, p) => s + p.metrics.txToday, 0);
  const avgUptime    = (PRODUCTS.reduce((s, p) => s + p.metrics.uptime, 0) / 3).toFixed(2);

  return (
    <>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }

        .products-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          align-items: start;
        }
        @media(max-width: 1100px) { .products-grid { grid-template-columns: 1fr 1fr; } }
        @media(max-width: 660px)  { .products-grid { grid-template-columns: 1fr; } }

        .summary-strip {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }
        @media(max-width: 860px)  { .summary-strip { grid-template-columns: 1fr 1fr; } }
        @media(max-width: 440px)  { .summary-strip { grid-template-columns: 1fr 1fr; gap: 8px; } }

        .compare-grid { display:grid; grid-template-columns: 150px 1fr 1fr; }
        @media(max-width:560px) { .compare-grid { grid-template-columns: 90px 1fr 1fr; } }

        .feat-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(130px,1fr)); gap:6px; }
        @media(max-width:420px) { .feat-grid { grid-template-columns: 1fr 1fr; } }

        .prod-card { transition: box-shadow 0.2s ease, border-color 0.2s ease; }
        .prod-card:hover { box-shadow: 0 4px 24px rgba(17,19,24,0.08); }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

        {/* ── Header ── */}
        <div className="animate-fade-up" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <p style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Platform Suite</p>
            <h1 style={{ fontSize: "clamp(20px,4vw,26px)", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", lineHeight: 1.2 }}>Dura LTD Products</h1>
            <p style={{ color: "var(--text-3)", fontSize: 13, marginTop: 5 }}>Three platforms. One unified console.</p>
          </div>
          <button onClick={() => { setCompareMode(v => !v); setCompared([]); }} className="btn btn-secondary btn-sm"
            style={{ fontSize: 12.5, borderColor: compareMode ? "var(--accent)" : undefined, color: compareMode ? "var(--accent)" : undefined, background: compareMode ? "var(--accent-light)" : undefined }}>
            <CompareIcon /> {compareMode ? "Exit compare" : "Compare"}
          </button>
        </div>

        {/* ── Summary strip ── */}
        <div className="summary-strip animate-fade-up stagger-1">
          {[
            { label: "Platform Revenue",   value: perms?.canViewRevenue ? fmtCurrency(totalRevenue, true) : "—", positive: true },
            { label: "Active Users",        value: totalUsers.toLocaleString(),  positive: false },
            { label: "Transactions Today",  value: totalTxToday.toLocaleString(), positive: false },
            { label: "Avg. Uptime",         value: `${avgUptime}%`,              positive: true  },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: "clamp(13px,2vw,18px)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{s.label}</p>
              <p style={{ fontSize: "clamp(15px,2.5vw,20px)", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", lineHeight: 1, marginBottom: 5 }}>{s.value}</p>
              {s.positive && <p style={{ fontSize: 10.5, color: "var(--green)", fontWeight: 600 }}>↑ All products live</p>}
            </div>
          ))}
        </div>

        {/* ── Compare hint ── */}
        {compareMode && (
          <div className="animate-fade-in" style={{
            background: "var(--accent-light)", border: "1px solid var(--accent-glow)",
            borderRadius: "var(--radius-md)", padding: "11px 15px",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap",
          }}>
            <p style={{ fontSize: 13, fontWeight: 500, color: "var(--accent)", letterSpacing: "-0.01em" }}>
              {compared.length === 0 && "Select two products to compare →"}
              {compared.length === 1 && `${PRODUCTS.find(p => p.id === compared[0])?.name} selected — pick one more`}
              {compared.length === 2 && "Ready to compare"}
            </p>
            {compared.length === 2 && (
              <button className="btn btn-sm" onClick={() => setExpanded("compare")}
                style={{ background: "var(--accent)", color: "#fff", border: "none", fontSize: 12 }}>
                Compare →
              </button>
            )}
          </div>
        )}

        {/* ── Product cards ── */}
        <div className="products-grid">
          {PRODUCTS.map((p, idx) => {
            const isActive   = activeProduct === p.id;
            const isCompared = compared.includes(p.id);
            const isExpanded = expanded === p.id;
            const revShare   = ((p.metrics.revenue / totalRevenue) * 100).toFixed(1);

            return (
              <div key={p.id} className={`prod-card card animate-fade-up stagger-${idx + 2}`}
                style={{
                  padding: 0, overflow: "hidden",
                  outline: isActive ? `2px solid ${p.color}` : isCompared ? `2px solid ${p.color}88` : "none",
                  outlineOffset: 2,
                }}>

                {/* ── Header ── */}
                <div style={{ padding: "clamp(16px,3vw,20px)", borderBottom: "1px solid var(--border)", position: "relative" }}>

                  {/* Top-right badge */}
                  <div style={{ position: "absolute", top: 14, right: 14, display: "flex", alignItems: "center", gap: 6 }}>
                    {isActive && (
                      <span style={{ background: p.colorLight, color: p.color, border: `1px solid ${p.colorMid}`, borderRadius: 20, padding: "2px 8px", fontSize: 9.5, fontWeight: 700, letterSpacing: "0.05em" }}>
                        ACTIVE
                      </span>
                    )}
                    {compareMode && (
                      <button onClick={() => toggleCompare(p.id)} style={{
                        width: 22, height: 22, borderRadius: 6, cursor: "pointer",
                        border: `1.5px solid ${isCompared ? p.color : "var(--border-strong)"}`,
                        background: isCompared ? p.color : "var(--surface)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        transition: "all 0.13s",
                      }}>
                        {isCompared && <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><polyline points="1.5,6 4.5,9 10.5,3" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </button>
                    )}
                  </div>

                  {/* Identity */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18, paddingRight: 50 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: p.colorLight, border: `1.5px solid ${p.colorMid}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: p.color, letterSpacing: "0.02em" }}>{p.initials}</span>
                    </div>
                    <div>
                      <p style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", marginBottom: 3 }}>{p.name}</p>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 11.5, color: "var(--text-4)" }}>{p.tagline}</span>
                        <span style={{ width: 3, height: 3, borderRadius: "50%", background: "var(--border-strong)", display: "inline-block" }} />
                        <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 600, display: "flex", alignItems: "center", gap: 3 }}>
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />Live
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Three key metrics */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 7 }}>
                    {[
                      { label: "Revenue",  value: perms?.canViewRevenue ? fmtCurrency(p.metrics.revenue, true) : "—" },
                      { label: "TX Today", value: p.metrics.txToday.toLocaleString() },
                      { label: "Users",    value: p.metrics.users >= 1000 ? `${(p.metrics.users / 1000).toFixed(1)}K` : String(p.metrics.users) },
                    ].map(m => (
                      <div key={m.label} style={{ padding: "10px 10px", borderRadius: 9, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                        <p style={{ fontSize: 9, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 5 }}>{m.label}</p>
                        <p style={{ fontSize: "clamp(13px,2vw,15px)", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", lineHeight: 1 }}>{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Body ── */}
                <div style={{ padding: "clamp(14px,3vw,18px)", background: "var(--surface)" }}>
                  <p style={{ fontSize: 12.5, color: "var(--text-3)", lineHeight: 1.7, marginBottom: 16, letterSpacing: "-0.005em" }}>{p.description}</p>

                  {/* Trend row */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, padding: "11px 13px", borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 500 }}>Revenue trend</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: p.color }}>+{p.metrics.growth}%</span>
                      </div>
                      <div style={{ height: 3, borderRadius: 99, background: "var(--border)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(p.metrics.growth * 2.5, 100)}%`, borderRadius: 99, background: p.color }} />
                      </div>
                    </div>
                    {mounted && (
                      <div style={{ width: 68, height: 32, flexShrink: 0 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={p.chart.slice(-5)} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                            <defs>
                              <linearGradient id={`sg-${p.id}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={p.color} stopOpacity={0.2} />
                                <stop offset="100%" stopColor={p.color} stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="v" stroke={p.color} strokeWidth={1.5} fill={`url(#sg-${p.id})`} dot={false} />
                            <Tooltip content={<SparkTip />} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {/* Secondary metrics row */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 7, marginBottom: 16 }}>
                    {[
                      { label: "Success", value: `${p.metrics.successRate}%`, c: p.color    },
                      { label: "Uptime",  value: `${p.metrics.uptime}%`,     c: "var(--green)" },
                      { label: "Share",   value: `${revShare}%`,             c: "var(--text-3)" },
                    ].map(m => (
                      <div key={m.label} style={{ padding: "8px 9px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                        <p style={{ fontSize: 9, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>{m.label}</p>
                        <p style={{ fontSize: 13.5, fontWeight: 700, color: m.c, letterSpacing: "-0.02em", lineHeight: 1 }}>{m.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Feature pills */}
                  <div style={{ marginBottom: 18 }}>
                    <p style={{ fontSize: 9.5, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Features</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {p.features.slice(0, 5).map(f => (
                        <span key={f} style={{ padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 500, background: p.colorLight, color: p.color, border: `1px solid ${p.colorMid}` }}>{f}</span>
                      ))}
                      {p.features.length > 5 && (
                        <span style={{ padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 500, background: "var(--surface-2)", color: "var(--text-4)", border: "1px solid var(--border)" }}>
                          +{p.features.length - 5}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: 7 }}>
                    <button onClick={() => openProduct(p.id)} className="btn btn-sm" style={{
                      flex: 1, justifyContent: "center",
                      background: "var(--text)", color: "#fff", border: "none",
                      fontWeight: 600, fontSize: 12.5, height: 38, borderRadius: 9,
                    }}>
                      {isActive ? "Active dashboard →" : "Open dashboard →"}
                    </button>
                    <button onClick={() => setExpanded(isExpanded ? null : p.id)} className="btn btn-secondary btn-sm" style={{
                      height: 38, borderRadius: 9, fontSize: 12,
                      background:  isExpanded ? "var(--surface-3)" : undefined,
                      borderColor: isExpanded ? "var(--border-strong)" : undefined,
                    }}>
                      {isExpanded ? "Close" : "Details"}
                    </button>
                  </div>
                </div>

                {/* ── Expanded detail panel ── */}
                {isExpanded && (
                  <div style={{ borderTop: "1px solid var(--border)", background: "var(--surface-2)", padding: "clamp(14px,3vw,18px)", animation: "fadeUp 0.18s ease" }}>
                    <p style={{ fontSize: 9.5, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>All features</p>
                    <div className="feat-grid" style={{ marginBottom: 16 }}>
                      {p.features.map(f => (
                        <div key={f} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, background: "var(--surface)", border: "1px solid var(--border)", fontSize: 12, color: "var(--text-2)", fontWeight: 500 }}>
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: p.color, flexShrink: 0 }} />
                          {f}
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        { label: "Total Revenue", value: perms?.canViewRevenue ? fmtCurrency(p.metrics.revenue) : "—" },
                        { label: "Success Rate",  value: `${p.metrics.successRate}%` },
                        { label: "Active Users",  value: p.metrics.users.toLocaleString() },
                        { label: "Uptime SLA",    value: `${p.metrics.uptime}%` },
                      ].map(s => (
                        <div key={s.label} style={{ padding: "10px 12px", borderRadius: 9, background: "var(--surface)", border: "1px solid var(--border)" }}>
                          <p style={{ fontSize: 9.5, color: "var(--text-4)", marginBottom: 4, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</p>
                          <p style={{ fontSize: 15, fontWeight: 700, color: p.color, letterSpacing: "-0.02em" }}>{s.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Compare table ── */}
        {expanded === "compare" && compared.length === 2 && (() => {
          const [a, b] = compared.map(id => PRODUCTS.find(p => p.id === id)!);
          const rows: Array<{ label: string; key: keyof typeof a.metrics; fmt: (v: number) => string; highlight: boolean }> = [
            { label: "Revenue",      key: "revenue",     fmt: v => perms?.canViewRevenue ? fmtCurrency(v, true) : "—", highlight: true  },
            { label: "Growth",       key: "growth",      fmt: v => `+${v}%`,                                           highlight: true  },
            { label: "Success rate", key: "successRate", fmt: v => `${v}%`,                                            highlight: true  },
            { label: "Uptime",       key: "uptime",      fmt: v => `${v}%`,                                            highlight: false },
            { label: "Users",        key: "users",       fmt: v => v.toLocaleString(),                                 highlight: true  },
            { label: "TX today",     key: "txToday",     fmt: v => v.toLocaleString(),                                 highlight: false },
          ];
          return (
            <div className="card animate-fade-up" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "15px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>
                  {a.name} <span style={{ color: "var(--text-4)", fontWeight: 400 }}>vs</span> {b.name}
                </h3>
                <button onClick={() => { setExpanded(null); setCompared([]); setCompareMode(false); }} className="btn btn-secondary btn-sm" style={{ fontSize: 11.5 }}>
                  Close ✕
                </button>
              </div>
              {/* Product headers */}
              <div className="compare-grid" style={{ borderBottom: "1px solid var(--border)" }}>
                <div style={{ padding: "12px 16px", background: "var(--surface-2)" }} />
                {[a, b].map(prod => (
                  <div key={prod.id} style={{ padding: "12px 16px", background: prod.colorLight, borderLeft: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: prod.colorLight, border: `1.5px solid ${prod.colorMid}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: 9, fontWeight: 800, color: prod.color }}>{prod.initials}</span>
                    </div>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: prod.color, letterSpacing: "-0.02em" }}>{prod.name}</p>
                      <p style={{ fontSize: 10.5, color: "var(--text-4)" }}>{prod.tagline}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Rows */}
              {rows.map((r, i) => {
                const va = a.metrics[r.key] as number;
                const vb = b.metrics[r.key] as number;
                const winner = va > vb ? "a" : vb > va ? "b" : null;
                return (
                  <div key={r.label} className="compare-grid" style={{ borderBottom: i < rows.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div style={{ padding: "12px 16px", background: "var(--surface-2)", display: "flex", alignItems: "center" }}>
                      <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--text-2)", letterSpacing: "-0.01em" }}>{r.label}</span>
                    </div>
                    {[{ prod: a, val: va, win: winner === "a" }, { prod: b, val: vb, win: winner === "b" }].map(({ prod, val, win }) => (
                      <div key={prod.id} style={{ padding: "12px 16px", borderLeft: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8, background: win && r.highlight ? prod.colorLight : "var(--surface)" }}>
                        <span style={{ fontSize: 14.5, fontWeight: 700, color: win && r.highlight ? prod.color : "var(--text)", letterSpacing: "-0.02em" }}>
                          {r.fmt(val)}
                        </span>
                        {win && r.highlight && (
                          <span style={{ fontSize: 9, fontWeight: 700, color: prod.color, background: prod.colorLight, padding: "2px 7px", borderRadius: 20, border: `1px solid ${prod.colorMid}`, letterSpacing: "0.05em" }}>BEST</span>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
              <div style={{ padding: "13px 20px", borderTop: "1px solid var(--border)", display: "flex", gap: 10, flexWrap: "wrap" }}>
                {[a, b].map(prod => (
                  <button key={prod.id} onClick={() => openProduct(prod.id)} className="btn btn-sm"
                    style={{ background: prod.color, color: "#fff", border: "none", fontWeight: 600, fontSize: 12.5, borderRadius: 9 }}>
                    Open {prod.name} →
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ── Revenue distribution ── */}
        <div className="card animate-fade-up stagger-6" style={{ padding: "clamp(16px,3vw,20px)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>Revenue Distribution</h3>
            <span style={{ fontSize: 11, color: "var(--text-4)" }}>{perms?.canViewRevenue ? fmtCurrency(totalRevenue) : "—"} total</span>
          </div>
          <div style={{ display: "flex", height: 8, borderRadius: 99, overflow: "hidden", marginBottom: 14, gap: 2 }}>
            {PRODUCTS.map(p => (
              <div key={p.id} style={{ flex: p.metrics.revenue / totalRevenue, background: p.color, borderRadius: 99 }} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {PRODUCTS.map(p => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, flexShrink: 0, display: "inline-block" }} />
                <span style={{ fontSize: 12, color: "var(--text-2)", fontWeight: 500 }}>{p.name}</span>
                <span style={{ fontSize: 12, color: "var(--text-4)", fontWeight: 600 }}>{((p.metrics.revenue / totalRevenue) * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </>
  );
}

function CompareIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/>
      <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
    </svg>
  );
}

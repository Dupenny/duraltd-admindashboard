"use client";
import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { getPerms } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

/* ─── types ──────────────────────────────────────────────────────── */
type Tab = "Feedback" | "Satisfaction";
type Freq = "Daily" | "Weekly" | "Monthly" | "Quarterly";
type Seg = "Customers" | "Leads" | "All companies" | "Activated";
type Sat = "Very high" | "High" | "Medium" | "Low";

/* ─── mock chart data — 30 days ─────────────────────────────────── */
function genChart(seed: number) {
  const dates = [
    "Mar 29",
    "Mar 31",
    "Apr 2",
    "Apr 4",
    "Apr 6",
    "Apr 8",
    "Apr 10",
    "Apr 12",
    "Apr 14",
    "Apr 16",
    "Apr 18",
    "Apr 20",
    "Apr 22",
    "Apr 24",
    "Today",
  ];
  return dates.map((d, i) => ({
    date: d,
    ignored: Math.floor(3 + Math.sin(i * 0.7 + seed) * 3 + Math.random() * 4),
    dismissed: Math.floor(2 + Math.cos(i * 0.9 + seed) * 2 + Math.random() * 3),
    responded: Math.floor(
      1 + Math.sin(i * 1.1 + seed) * 1.5 + Math.random() * 2.5,
    ),
  }));
}

/* ─── mock satisfaction rows ────────────────────────────────────── */
const BASE_ROWS: Array<{
  feature: string;
  sat: Sat;
  satPct: number;
  feedback: number;
  freq: Freq;
  freqDots: number;
  seg: Seg;
  segFill: number;
  product: string;
}> = [
  {
    feature: "Instant Payment Transfers",
    sat: "Very high",
    satPct: 88,
    feedback: 22,
    freq: "Weekly",
    freqDots: 4,
    seg: "Customers",
    segFill: 70,
    product: "DuraPayment",
  },
  {
    feature: "Card Tokenisation Engine",
    sat: "Very high",
    satPct: 72,
    feedback: 6,
    freq: "Monthly",
    freqDots: 3,
    seg: "Leads",
    segFill: 40,
    product: "DuraPayment",
  },
  {
    feature: "Fraud Detection Alerts",
    sat: "High",
    satPct: 55,
    feedback: 14,
    freq: "Daily",
    freqDots: 5,
    seg: "All companies",
    segFill: 85,
    product: "DuraPayment",
  },
  {
    feature: "Settlement Reports",
    sat: "Very high",
    satPct: 91,
    feedback: 0,
    freq: "Quarterly",
    freqDots: 2,
    seg: "Activated",
    segFill: 55,
    product: "DuraPayment",
  },
  {
    feature: "Personal Wallet Top-Up",
    sat: "Very high",
    satPct: 85,
    feedback: 18,
    freq: "Daily",
    freqDots: 5,
    seg: "Customers",
    segFill: 78,
    product: "DuraPay",
  },
  {
    feature: "Savings Goal Tracker",
    sat: "High",
    satPct: 64,
    feedback: 9,
    freq: "Weekly",
    freqDots: 4,
    seg: "Leads",
    segFill: 42,
    product: "DuraPay",
  },
  {
    feature: "Bill Payment Automation",
    sat: "Very high",
    satPct: 79,
    feedback: 31,
    freq: "Monthly",
    freqDots: 3,
    seg: "All companies",
    segFill: 90,
    product: "DuraPay",
  },
  {
    feature: "Investment Access Panel",
    sat: "Medium",
    satPct: 48,
    feedback: 4,
    freq: "Quarterly",
    freqDots: 2,
    seg: "Activated",
    segFill: 35,
    product: "DuraPay",
  },
  {
    feature: "Payroll Processing Engine",
    sat: "Very high",
    satPct: 93,
    feedback: 27,
    freq: "Weekly",
    freqDots: 4,
    seg: "Customers",
    segFill: 80,
    product: "DuraBiz",
  },
  {
    feature: "Invoice Generation & Send",
    sat: "High",
    satPct: 67,
    feedback: 11,
    freq: "Monthly",
    freqDots: 3,
    seg: "Leads",
    segFill: 48,
    product: "DuraBiz",
  },
  {
    feature: "Corporate Card Controls",
    sat: "Very high",
    satPct: 82,
    feedback: 7,
    freq: "Daily",
    freqDots: 5,
    seg: "All companies",
    segFill: 88,
    product: "DuraBiz",
  },
  {
    feature: "Expense Category Reports",
    sat: "High",
    satPct: 59,
    feedback: 0,
    freq: "Quarterly",
    freqDots: 2,
    seg: "Activated",
    segFill: 30,
    product: "DuraBiz",
  },
];

const PRODUCT_LABEL: Record<string, string> = {
  durapayment: "DuraPayment",
  durapay: "DuraPay",
  durabiz: "DuraBiz",
};

const SAT_COLOR: Record<Sat, string> = {
  "Very high": "#4ade80",
  High: "#a3e635",
  Medium: "#facc15",
  Low: "#f87171",
};

const FREQ_COLOR = "#7c6af5";
const SEG_COLORS: Record<Seg, string> = {
  Customers: "#3d52d5",
  Leads: "#5b3fa0",
  "All companies": "#1a7a4a",
  Activated: "#956d00",
};

/* ─── small bar tooltip ─────────────────────────────────────────── */
function StackTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e7ec",
        borderRadius: 9,
        padding: "10px 14px",
        fontSize: 12,
      }}
    >
      <p
        style={{
          color: "rgba(255,255,255,0.6)",
          marginBottom: 6,
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        {label}
      </p>
      {payload.map((p: any) => (
        <div
          key={p.dataKey}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 14,
            marginBottom: 3,
            alignItems: "center",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              color: "#7c8494",
              fontSize: 11,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: p.fill,
                display: "inline-block",
              }}
            />
            {p.name}
          </span>
          <span style={{ fontWeight: 700, color: "#111318", fontSize: 12 }}>
            {p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── sat bar ────────────────────────────────────────────────────── */
function SatBar({ pct, sat }: { pct: number; sat: Sat }) {
  const col = SAT_COLOR[sat];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: 72,
          height: 5,
          borderRadius: 99,
          background: "#f4f5f7",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            borderRadius: 99,
            background: col,
          }}
        />
      </div>
      <span
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: col,
          whiteSpace: "nowrap",
        }}
      >
        {sat}
      </span>
    </div>
  );
}

/* ─── freq dots ─────────────────────────────────────────────────── */
function FreqDots({ count, label }: { count: number; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ display: "flex", gap: 3 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: i <= count ? FREQ_COLOR : "#e5e7ec",
              display: "inline-block",
            }}
          />
        ))}
      </div>
      <span style={{ fontSize: 13, color: "#3d424f" }}>{label}</span>
    </div>
  );
}

/* ─── seg chip ──────────────────────────────────────────────────── */
function SegChip({ seg, fill }: { seg: Seg; fill: number }) {
  const col = SEG_COLORS[seg];
  const r = fill / 100;
  const size = 18;
  const cx = size / 2,
    cy = size / 2,
    radius = 7;
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + 2 * Math.PI * r;
  const x1 = cx + radius * Math.cos(startAngle);
  const y1 = cy + radius * Math.sin(startAngle);
  const x2 = cx + radius * Math.cos(endAngle);
  const y2 = cy + radius * Math.sin(endAngle);
  const largeArc = r > 0.5 ? 1 : 0;
  const path =
    r >= 0.999
      ? `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.001} ${cy - radius} Z`
      : `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ flexShrink: 0 }}
      >
        <circle cx={cx} cy={cy} r={radius} fill="#f0f1f4" />
        <path d={path} fill={col} opacity={0.85} />
      </svg>
      <span style={{ fontSize: 13, color: "#3d424f" }}>{seg}</span>
    </div>
  );
}

/* ─── main page ─────────────────────────────────────────────────── */
export default function FeedbackPage() {
  const { user, product } = useApp();
  const router = useRouter();
  const perms = user ? getPerms(user.role) : null;

  useEffect(() => {
    if (user && !perms?.canViewAnalytics) router.replace("/dashboard");
  }, [user, perms, router]);

  const [tab, setTab] = useState<Tab>("Satisfaction");
  const [range, setRange] = useState<"7D" | "30D" | "3M">("30D");
  const [sortCol, setSortCol] = useState<string>("feature");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [search, setSearch] = useState("");

  const prodLabel = PRODUCT_LABEL[product] ?? "Platform";
  const chartData = useMemo(() => genChart(product.length), [product]);

  const totalAsked = chartData.reduce(
    (s, d) => s + d.ignored + d.dismissed + d.responded,
    0,
  );
  const totalIgn = chartData.reduce((s, d) => s + d.ignored, 0);
  const totalDis = chartData.reduce((s, d) => s + d.dismissed, 0);
  const totalRes = chartData.reduce((s, d) => s + d.responded, 0);

  const rows = useMemo(() => {
    let r = BASE_ROWS.filter((row) => row.product === prodLabel);
    if (search)
      r = r.filter((row) =>
        row.feature.toLowerCase().includes(search.toLowerCase()),
      );
    return [...r].sort((a, b) => {
      const av = (a as any)[sortCol] ?? "";
      const bv = (b as any)[sortCol] ?? "";
      return typeof av === "number"
        ? (av - bv) * sortDir
        : String(av).localeCompare(String(bv)) * sortDir;
    });
  }, [product, search, sortCol, sortDir, prodLabel]);

  function toggleSort(col: string) {
    if (sortCol === col) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortCol(col);
      setSortDir(1);
    }
  }

  if (!user || !perms?.canViewAnalytics)
    return (
      <div style={{ textAlign: "center", padding: "80px 20px" }}>
        <h2
          style={{
            fontSize: 21,
            fontWeight: 700,
            color: "#111318",
            marginBottom: 8,
          }}
        >
          Access Restricted
        </h2>
        <p style={{ color: "#7c8494", fontSize: 14 }}>
          Feedback analytics are not available for your role.
        </p>
      </div>
    );

  return (
    <>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }

        .fb-wrap {
          background: #fff;
          border: 1px solid #e5e7ec;
          border-radius: 18px;
          padding: clamp(20px,3vw,28px);
          color: #111318;
        }

        .fb-tab {
          background: none; border: none; cursor: pointer;
          font-family: inherit; font-size: 14px; font-weight: 600;
          color: #adb4c0; padding: 8px 2px 10px;
          border-bottom: 2px solid transparent;
          transition: all .14s; letter-spacing: -0.01em;
        }
        .fb-tab:hover { color: #3d424f; }
        .fb-tab.active { color: #111318; border-bottom-color: #111318; }

        .range-btn {
          background: #f7f8fa; border: 1px solid #e5e7ec;
          border-radius: 7px; padding: 4px 11px; font-size: 11.5px; font-weight: 600;
          cursor: pointer; font-family: inherit; color: #adb4c0;
          transition: all .13s;
        }
        .range-btn:hover { background: #f0f1f4; color: #3d424f; }
        .range-btn.active { background: #111318; color: #fff; border-color: #111318; }

        .tbl-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .sat-tbl  { width: 100%; border-collapse: collapse; min-width: 640px; }
        .sat-tbl thead th {
          padding: 10px 14px; text-align: left;
          font-size: 11px; font-weight: 600; color: #adb4c0;
          letter-spacing: .07em; text-transform: uppercase;
          border-bottom: 1px solid #e5e7ec;
          cursor: pointer; user-select: none; white-space: nowrap;
          background: #f7f8fa;
        }
        .sat-tbl thead th:hover { color: #3d424f; }
        .sat-tbl tbody td {
          padding: 15px 14px;
          border-bottom: 1px solid #f0f1f4;
          font-size: 13px; color: #3d424f;
          white-space: nowrap;
        }
        .sat-tbl tbody tr:last-child td { border-bottom: none; }
        .sat-tbl tbody tr:hover td { background: #fafbfc; }

        .legend-row { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }
        .legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

        .srch-dark {
          background: #f7f8fa; border: 1.5px solid #e5e7ec;
          border-radius: 8px; padding: 7px 12px 7px 32px;
          font-size: 12.5px; font-family: inherit; color: #111318; outline: none;
          transition: border-color .14s; width: clamp(120px,20vw,180px);
        }
        .srch-dark:focus { border-color: #3d52d5; background: #fff; box-shadow: 0 0 0 3px rgba(61,82,213,.09); }
        .srch-dark::placeholder { color: #adb4c0; }
      `}</style>

      <div className="fb-wrap" style={{ animation: "fadeUp 0.3s ease" }}>
        {/* ── Top: tabs + product badge ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div
            style={
              {
                display: "flex",
                alignItems: "center",
                borderBottom: "1px solid #e5e7ec",
                gap: 24,
              } as React.CSSProperties
            }
          >
            {(["Feedback", "Satisfaction"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`fb-tab${tab === t ? " active" : ""}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                background: "#f4f5f7",
                border: "1px solid #e5e7ec",
                borderRadius: 20,
                padding: "3px 10px",
                color: "#7c8494",
                letterSpacing: "0.04em",
              }}
            >
              {prodLabel}
            </span>
            <div style={{ display: "flex", gap: 4 }}>
              {(["7D", "30D", "3M"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`range-btn${range === r ? " active" : ""}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: "#f7f8fa",
                border: "1px solid #e5e7ec",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#adb4c0",
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06-.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </div>

        {/* ════════════════════════════════════════
            SATISFACTION TAB
        ════════════════════════════════════════ */}
        {tab === "Satisfaction" && (
          <>
            {/* ── Section title ── */}
            <h2
              style={{
                fontSize: "clamp(16px,3vw,20px)",
                fontWeight: 700,
                color: "#111318",
                letterSpacing: "-0.03em",
                marginBottom: 20,
              }}
            >
              Global Live satisfaction
            </h2>

            {/* ── Chart + legend ── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 220px",
                gap: 24,
                marginBottom: 32,
                alignItems: "start",
              }}
            >
              <div>
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart
                    data={chartData}
                    margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                    barSize={18}
                    barGap={1}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#f0f1f4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
                      axisLine={false}
                      tickLine={false}
                      interval={1}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<StackTip />}
                      cursor={{ fill: "#f7f8fa" }}
                    />
                    <Bar
                      dataKey="ignored"
                      name="Ignored"
                      stackId="a"
                      fill="#555766"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="dismissed"
                      name="Dismissed"
                      stackId="a"
                      fill="#e05a6a"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="responded"
                      name="Responded"
                      stackId="a"
                      fill="#6a7af5"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Right legend / stats */}
              <div style={{ paddingTop: 8 }}>
                <div style={{ marginBottom: 18 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: "#111318",
                      }}
                    >
                      Total asked (30d)
                    </span>
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#111318",
                      }}
                    >
                      {totalAsked}
                    </span>
                  </div>
                  {[
                    { label: "Ignored", val: totalIgn, col: "#555766" },
                    { label: "Dismissed", val: totalDis, col: "#e05a6a" },
                    { label: "Responded", val: totalRes, col: "#6a7af5" },
                  ].map((l) => (
                    <div
                      key={l.label}
                      className="legend-row"
                      style={{ justifyContent: "space-between" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <span
                          className="legend-dot"
                          style={{ background: l.col }}
                        />
                        <span style={{ fontSize: 13, color: "#7c8494" }}>
                          {l.label}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#111318",
                        }}
                      >
                        {l.val}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{ height: 1, background: "#f4f5f7", marginBottom: 14 }}
                />

                <div>
                  <p
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#3d424f",
                      marginBottom: 6,
                    }}
                  >
                    Feedback request interval
                  </p>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 7 }}
                  >
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#111318",
                      }}
                    >
                      1 week
                    </span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#adb4c0"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Active satisfaction table ── */}
            <div style={{ borderTop: "1px solid #e5e7ec", paddingTop: 24 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 16,
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <h2
                  style={{
                    fontSize: "clamp(15px,2.5vw,18px)",
                    fontWeight: 700,
                    color: "#111318",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Active Live satisfaction
                </h2>
                <div style={{ position: "relative" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: 9,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#adb4c0",
                      pointerEvents: "none",
                      display: "flex",
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                  </span>
                  <input
                    className="srch-dark"
                    type="text"
                    placeholder="Search features…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="tbl-wrap">
                <table className="sat-tbl">
                  <thead>
                    <tr>
                      {[
                        { key: "feature", label: "Feature" },
                        { key: "satPct", label: "Satisfaction" },
                        { key: "feedback", label: "Feedback" },
                        { key: "freq", label: "Frequency" },
                        { key: "seg", label: "Segment" },
                      ].map((col) => (
                        <th key={col.key} onClick={() => toggleSort(col.key)}>
                          {col.label}
                          {sortCol === col.key && (
                            <span style={{ marginLeft: 4, opacity: 0.6 }}>
                              {sortDir === 1 ? "↑" : "↓"}
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          style={{
                            textAlign: "center",
                            padding: "36px 0",
                            color: "#c8ccd6",
                            fontSize: 13,
                          }}
                        >
                          No features found
                        </td>
                      </tr>
                    ) : (
                      rows.map((row, i) => (
                        <tr key={i}>
                          <td
                            style={{
                              fontWeight: 600,
                              color: "#111318",
                              letterSpacing: "-0.01em",
                            }}
                          >
                            {row.feature}
                          </td>
                          <td>
                            <SatBar pct={row.satPct} sat={row.sat} />
                          </td>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 7,
                              }}
                            >
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="rgba(255,255,255,0.35)"
                                strokeWidth="2"
                                strokeLinecap="round"
                              >
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                              </svg>
                              <span style={{ color: "#7c8494", fontSize: 13 }}>
                                {row.feedback}
                              </span>
                            </div>
                          </td>
                          <td>
                            <FreqDots count={row.freqDots} label={row.freq} />
                          </td>
                          <td>
                            <SegChip seg={row.seg} fill={row.segFill} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════
            FEEDBACK TAB
        ════════════════════════════════════════ */}
        {tab === "Feedback" && (
          <div>
            <h2
              style={{
                fontSize: "clamp(16px,3vw,20px)",
                fontWeight: 700,
                color: "#111318",
                letterSpacing: "-0.03em",
                marginBottom: 20,
              }}
            >
              Feedback Overview
            </h2>

            {/* Summary pills */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
                gap: 10,
                marginBottom: 28,
              }}
            >
              {[
                { label: "Total Responses", value: totalRes, color: "#6a7af5" },
                { label: "Dismissed", value: totalDis, color: "#e05a6a" },
                { label: "Ignored", value: totalIgn, color: "#555766" },
                {
                  label: "Response Rate",
                  value: `${Math.round((totalRes / totalAsked) * 100)}%`,
                  color: "#4ade80",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    background: "#f7f8fa",
                    border: "1px solid #e5e7ec",
                    borderRadius: 12,
                    padding: "14px 16px",
                  }}
                >
                  <p
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: "#adb4c0",
                      textTransform: "uppercase",
                      letterSpacing: "0.09em",
                      marginBottom: 8,
                    }}
                  >
                    {s.label}
                  </p>
                  <p
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: s.color,
                      letterSpacing: "-0.03em",
                      lineHeight: 1,
                    }}
                  >
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Daily chart */}
            <div style={{ marginBottom: 28 }}>
              <p style={{ fontSize: 13, color: "#adb4c0", marginBottom: 14 }}>
                Daily feedback activity — last 30 days
              </p>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart
                  data={chartData}
                  margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                  barSize={16}
                  barGap={1}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f0f1f4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<StackTip />}
                    cursor={{ fill: "#f7f8fa" }}
                  />
                  <Bar
                    dataKey="ignored"
                    name="Ignored"
                    stackId="a"
                    fill="#555766"
                  />
                  <Bar
                    dataKey="dismissed"
                    name="Dismissed"
                    stackId="a"
                    fill="#e05a6a"
                  />
                  <Bar
                    dataKey="responded"
                    name="Responded"
                    stackId="a"
                    fill="#6a7af5"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Recent feedback items */}
            <div style={{ borderTop: "1px solid #e5e7ec", paddingTop: 20 }}>
              <p
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#3d424f",
                  marginBottom: 14,
                }}
              >
                Recent feedback from {prodLabel} users
              </p>
              {[
                {
                  user: "AO",
                  name: "Amara Okonkwo",
                  msg: `The ${prodLabel} dashboard is very intuitive. Settlement reports are clear.`,
                  time: "2h ago",
                  rating: 5,
                },
                {
                  user: "EK",
                  name: "Emeka Kalu",
                  msg: `Took a while to find the API keys section. Navigation could be clearer.`,
                  time: "5h ago",
                  rating: 3,
                },
                {
                  user: "TI",
                  name: "Tolu Ige",
                  msg: `Payroll runs without any issues. The automated PAYE deductions save us hours.`,
                  time: "1d ago",
                  rating: 5,
                },
                {
                  user: "CF",
                  name: "Chisom Fidelis",
                  msg: `Transaction search is slow when filtering across 3+ months of data.`,
                  time: "2d ago",
                  rating: 2,
                },
              ].map((f, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: "14px 0",
                    borderBottom: i < 3 ? "1px solid #f0f1f4" : "none",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: ["#3d52d5", "#1a7a4a", "#5b3fa0", "#956d00"][
                        i % 4
                      ],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#111318",
                      fontSize: 11,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {f.user}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 5,
                        flexWrap: "wrap",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#111318",
                          letterSpacing: "-0.01em",
                        }}
                      >
                        {f.name}
                      </span>
                      <span style={{ fontSize: 11, color: "#c8ccd6" }}>
                        {f.time}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: 12.5,
                        color: "#7c8494",
                        lineHeight: 1.6,
                        marginBottom: 6,
                      }}
                    >
                      {f.msg}
                    </p>
                    <div style={{ display: "flex", gap: 3 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <svg
                          key={s}
                          width="11"
                          height="11"
                          viewBox="0 0 24 24"
                          fill={
                            s <= f.rating ? "#facc15" : "rgba(255,255,255,0.1)"
                          }
                          stroke="none"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

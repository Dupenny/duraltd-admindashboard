"use client";
import { useState } from "react";

/* ─── FAQ data per business ───────────────────────────────────────── */
const FAQS = {
  DuraPayment: [
    {
      q: "How do I integrate DuraPayment into my website?",
      a: "DuraPayment provides a REST API and pre-built SDKs for Node.js, PHP, Python, and Java. Head to the Developer Portal, generate your API keys, and follow the Quick-Start guide to accept your first payment in under 30 minutes.",
    },
    {
      q: "What payment methods does DuraPayment support?",
      a: "DuraPayment supports Visa, Mastercard, Verve, bank transfers, USSD, QR codes, and POS terminals — covering every major payment channel in Nigeria and across West Africa.",
    },
    {
      q: "How are transaction disputes and chargebacks handled?",
      a: "Disputes are managed through the Merchant Dashboard. You'll receive an email alert when a chargeback is raised; you have 7 days to submit evidence. Our team mediates and notifies both parties of the outcome.",
    },
    {
      q: "What are DuraPayment's transaction fees?",
      a: "Fees vary by channel: card payments are 1.5% + ₦100 (capped at ₦2,000), bank transfers are flat ₦50, and USSD is ₦20 per transaction. Volume discounts apply for merchants processing over ₦10M/month.",
    },
    {
      q: "How long does settlement take?",
      a: "Standard settlement is T+1 (next business day). Merchants on our Growth and Enterprise plans are eligible for same-day settlement by 6 PM for transactions completed before 2 PM.",
    },
    {
      q: "Is DuraPayment PCI-DSS compliant?",
      a: "Yes. DuraPayment is fully PCI-DSS Level 1 certified — the highest level of compliance. All card data is tokenized and never stored on merchant servers.",
    },
  ],
  DuraPay: [
    {
      q: "How do I create a DuraPay personal account?",
      a: "Download the DuraPay app (iOS or Android), enter your phone number, verify with OTP, complete a quick BVN check, and your wallet is ready in under 3 minutes. No paperwork required.",
    },
    {
      q: "What are the transfer limits on DuraPay?",
      a: "Tier 1 (unverified) accounts have a daily limit of ₦50,000. Completing BVN verification upgrades you to Tier 2 (₦500,000/day), and uploading a government ID unlocks Tier 3 (₦5,000,000/day).",
    },
    {
      q: "How do savings goals work?",
      a: "Create a goal, set a target amount and deadline, then choose automatic daily, weekly, or monthly deductions from your wallet balance. Funds are held in a high-yield vault earning 12% p.a. until the goal date.",
    },
    {
      q: "Can I use DuraPay to invest?",
      a: "Yes — DuraPay integrates with licensed investment platforms. You can buy Treasury Bills, Money Market Funds, and listed equities directly from the app with a minimum of ₦1,000.",
    },
    {
      q: "What happens if I send money to the wrong number?",
      a: "Immediately contact support via in-app chat or call 0800-DURAPAY. If the recipient hasn't withdrawn, we can reverse the transaction within 24 hours. After withdrawal, a dispute form must be filed.",
    },
    {
      q: "How secure is my DuraPay account?",
      a: "DuraPay uses device fingerprinting, biometric login, transaction PINs, and real-time fraud monitoring. You can also enable 2FA via an authenticator app for an additional layer of protection.",
    },
  ],
  DuraBiz: [
    {
      q: "How do I add team members to DuraBiz?",
      a: "Go to Settings → Team Management, click Invite User, enter their work email, and assign a role (Admin, Finance, or Viewer). They'll receive a setup link valid for 48 hours.",
    },
    {
      q: "How does DuraBiz payroll work?",
      a: "Import your staff list via CSV or connect to your HR system. Set salary schedules, statutory deductions (PAYE, Pension, NHF) are computed automatically, and payslips are emailed to each employee on run day.",
    },
    {
      q: "Can DuraBiz generate invoices automatically?",
      a: "Yes. Create invoice templates with your branding, set recurring schedules for repeat clients, and DuraBiz sends, tracks, and chases overdue invoices on your behalf — including payment links.",
    },
    {
      q: "What reporting and analytics does DuraBiz offer?",
      a: "DuraBiz provides P&L statements, cash-flow forecasts, expense breakdowns by category, VAT summaries, and audit-ready reports — all exportable to PDF, Excel, or directly to your accountant's email.",
    },
    {
      q: "Does DuraBiz integrate with accounting software?",
      a: "DuraBiz integrates natively with Sage, QuickBooks, and Xero. Transactions sync in real time, eliminating double entry. A Zapier connector is also available for custom workflow automation.",
    },
    {
      q: "How do corporate cards work on DuraBiz?",
      a: "Admins can issue virtual or physical Mastercard corporate cards to employees. Spend limits, merchant category restrictions, and auto-decline rules are set per card from the dashboard.",
    },
  ],
};

const CATEGORIES = [
  {
    title:    "Getting Started",
    icon:     <RocketIcon />,
    desc:     "Set up your account, explore key features, and get the most out of the Dura platform.",
    business: "DuraPayment",
    link:     "#durapayment",
  },
  {
    title:    "Security & Protection",
    icon:     <ShieldIcon />,
    desc:     "Keep your account safe with advanced encryption, 2FA, fraud detection, and PCI-DSS compliance.",
    business: "DuraPay",
    link:     "#durapay",
  },
  {
    title:    "Account & Subscription",
    icon:     <UserIcon />,
    desc:     "Manage settings, upgrade plans, team roles, billing, and subscription preferences.",
    business: "DuraBiz",
    link:     "#durabiz",
  },
];

const BIZ_TABS = ["DuraPayment", "DuraPay", "DuraBiz"] as const;
type BizTab = typeof BIZ_TABS[number];

const BIZ_META: Record<BizTab, { color: string; light: string; mid: string; initials: string; tagline: string }> = {
  DuraPayment: { color: "#3d52d5", light: "#eef0fb", mid: "#c8d0f4", initials: "PG", tagline: "Payment Gateway" },
  DuraPay:     { color: "#1a7a4a", light: "#edf7f1", mid: "#b8dfc9", initials: "PB", tagline: "Personal Banking" },
  DuraBiz:     { color: "#5b3fa0", light: "#f0ecfb", mid: "#d0c4ef", initials: "BB", tagline: "Business Banking" },
};

export default function HelpPage() {
  const [query,    setQuery]    = useState("");
  const [bizTab,   setBizTab]   = useState<BizTab>("DuraPayment");
  const [openFaq,  setOpenFaq]  = useState<number | null>(0);
  const [searched, setSearched] = useState(false);

  const faqs = FAQS[bizTab];
  const meta = BIZ_META[bizTab];

  const filteredFaqs = query.trim()
    ? Object.entries(FAQS).flatMap(([biz, items]) =>
        items
          .filter(f => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()))
          .map(f => ({ ...f, biz }))
      )
    : faqs.map(f => ({ ...f, biz: bizTab }));

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearched(true);
  }

  return (
    <>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }

        .help-search {
          flex: 1;
          padding: 12px 18px;
          border: 1.5px solid #e5e7ec;
          border-radius: 10px 0 0 10px;
          font-size: 14px;
          font-family: inherit;
          color: #111318;
          background: #fff;
          outline: none;
          transition: border-color .14s;
        }
        .help-search:focus { border-color: #3d52d5; box-shadow: 0 0 0 3px rgba(61,82,213,.09); }
        .help-search::placeholder { color: #adb4c0; }

        .search-btn {
          padding: 12px 22px;
          background: #3d52d5;
          color: #fff;
          border: none;
          border-radius: 0 10px 10px 0;
          font-size: 14px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          transition: background .13s;
          white-space: nowrap;
        }
        .search-btn:hover { background: #3347c2; }

        .cat-card {
          background: #fff;
          border: 1px solid #e5e7ec;
          border-radius: 14px;
          padding: 22px 22px 20px;
          cursor: pointer;
          transition: box-shadow .2s, border-color .2s, transform .15s;
          text-decoration: none;
        }
        .cat-card:hover {
          box-shadow: 0 4px 20px rgba(17,19,24,0.09);
          border-color: #c8ccd6;
          transform: translateY(-2px);
        }

        .biz-tab-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 9px;
          border: 1.5px solid transparent;
          background: transparent;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: all .14s;
          white-space: nowrap;
          color: #7c8494;
        }
        .biz-tab-btn:hover { background: #f7f8fa; color: #111318; }
        .biz-tab-btn.active { border-color: var(--tab-color); background: var(--tab-light); color: var(--tab-color); }

        .faq-item {
          border-bottom: 1px solid #f0f1f4;
        }
        .faq-item:last-child { border-bottom: none; }
        .faq-q {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 0;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          color: #111318;
          letter-spacing: -0.01em;
          user-select: none;
          list-style: none;
        }
        .faq-q:hover { color: #3d52d5; }
        .faq-a {
          font-size: 13.5px;
          color: #7c8494;
          line-height: 1.7;
          padding-bottom: 16px;
          letter-spacing: -0.005em;
          animation: fadeIn 0.2s ease;
        }

        .cats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin-bottom: 32px;
        }
        @media(max-width: 860px) { .cats-grid { grid-template-columns: 1fr 1fr; } }
        @media(max-width: 560px) { .cats-grid { grid-template-columns: 1fr; } }

        .faq-layout {
          display: grid;
          grid-template-columns: 260px 1fr;
          gap: 20px;
          align-items: start;
        }
        @media(max-width: 760px) { .faq-layout { grid-template-columns: 1fr; } }

        .contact-strip {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .contact-chip {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 14px;
          border-radius: 9px;
          border: 1px solid #e5e7ec;
          background: #fff;
          font-size: 12.5px;
          font-weight: 600;
          color: #3d424f;
          cursor: pointer;
          transition: all .13s;
          text-decoration: none;
        }
        .contact-chip:hover { background: #f7f8fa; border-color: #c8ccd6; color: #111318; }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 900, margin: "0 auto", width: "100%" }}>

        {/* ═══════════════════════════════════════
            HERO — Need Assistance?
        ═══════════════════════════════════════ */}
        <div style={{ textAlign: "center", marginBottom: 36, animation: "fadeUp 0.3s ease" }}>
          <h1 style={{ fontSize: "clamp(22px,4vw,32px)", fontWeight: 700, color: "#111318", letterSpacing: "-0.03em", marginBottom: 10, lineHeight: 1.2 }}>
            Need Assistance?
          </h1>
          <p style={{ fontSize: 14, color: "#7c8494", lineHeight: 1.7, marginBottom: 26, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
            If you're feeling overwhelmed, remember you don't have to face it alone.<br />
            Reach out and get the help you need.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} style={{ display: "flex", maxWidth: 540, margin: "0 auto" }}>
            <input className="help-search" type="text" value={query}
              onChange={e => { setQuery(e.target.value); setSearched(false); }}
              placeholder="Ask a question about DuraPayment, DuraPay, or DuraBiz…" />
            <button type="submit" className="search-btn">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              Search
            </button>
          </form>
        </div>

        {/* ═══════════════════════════════════════
            3 CATEGORY CARDS
        ═══════════════════════════════════════ */}
        {!query && (
          <div className="cats-grid">
            {CATEGORIES.map((cat, i) => {
              const biz = cat.business as BizTab;
              const m   = BIZ_META[biz];
              return (
                <div key={cat.title} className="cat-card"
                  onClick={() => { setBizTab(biz); setOpenFaq(0); document.getElementById("faq-section")?.scrollIntoView({ behavior: "smooth" }); }}
                  style={{ animationDelay: `${i * 0.05}s` }}>
                  {/* Icon box */}
                  <div style={{ width: 52, height: 52, borderRadius: 12, background: m.light, border: `1.5px solid ${m.mid}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
                    <span style={{ color: m.color }}>{cat.icon}</span>
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em", marginBottom: 8 }}>
                    {cat.title}
                  </h3>
                  <p style={{ fontSize: 13, color: "#7c8494", lineHeight: 1.65, marginBottom: 18 }}>
                    {cat.desc}
                  </p>
                  <span style={{ fontSize: 13, fontWeight: 700, color: m.color, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    Learn More
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* ═══════════════════════════════════════
            FAQ SECTION
        ═══════════════════════════════════════ */}
        <div id="faq-section" className="faq-layout">

          {/* Left sidebar — FAQ intro + contact */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 14, padding: "22px 20px", position: "sticky", top: 80 }}>
            <p style={{ fontSize: 17, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em", marginBottom: 8 }}>FAQ's</p>
            <p style={{ fontSize: 13, color: "#7c8494", lineHeight: 1.65, marginBottom: 20 }}>
              Everything you need to know about our products and services. Can't find the answer you're looking for?
            </p>

            {/* Biz quick-links */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20 }}>
              {BIZ_TABS.map(biz => {
                const m      = BIZ_META[biz];
                const active = bizTab === biz && !query;
                return (
                  <button key={biz} onClick={() => { setBizTab(biz); setQuery(""); setSearched(false); setOpenFaq(0); }}
                    className={`biz-tab-btn${active ? " active" : ""}`}
                    style={{ "--tab-color": m.color, "--tab-light": m.light } as React.CSSProperties}>
                    <div style={{ width: 24, height: 24, borderRadius: 6, background: active ? m.light : "#f7f8fa", border: `1px solid ${active ? m.mid : "#e5e7ec"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: 8, fontWeight: 800, color: active ? m.color : "#adb4c0" }}>{m.initials}</span>
                    </div>
                    {biz}
                  </button>
                );
              })}
            </div>

            <div style={{ height: 1, background: "#f0f1f4", marginBottom: 16 }} />

            <p style={{ fontSize: 11.5, color: "#adb4c0", marginBottom: 12 }}>Still need help? Reach us at:</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <a href="mailto:support@duraltd.com" className="contact-chip">
                <MailIcon /> support@duraltd.com
              </a>
              <a href="tel:0800386725" className="contact-chip">
                <PhoneIcon /> 0800-DURALTD
              </a>
              <a href="#" className="contact-chip">
                <ChatIcon /> Live Chat
              </a>
            </div>
          </div>

          {/* Right — FAQ accordion */}
          <div style={{ background: "#fff", border: "1px solid #e5e7ec", borderRadius: 14, overflow: "hidden" }}>

            {/* Header — biz tabs (desktop) */}
            {!query && (
              <div style={{ padding: "18px 22px 0", borderBottom: "1px solid #f0f1f4" }}>
                <div style={{ display: "flex", gap: 4, overflowX: "auto", paddingBottom: 0 }}>
                  {BIZ_TABS.map(biz => {
                    const m      = BIZ_META[biz];
                    const active = bizTab === biz;
                    return (
                      <button key={biz} onClick={() => { setBizTab(biz); setOpenFaq(0); }}
                        style={{
                          padding: "8px 16px 12px", border: "none", background: "none",
                          fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                          color:         active ? m.color    : "#adb4c0",
                          borderBottom:  active ? `2.5px solid ${m.color}` : "2.5px solid transparent",
                          marginBottom:  -1,
                          transition:    "all .14s",
                          whiteSpace:    "nowrap",
                        }}>
                        {biz}
                        <span style={{ marginLeft: 6, fontSize: 10.5, background: active ? m.light : "#f7f8fa", color: active ? m.color : "#adb4c0", padding: "1px 6px", borderRadius: 20, fontWeight: 700 }}>
                          {FAQS[biz].length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search results label */}
            {query && (
              <div style={{ padding: "16px 22px 12px", borderBottom: "1px solid #f0f1f4", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <p style={{ fontSize: 13.5, fontWeight: 600, color: "#111318" }}>
                  {filteredFaqs.length} result{filteredFaqs.length !== 1 ? "s" : ""} for "{query}"
                </p>
                <button onClick={() => { setQuery(""); setSearched(false); setOpenFaq(0); }}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12.5, color: "#7c8494", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  Clear
                </button>
              </div>
            )}

            {/* FAQ items */}
            <div style={{ padding: "4px 22px" }}>
              {filteredFaqs.length === 0 ? (
                <div style={{ padding: "40px 0", textAlign: "center" }}>
                  <p style={{ fontSize: 28, marginBottom: 10 }}>🔍</p>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#111318", marginBottom: 6 }}>No results found</p>
                  <p style={{ fontSize: 13, color: "#adb4c0" }}>Try a different keyword or browse by product above.</p>
                </div>
              ) : (
                filteredFaqs.map((faq, i) => (
                  <div key={i} className="faq-item">
                    {/* Business tag when in search mode */}
                    {query && (
                      <div style={{ paddingTop: 14 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em",
                          color: BIZ_META[(faq as any).biz as BizTab].color,
                          background: BIZ_META[(faq as any).biz as BizTab].light,
                          padding: "2px 8px", borderRadius: 20,
                          border: `1px solid ${BIZ_META[(faq as any).biz as BizTab].mid}`,
                        }}>
                          {(faq as any).biz}
                        </span>
                      </div>
                    )}
                    <div className="faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                      <span>{faq.q}</span>
                      <span style={{
                        width: 24, height: 24, borderRadius: 6,
                        background: openFaq === i ? "#f4f5f7" : "#f7f8fa",
                        border: "1px solid #e5e7ec",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0, transition: "transform .2s",
                        transform: openFaq === i ? "rotate(45deg)" : "none",
                      }}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#7c8494" strokeWidth="2.5" strokeLinecap="round">
                          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                        </svg>
                      </span>
                    </div>
                    {openFaq === i && (
                      <div className="faq-a">{faq.a}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════
            BOTTOM CTA STRIP
        ═══════════════════════════════════════ */}
        <div style={{ marginTop: 28, background: "#111318", borderRadius: 16, padding: "clamp(20px,3vw,28px)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          <div>
            <p style={{ fontSize: 16, fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", marginBottom: 5 }}>Still can't find what you're looking for?</p>
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>Our support team is online Monday–Friday, 8 AM–8 PM WAT.</p>
          </div>
          <div className="contact-strip">
            <a href="mailto:support@duraltd.com" style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 18px", background: "#fff", border: "none", borderRadius: 9, fontSize: 13, fontWeight: 700, color: "#111318", cursor: "pointer", textDecoration: "none", transition: "background .13s" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#e8e8e8"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#fff"}>
              <MailIcon /> Email Support
            </a>
            <a href="#" style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 18px", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 9, fontSize: 13, fontWeight: 700, color: "#fff", cursor: "pointer", textDecoration: "none", transition: "background .13s" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.17)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.1)"}>
              <ChatIcon /> Start Live Chat
            </a>
          </div>
        </div>

      </div>
    </>
  );
}

/* ─── Icons ─────────────────────────────────────────────────────── */
function RocketIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>;
}
function ShieldIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>;
}
function UserIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
}
function MailIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
}
function PhoneIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.43 2 2 0 0 1 3.59 1.25h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.81a16 16 0 0 0 6.29 6.29l.94-.94a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
}
function ChatIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
}

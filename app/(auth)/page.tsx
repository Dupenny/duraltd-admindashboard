"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { DEMO_USERS, MOCK_OTP } from "@/lib/auth";
import { useApp } from "@/lib/store";
import { validateLogin, validateOtp } from "@/lib/validations/auth";

const SESSION_KEY = "dura_admin_session";
type Step = "credentials" | "otp" | "product";

const PRODUCTS = [
  { id: "durapayment", name: "DuraPayment", desc: "Payment gateway & merchant tools", color: "#3d52d5", light: "#eef0fb", mid: "#c8d0f4", initials: "PG" },
  { id: "durapay",     name: "DuraPay",     desc: "Personal banking & transfers",    color: "#1a7a4a", light: "#edf7f1", mid: "#b8dfc9", initials: "PB" },
  { id: "durabiz",     name: "DuraBiz",     desc: "Business banking & payroll",      color: "#5b3fa0", light: "#f0ecfb", mid: "#d0c4ef", initials: "BB" },
];

export default function LoginPage() {
  const router = useRouter();
  const { setUser, setProduct } = useApp();

  const [step, setStep]           = useState<Step>("credentials");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [digits, setDigits]       = useState(["", "", "", "", "", ""]);
  const [showPw, setShowPw]       = useState(false);
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [loading, setLoading]     = useState(false);
  const [timer, setTimer]         = useState(0);
  const [pendingUser, setPending] = useState<(typeof DEMO_USERS)[string] | null>(null);
  const [verified, setVerified]   = useState(false);

  const digitRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  useEffect(() => {
    if (step === "otp") setTimeout(() => digitRefs.current[0]?.focus(), 120);
  }, [step]);

  const otpValue = digits.join("");

  function handleDigit(i: number, val: string) {
    const char = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = char;
    setDigits(next);
    setErrors({});
    if (char && i < 5) digitRefs.current[i + 1]?.focus();
  }

  function handleDigitKey(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace") {
      if (digits[i]) {
        const next = [...digits]; next[i] = ""; setDigits(next);
      } else if (i > 0) {
        digitRefs.current[i - 1]?.focus();
        const next = [...digits]; next[i - 1] = ""; setDigits(next);
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      digitRefs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < 5) {
      digitRefs.current[i + 1]?.focus();
    }
  }

  function handleDigitPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((c, i) => { next[i] = c; });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    digitRefs.current[focusIdx]?.focus();
  }

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateLogin({ email, password });
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 900));
    const found = DEMO_USERS[email.toLowerCase()];
    if (!found || found.password !== password) {
      setErrors({ password: "Invalid email or password." });
      setLoading(false); return;
    }
    setPending(found);
    setTimer(60);
    setStep("otp");
    setLoading(false);
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateOtp({ code: otpValue });
    if (Object.keys(errs).length) { setErrors(errs); return; }
    if (otpValue !== MOCK_OTP) { setErrors({ code: "Incorrect code. Demo OTP: 123456" }); return; }
    setLoading(true);
    setVerified(true);
    await new Promise(r => setTimeout(r, 800));
    if (pendingUser) {
      const { password: _, ...userData } = pendingUser;
      setUser(userData);
    }
    setStep("product");
    setLoading(false);
    setVerified(false);
  }

  async function resendOtp() {
    if (timer > 0) return;
    setDigits(["", "", "", "", "", ""]);
    setErrors({});
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    setTimer(60);
    setLoading(false);
    setTimeout(() => digitRefs.current[0]?.focus(), 50);
  }

  function pickProduct(id: string) {
    const prod = id as "durapayment" | "durapay" | "durabiz";
    setProduct(prod);
    if (pendingUser) {
      const { password: _, ...userData } = pendingUser;
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user: { ...userData }, product: prod }));
    }
    router.push("/dashboard");
  }

  const filledCount = digits.filter(Boolean).length;

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "clamp(20px, 5vw, 48px) 20px",
      position: "relative",
    }}>

      {/* Subtle background mark */}
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 0 }}>
        <div style={{ width: 600, height: 600, borderRadius: "50%", border: "1px solid var(--border)", opacity: 0.5 }} />
        <div style={{ position: "absolute", width: 400, height: 400, borderRadius: "50%", border: "1px solid var(--border)", opacity: 0.4 }} />
        <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", border: "1px solid var(--border)", opacity: 0.3 }} />
      </div>

      {/* Card */}
      <div className="auth-card" style={{
        width: "100%",
        maxWidth: step === "product" ? 480 : 420,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 20,
        boxShadow: "0 2px 40px rgba(17,19,24,0.07), 0 1px 0 rgba(17,19,24,0.04)",
        overflow: "hidden",
        position: "relative",
        zIndex: 1,
        animation: "slideUp 0.35s cubic-bezier(0.16,1,0.3,1) both",
      }}>

        {/* Top accent rule */}
        <div style={{ height: 1, background: "linear-gradient(90deg, transparent, var(--border-strong), transparent)" }} />

        {/* Logo strip */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "18px 28px 0",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "var(--text)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <span style={{ color: "#fff", fontWeight: 800, fontSize: 13, letterSpacing: "-0.04em" }}>D</span>
            </div>
            <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text)", letterSpacing: "-0.02em" }}>
              Dura<span style={{ color: "var(--accent)" }}>LTD</span>
            </span>
          </div>

          {/* Step indicator */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            {(["credentials", "otp", "product"] as Step[]).map((s, i) => {
              const stepIdx = ["credentials", "otp", "product"].indexOf(step);
              const isDone = i < stepIdx;
              const isCur  = s === step;
              return (
                <div key={s} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{
                    width: isCur ? 20 : 7, height: 7,
                    borderRadius: 99,
                    background: isCur ? "var(--text)" : isDone ? "var(--text-3)" : "var(--border)",
                    transition: "all 0.3s ease",
                  }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* ════════════════════════════════════════
            STEP 1 — CREDENTIALS
        ════════════════════════════════════════ */}
        {step === "credentials" && (
          <div style={{ padding: "28px 28px 32px", animation: "fadeUp 0.3s ease" }}>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", marginBottom: 5, lineHeight: 1.2 }}>
                Welcome back
              </h1>
              <p style={{ color: "var(--text-3)", fontSize: 13.5, letterSpacing: "-0.01em" }}>
                Sign in to your admin account.
              </p>
            </div>

            <form onSubmit={submitLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Email */}
              <div>
                <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--text-2)", marginBottom: 7, letterSpacing: "0.01em" }}>
                  Company email
                </label>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-4)", display: "flex", pointerEvents: "none" }}>
                    <MailIcon />
                  </span>
                  <input className="inp" type="email" value={email} placeholder="you@duraltd.com"
                    autoComplete="email"
                    onChange={e => { setEmail(e.target.value); setErrors({}); }}
                    style={{ paddingLeft: 38, fontSize: 13.5, borderColor: errors.email ? "var(--red)" : undefined }} />
                </div>
                {errors.email && <p style={{ color: "var(--red)", fontSize: 11.5, marginTop: 5 }}>{errors.email}</p>}
              </div>

              {/* Password */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-2)", letterSpacing: "0.01em" }}>Password</label>
                  <button type="button" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11.5, color: "var(--accent)", fontWeight: 600 }}>
                    Forgot password?
                  </button>
                </div>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-4)", display: "flex", pointerEvents: "none" }}>
                    <LockIcon />
                  </span>
                  <input className="inp" type={showPw ? "text" : "password"} value={password}
                    placeholder="Enter your password" autoComplete="current-password"
                    onChange={e => { setPassword(e.target.value); setErrors({}); }}
                    style={{ paddingLeft: 38, paddingRight: 42, fontSize: 13.5, borderColor: errors.password ? "var(--red)" : undefined }} />
                  <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", display: "flex", padding: 4 }}>
                    {showPw ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
                {errors.password && <p style={{ color: "var(--red)", fontSize: 11.5, marginTop: 5 }}>{errors.password}</p>}
              </div>

              <button type="submit" disabled={loading} style={{
                width: "100%", padding: "12px",
                borderRadius: 10, border: "none",
                background: loading ? "var(--text-3)" : "var(--text)",
                color: "#fff", fontWeight: 600, fontSize: 13.5,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "all 0.15s", letterSpacing: "-0.01em",
                marginTop: 6,
              }}>
                {loading ? <><SpinIcon /> Signing in…</> : "Continue →"}
              </button>
            </form>

            {/* Divider */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0" }}>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              <span style={{ fontSize: 11, color: "var(--text-4)", fontWeight: 500 }}>demo</span>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            </div>

            {/* Demo creds */}
            <button type="button" onClick={() => { setEmail("ceo@duraltd.com"); setPassword("Ceo@2024"); setErrors({}); }}
              style={{
                width: "100%", padding: "10px 14px",
                borderRadius: 9, background: "var(--surface-2)",
                border: "1px solid var(--border)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                transition: "all 0.13s",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}>
              <div style={{ textAlign: "left" }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>Demo — CEO account</p>
                <p style={{ fontSize: 12.5, color: "var(--text-2)", fontFamily: "monospace", letterSpacing: "0.01em" }}>ceo@duraltd.com · Ceo@2024</p>
              </div>
              <span style={{ fontSize: 11, color: "var(--text-4)", fontWeight: 600, flexShrink: 0, marginLeft: 12 }}>Autofill →</span>
            </button>

            <p style={{ textAlign: "center", fontSize: 11, color: "var(--text-4)", marginTop: 20, letterSpacing: "0.01em" }}>
              Protected by multi-factor authentication
            </p>
          </div>
        )}

        {/* ════════════════════════════════════════
            STEP 2 — OTP
        ════════════════════════════════════════ */}
        {step === "otp" && (
          <div style={{ padding: "28px 28px 32px", animation: "fadeUp 0.3s ease" }}>

            {/* Icon + heading */}
            <div style={{ marginBottom: 28 }}>
              {/* Shield icon */}
              <div style={{
                width: 48, height: 48, borderRadius: 13,
                background: "var(--text)", marginBottom: 20,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <ShieldIcon />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", marginBottom: 6, lineHeight: 1.2 }}>
                Two-factor authentication
              </h1>
              <p style={{ color: "var(--text-3)", fontSize: 13.5, letterSpacing: "-0.01em", lineHeight: 1.6 }}>
                Enter the 6-digit code sent to{" "}
                <span style={{ color: "var(--text-2)", fontWeight: 600 }}>{email}</span>
              </p>
            </div>

            <form onSubmit={submitOtp}>
              {/* 6 individual digit boxes */}
              <div style={{ marginBottom: errors.code ? 8 : 20 }}>
                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  {digits.map((d, i) => {
                    const isFilled  = d !== "";
                    const hasError  = !!errors.code;
                    const isSuccess = verified;
                    return (
                      <input
                        key={i}
                        ref={el => { digitRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={d}
                        onChange={e => handleDigit(i, e.target.value)}
                        onKeyDown={e => handleDigitKey(i, e)}
                        onPaste={i === 0 ? handleDigitPaste : undefined}
                        onFocus={e => e.target.select()}
                        style={{
                          width: 48, height: 58,
                          borderRadius: 12,
                          border: `1.5px solid ${
                            hasError  ? "var(--red)"   :
                            isSuccess ? "var(--green)"  :
                            isFilled  ? "var(--border-strong)" :
                            "var(--border)"
                          }`,
                          background: hasError ? "var(--red-bg)" : isSuccess ? "var(--green-bg)" : isFilled ? "var(--surface)" : "var(--surface-2)",
                          textAlign: "center",
                          fontSize: 22,
                          fontWeight: 700,
                          fontFamily: "monospace",
                          color: hasError ? "var(--red)" : "var(--text)",
                          outline: "none",
                          transition: "all 0.15s",
                          cursor: "text",
                          caretColor: "transparent",
                        }}
                        onFocusCapture={e => {
                          if (!errors.code && !verified) {
                            (e.target as HTMLInputElement).style.borderColor = "var(--accent)";
                            (e.target as HTMLInputElement).style.background = "var(--surface)";
                            (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px var(--accent-glow)";
                          }
                        }}
                        onBlurCapture={e => {
                          const val = (e.target as HTMLInputElement).value;
                          (e.target as HTMLInputElement).style.boxShadow = "none";
                          if (!errors.code && !verified) {
                            (e.target as HTMLInputElement).style.borderColor = val ? "var(--border-strong)" : "var(--border)";
                            (e.target as HTMLInputElement).style.background  = val ? "var(--surface)"  : "var(--surface-2)";
                          }
                        }}
                      />
                    );
                  })}
                </div>

                {/* Error */}
                {errors.code && (
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 10, padding: "9px 12px", borderRadius: 9, background: "var(--red-bg)", border: "1px solid #f0c8c4" }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <p style={{ color: "var(--red)", fontSize: 12, fontWeight: 500 }}>{errors.code}</p>
                  </div>
                )}
              </div>

              {/* Progress dots */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, marginBottom: 20 }}>
                {digits.map((d, i) => (
                  <div key={i} style={{
                    width: 5, height: 5, borderRadius: "50%",
                    background: d ? "var(--text)" : "var(--border)",
                    transition: "background 0.15s",
                  }} />
                ))}
              </div>

              {/* Verify button */}
              <button type="submit" disabled={loading || filledCount < 6} style={{
                width: "100%", padding: "12px",
                borderRadius: 10, border: "none",
                background: filledCount < 6 ? "var(--surface-3)" : verified ? "var(--green)" : "var(--text)",
                color: filledCount < 6 ? "var(--text-4)" : "#fff",
                fontWeight: 600, fontSize: 13.5,
                cursor: (loading || filledCount < 6) ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "all 0.2s",
                letterSpacing: "-0.01em",
              }}>
                {loading && !verified && <><SpinIcon /> Verifying…</>}
                {loading && verified  && <><SpinIcon /> Authenticated</>}
                {!loading && filledCount < 6 && "Enter all 6 digits"}
                {!loading && filledCount === 6 && "Verify & continue →"}
              </button>
            </form>

            {/* Footer */}
            <div style={{ marginTop: 22, padding: "14px 16px", borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: timer > 0 ? "var(--amber)" : "var(--green)", flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, color: "var(--text-3)", fontWeight: 500 }}>
                    {timer > 0 ? `Code expires in ${timer}s` : "Code ready to resend"}
                  </span>
                </div>
                <button onClick={resendOtp} disabled={timer > 0} style={{
                  background: "none", border: "none",
                  cursor: timer > 0 ? "default" : "pointer",
                  fontSize: 12, fontWeight: 600,
                  color: timer > 0 ? "var(--text-4)" : "var(--accent)",
                }}>
                  Resend
                </button>
              </div>

              {/* Demo OTP hint */}
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Demo code</span>
                <button type="button" onClick={() => { setDigits(["1","2","3","4","5","6"]); setErrors({}); }}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "2px 0",
                  }}>
                  <span style={{ fontFamily: "monospace", fontSize: 16, fontWeight: 700, color: "var(--text)", letterSpacing: "0.25em" }}>123456</span>
                  <span style={{ fontSize: 10.5, color: "var(--accent)", fontWeight: 600 }}>Autofill</span>
                </button>
              </div>
            </div>

            <button onClick={() => { setStep("credentials"); setDigits(["","","","","",""]); setErrors({}); }}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-4)", fontSize: 12.5, marginTop: 16, display: "flex", alignItems: "center", gap: 5, fontWeight: 500, width: "100%", justifyContent: "center" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back to sign in
            </button>
          </div>
        )}

        {/* ════════════════════════════════════════
            STEP 3 — PRODUCT SELECTION
        ════════════════════════════════════════ */}
        {step === "product" && (
          <div style={{ padding: "28px 28px 32px", animation: "fadeUp 0.3s ease" }}>

            {/* Authenticated user pill */}
            <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 28, padding: "12px 14px", borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: pendingUser?.avatarColor ?? "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                {pendingUser?.initials}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", letterSpacing: "-0.01em" }}>{pendingUser?.name}</p>
                <p style={{ fontSize: 11, color: "var(--text-4)" }}>{pendingUser?.title}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />
                <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 600 }}>Verified</span>
              </div>
            </div>

            <div style={{ marginBottom: 22 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.03em", marginBottom: 4, lineHeight: 1.2 }}>Select a product</h1>
              <p style={{ color: "var(--text-3)", fontSize: 13, letterSpacing: "-0.01em" }}>Choose which dashboard to open.</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {PRODUCTS.map((p, i) => (
                <button key={p.id} onClick={() => pickProduct(p.id)}
                  className={`animate-fade-up stagger-${i + 1}`}
                  style={{ width: "100%", padding: "14px 16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 13, textAlign: "left", transition: "all 0.15s" }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = p.mid; el.style.background = p.light; el.style.transform = "translateX(4px)"; }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = "var(--border)"; el.style.background = "var(--surface)"; el.style.transform = "translateX(0)"; }}>
                  <div style={{ width: 38, height: 38, borderRadius: 9, flexShrink: 0, background: p.light, border: `1.5px solid ${p.mid}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: p.color }}>{p.initials}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)", letterSpacing: "-0.01em", marginBottom: 2 }}>{p.name}</p>
                    <p style={{ fontSize: 11.5, color: "var(--text-4)" }}>{p.desc}</p>
                  </div>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-4)" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom rule */}
        <div style={{ height: 1, background: "linear-gradient(90deg, transparent, var(--border), transparent)" }} />
        <div style={{ padding: "12px 28px", display: "flex", justifyContent: "center" }}>
          <p style={{ fontSize: 11, color: "var(--text-4)", textAlign: "center" }}>
            © 2025 Dura LTD &nbsp;·&nbsp; Internal use only &nbsp;·&nbsp; All rights reserved
          </p>
        </div>

      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.99); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin   { to { transform: rotate(360deg); } }

        .auth-card input[type="text"]:focus,
        .auth-card input[type="email"]:focus,
        .auth-card input[type="password"]:focus {
          outline: none;
        }

        @media (max-width: 480px) {
          .auth-card { border-radius: 16px !important; }
        }
      `}</style>
    </div>
  );
}

/* ── Icons ──────────────────────────────────────────────────────────────────── */
function SpinIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: "spin 0.75s linear infinite", flexShrink: 0 }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>;
}
function MailIcon({ color = "currentColor", size = 15 }: { color?: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
}
function LockIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}
function EyeIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
}
function EyeOffIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
}
function ShieldIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
}

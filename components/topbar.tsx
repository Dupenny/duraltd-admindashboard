"use client";
import { useState, useEffect, useRef } from "react";
import { useApp } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/auth";

const NOTIFS = [
  { id: 1, title: "New issue opened",    body: "#ISS-442 — Duplicate charge",  time: "2m",  read: false },
  { id: 2, title: "Transaction cleared", body: "#TXN-8822 — ₦1.2M settled",   time: "18m", read: false },
  { id: 3, title: "New customer joined", body: "Emeka Dike joined DuraBiz",    time: "1h",  read: true  },
];

export function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const { user } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const [search,    setSearch]    = useState("");
  const [mobSearch, setMobSearch] = useState(false);
  const notifRef  = useRef<HTMLDivElement>(null);
  const mobInpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => {
    if (mobSearch) setTimeout(() => mobInpRef.current?.focus(), 60);
  }, [mobSearch]);

  return (
    <>
      <header style={{
        height: "var(--topbar-height)",
        background: "#fff",
        borderBottom: "1px solid #e5e7ec",
        display: "flex", alignItems: "center",
        padding: "0 24px", gap: 14,
        position: "sticky", top: 0, zIndex: 30, flexShrink: 0,
      }}>

        {/* Mobile hamburger */}
        <button onClick={onMenuClick} className="mob-menu-btn" style={{
          width: 34, height: 34, borderRadius: 8,
          background: "#f7f8fa", border: "1px solid #e5e7ec",
          display: "none", alignItems: "center", justifyContent: "center",
          cursor: "pointer", color: "#3d424f", flexShrink: 0,
        }}>
          <MenuIcon />
        </button>

        {/* Search — desktop */}
        <div className="desk-search" style={{ flex: "0 1 320px", position: "relative" }}>
          <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#adb4c0", pointerEvents: "none", display: "flex" }}>
            <SearchIcon />
          </span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
            style={{
              width: "100%", padding: "8px 40px 8px 32px",
              border: "1.5px solid #e5e7ec", borderRadius: 9,
              fontSize: 13, fontFamily: "Inter,sans-serif",
              color: "#111318", background: "#f7f8fa", outline: "none",
              transition: "all .14s",
            }}
            onFocus={e => { e.target.style.background = "#fff"; e.target.style.borderColor = "#3d52d5"; e.target.style.boxShadow = "0 0 0 3px rgba(61,82,213,.09)"; }}
            onBlur={e => { e.target.style.background = "#f7f8fa"; e.target.style.borderColor = "#e5e7ec"; e.target.style.boxShadow = "none"; }}
          />
          <kbd style={{
            position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)",
            background: "#f0f1f4", border: "1px solid #e5e7ec",
            borderRadius: 5, padding: "1px 6px",
            fontSize: 10, color: "#adb4c0", fontFamily: "Inter,sans-serif",
          }}>⌘K</kbd>
        </div>

        {/* Mobile search icon */}
        <button onClick={() => setMobSearch(true)} className="mob-search-btn" style={{ width: 34, height: 34, borderRadius: 8, background: "#f7f8fa", border: "1px solid #e5e7ec", display: "none", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#3d424f", flexShrink: 0 }}>
          <SearchIcon />
        </button>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Right side */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>

          {/* Bell */}
          <div ref={notifRef} style={{ position: "relative" }}>
            <button onClick={() => setNotifOpen(v => !v)} style={{
              width: 36, height: 36, borderRadius: 9,
              background: notifOpen ? "#f4f5f7" : "transparent",
              border: `1.5px solid ${notifOpen ? "#e5e7ec" : "transparent"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", color: "#3d424f", position: "relative",
              transition: "all .13s",
            }}>
              <BellIcon />
              <span style={{ position: "absolute", top: 7, right: 7, width: 8, height: 8, borderRadius: "50%", background: "#ef4444", border: "2px solid #fff" }} />
            </button>

            {notifOpen && (
              <div style={{
                position: "absolute", right: 0, top: "calc(100% + 8px)",
                width: "min(300px, 90vw)", background: "#fff",
                border: "1px solid #e5e7ec", borderRadius: 12,
                boxShadow: "0 12px 40px rgba(17,19,24,0.12)", zIndex: 100,
                overflow: "hidden",
              }}>
                <div style={{ padding: "12px 16px 10px", borderBottom: "1px solid #f0f1f4", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "#111318", letterSpacing: "-0.02em" }}>Notifications</span>
                  <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11.5, color: "#3d52d5", fontWeight: 600, fontFamily: "inherit" }}>Mark all read</button>
                </div>
                {NOTIFS.map(n => (
                  <div key={n.id} style={{ padding: "11px 16px", borderBottom: "1px solid #f4f5f7", display: "flex", gap: 10, background: n.read ? "#fff" : "#eef0fb", cursor: "pointer", transition: "background .12s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#f7f8fa"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = n.read ? "#fff" : "#eef0fb"}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: n.read ? "#e5e7ec" : "#3d52d5", flexShrink: 0, marginTop: 5 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12.5, fontWeight: 600, color: "#111318", marginBottom: 2 }}>{n.title}</p>
                      <p style={{ fontSize: 11.5, color: "#7c8494", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.body}</p>
                    </div>
                    <span style={{ fontSize: 10, color: "#adb4c0", flexShrink: 0, marginTop: 2 }}>{n.time}</span>
                  </div>
                ))}
                <div style={{ padding: "10px 16px" }}>
                  <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12.5, color: "#3d52d5", fontWeight: 600, fontFamily: "inherit" }}>View all</button>
                </div>
              </div>
            )}
          </div>

          {/* User — matches Salleist: avatar photo + name + email + chevron */}
          {user && (
            <div style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "5px 10px 5px 5px",
              borderRadius: 10, cursor: "pointer",
              transition: "background .13s", border: "1.5px solid transparent",
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#f7f8fa"; (e.currentTarget as HTMLElement).style.borderColor = "#e5e7ec"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.borderColor = "transparent"; }}>
              {/* Avatar */}
              <div style={{
                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                background: user.avatarColor,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: 11, fontWeight: 700,
              }}>
                {user.initials}
              </div>
              <div className="desk-username">
                <p style={{ fontSize: 13, fontWeight: 700, color: "#111318", letterSpacing: "-0.02em", lineHeight: 1.2 }}>{user.name}</p>
                <p style={{ fontSize: 11, color: "#adb4c0", letterSpacing: "0.01em" }}>{user.email}</p>
              </div>
              <span className="desk-username" style={{ color: "#adb4c0", marginLeft: 2 }}>
                <ChevronIcon />
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Mobile search overlay */}
      {mobSearch && (
        <div style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(17,19,24,0.5)", backdropFilter: "blur(6px)", display: "flex", flexDirection: "column", padding: "50px 16px 16px" }}>
          <div style={{ background: "#fff", borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 8px 32px rgba(17,19,24,0.18)" }}>
            <SearchIcon />
            <input ref={mobInpRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search anything…" style={{ flex: 1, border: "none", outline: "none", fontSize: 15, fontFamily: "inherit", color: "#111318", background: "transparent" }} />
            <button onClick={() => setMobSearch(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#adb4c0", fontSize: 18 }}>✕</button>
          </div>
          <div style={{ position: "absolute", inset: 0, zIndex: -1 }} onClick={() => setMobSearch(false)} />
        </div>
      )}

      <style>{`
        @media(max-width:768px) {
          .mob-menu-btn   { display:flex !important; }
          .mob-search-btn { display:flex !important; }
          .desk-search    { display:none !important; }
          .desk-username  { display:none !important; }
        }
        @media(max-width:480px) {
          header { padding:0 12px !important; }
        }
      `}</style>
    </>
  );
}

function SearchIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>; }
function BellIcon()   { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>; }
function MenuIcon()   { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>; }
function ChevronIcon(){ return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>; }

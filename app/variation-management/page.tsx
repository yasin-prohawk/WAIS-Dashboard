"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardNav } from "@/components/dashboard-nav-provider";

declare global {
  interface Window {
    XLSX: any;
  }
}

/* ─── DATA ───────────────────────────────────────
   Base figures (full year). Other periods are scaled by item share
   until the real per-period API data is plugged in.                */
const SERVICES = ["ALL", "FEMS", "BEMS", "CLS", "LLS", "HWMS"];
const GROUP_DATA = ["ALL"]; // add the real Group Data options here
const MONTHS_12 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const PERIOD_TOTALS: Record<string, number> = {
  all: 97, H1: 45, H2: 52,
  jan: 8, feb: 5, mar: 10, apr: 7, may: 12, jun: 3,
  jul: 9, aug: 6, sep: 11, oct: 4, nov: 10, dec: 12,
};

const BASE = {
  kpi: { approvedPendingSnf: 267, broughtForward: 10464, throughForward: 0 },
  snfStatus: [
    { label: "Open", count: 1309, cum: 1309 },
    { label: "Issued", count: 1, cum: 1 },
    { label: "Verified", count: 68, cum: 68 },
    { label: "Approved", count: 60496, cum: 60496 },
  ],
  snfPending: [
    { label: "Asset Officer", count: 1346 },
    { label: "Hospital Engineer", count: 78 },
    { label: "Hospital Director", count: 0 },
  ],
  variation: [
    { label: "Variation Raised", count: 59626, cum: 59626 },
    { label: "Authorized", count: 49987, cum: 49987 },
    { label: "Unauthorized", count: 9639, cum: 9639 },
    { label: "VVF Approved", count: 44826, cum: 47107 },
  ],
  vvfPending: [
    { label: "Company", count: 10132, rejected: 35 },
    { label: "Hospital Engineer", count: 54, rejected: 34 },
    { label: "Hospital Director", count: 2, rejected: 1 },
  ],
};

/* ─── THEMES (unchanged) ─────────────────────── */
const THEMES = {
  dark: {
    bg: "#0d1520", card: "#162233", cardAlt: "#1a2a3f", border: "#1e3248",
    text: "#e0e7ff", muted: "#8a9cb8", accent: "#5a9fd4",
    success: "#22c55e", warn: "#f59e0b", danger: "#ef4444",
    scrollThumb: "#2a3f55", tableHeaderBg: "rgba(90,159,212,0.08)",
  },
  light: {
    bg: "#f0f4f8", card: "#ffffff", cardAlt: "#f8fafc", border: "#dde3ed",
    text: "#1a2636", muted: "#6b7fa3", accent: "#1a6bb5",
    success: "#16a34a", warn: "#d97706", danger: "#dc2626",
    scrollThumb: "#c5cfe0", tableHeaderBg: "rgba(26,107,181,0.06)",
  },
};
type Theme = typeof THEMES.dark;

/* ─── EXPORT / PRINT ─────────────────────────── */
function exportExcelVM(d: ReturnType<typeof buildData>, period: string) {
  if (!window.XLSX) return;
  const wb = window.XLSX.utils.book_new();
  const rows: any[][] = [
    ["Variation Management Dashboard", period], [],
    ["Approved BER but Pending SNF V4", d.kpi.approvedPendingSnf],
    ["Pending and Brought Forward VVF", d.kpi.broughtForward],
    ["Pending and Through Forward VVF", d.kpi.throughForward], [],
    ["SNF Status"], ["Status", "Count", "Cumulative Count"],
    ...d.snfStatus.map(r => [r.label, r.count, r.cum]), [],
    ["SNF Pending With"], ["Pending With", "Count"],
    ...d.snfPending.map(r => [r.label, r.count]), [],
    ["Variation Status"], ["Status", "Count", "Cumulative Count"],
    ...d.variation.map(r => [r.label, r.count, r.cum]), [],
    ["VVF Pending Status"], ["Pending Verification", "Count", "Count Rejection"],
    ...d.vvfPending.map(r => [r.label, r.count, r.rejected]),
  ];
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), "VM_Summary");
  window.XLSX.writeFile(wb, `VM_Dashboard_${period}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function printPage() {
  const s = document.createElement("style");
  s.id = "ps";
  s.textContent = "@page{size:A4 landscape;margin:10mm}@media print{body{-webkit-print-color-adjust:exact!important}.no-print{display:none!important}}";
  document.head.appendChild(s);
  window.print();
  setTimeout(() => document.getElementById("ps")?.remove(), 1000);
}

function buildData(frequency: string, key: string) {
  const total = PERIOD_TOTALS[frequency === "yearly" ? "all" : key] ?? PERIOD_TOTALS.all;
  const r = total / PERIOD_TOTALS.all;
  const s = (n: number) => Math.round(n * r);
  return {
    kpi: {
      approvedPendingSnf: s(BASE.kpi.approvedPendingSnf),
      broughtForward: s(BASE.kpi.broughtForward),
      throughForward: s(BASE.kpi.throughForward),
    },
    snfStatus: BASE.snfStatus.map(x => ({ ...x, count: s(x.count), cum: s(x.cum) })),
    snfPending: BASE.snfPending.map(x => ({ ...x, count: s(x.count) })),
    variation: BASE.variation.map(x => ({ ...x, count: s(x.count), cum: s(x.cum) })),
    vvfPending: BASE.vvfPending.map(x => ({ ...x, count: s(x.count), rejected: s(x.rejected) })),
  };
}

/* ─── SMALL COMPONENTS ───────────────────────── */
function BIcon({ name, size = 16, color }: { name: string; size?: number; color?: string }) {
  return <i className={`bi ${name}`} style={{ fontSize: size, color: color || "inherit", lineHeight: 1 }} />;
}

function Num({ v, T, onClick }: { v: number; T: Theme; onClick?: () => void }) {
  if (v === 0) return <span style={{ color: T.text }}>0</span>;
  return (
    <button
      onClick={onClick}
      style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: T.accent, fontWeight: 600, fontSize: 13, fontFamily: "inherit" }}
    >
      {v}
    </button>
  );
}

function KpiBanner({ color, icon, value, label }: { color: string; icon: string; value: number; label: string }) {
  return (
    <div style={{ background: color, borderRadius: 4, color: "#fff", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "14px 18px 10px" }}>
        <BIcon name={icon} size={26} color="#fff" />
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.1 }}>{value}</div>
          <div style={{ fontSize: 11, fontWeight: 600, marginTop: 6, opacity: 0.95 }}>{label}</div>
        </div>
      </div>
      <div style={{ background: "rgba(0,0,0,0.14)", padding: "7px 18px", textAlign: "right", fontSize: 11, fontWeight: 600, cursor: "pointer", marginTop: "auto" }}>
        View more <BIcon name="bi-arrow-right" size={11} color="#fff" />
      </div>
    </div>
  );
}

function DataTable({ title, headers, rows, T }: { title: string; headers: string[]; rows: React.ReactNode[][]; T: Theme }) {
  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 700, color: T.text, marginBottom: 8 }}>{title}</div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, tableLayout: "fixed", background: T.card, border: `1px solid ${T.border}` }}>
        <thead>
          <tr>
            {headers.map(h => (
              <th key={h} style={{ background: T.accent, color: "#fff", padding: "13px 14px", textAlign: "center", fontWeight: 700, fontSize: 12, border: `1px solid ${T.border}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((c, j) => (
                <td key={j} style={{ padding: "14px 14px", height: 48, verticalAlign: "top", textAlign: j === 0 ? "left" : "center", border: `1px solid ${T.border}`, color: T.text }}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── MAIN ───────────────────────────────────── */
export default function VMDashboard() {
  const { openSidebar } = useDashboardNav();
  const [themeName, setThemeName] = useState<"dark" | "light">("light");
  const [service, setService] = useState("ALL");
  const [groupData, setGroupData] = useState("ALL");
  const [frequency, setFrequency] = useState("yearly");
  const [frequencyKey, setFrequencyKey] = useState("all");
  const [selectedYear, setSelectedYear] = useState("2026");

  const T = THEMES[themeName];
  const HDR = "#0f172a";
  const years = ["2026", "2025", "2024", "2023", "2022"];

  const keyOptions =
    frequency === "monthly"
      ? MONTHS_12.map(m => ({ value: m.toLowerCase(), label: m }))
      : frequency === "halfYearly"
      ? [{ value: "H1", label: "H1 (Jan - Jun)" }, { value: "H2", label: "H2 (Jul - Dec)" }]
      : [{ value: "all", label: "Full Year" }];

  const keyLabel = keyOptions.find(o => o.value === frequencyKey)?.label ?? "Full Year";
  const periodLabel = `${keyLabel} ${selectedYear}`;
  const d = buildData(frequency, frequencyKey);

  const onFrequency = (v: string) => {
    setFrequency(v);
    setFrequencyKey(v === "monthly" ? "jan" : v === "halfYearly" ? "H1" : "all");
  };

  const barSelect: React.CSSProperties = { background: "#fff", color: "#1a2636", padding: "6px 30px 6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" };
  const barLabel: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: "#fff" };

  return (
    <div className="dashboard-module-page" style={{ fontFamily: "'DM Sans',system-ui,sans-serif", background: T.bg, color: T.text, fontSize: 15, height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
      <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" async />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        ::-webkit-scrollbar { width: 5px }
        ::-webkit-scrollbar-track { background: transparent }
        ::-webkit-scrollbar-thumb { background: ${T.scrollThumb}; border-radius: 99px }
        @page { size: A4 landscape; margin: 10mm }
        @media print { body { -webkit-print-color-adjust: exact !important } .no-print { display: none !important } }
      `}</style>

      {/* TOP BAR */}
      <div className="no-print" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: HDR, padding: "0 24px", height: 62, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={openSidebar} style={{ background: "transparent", border: "none", cursor: "pointer", padding: "8px 11px" }}><BIcon name="bi-list" size={22} color="#fff" /></button>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 500 }}>
            <BIcon name="bi-arrow-left" size={16} color="#fff" /><span>Back</span>
          </Link>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>Variation Management</div>
            <div style={{ fontSize: 11, color: "#fff", opacity: 0.6 }}>Hospital Tunku Azizah</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => exportExcelVM(d, periodLabel)} title="Export" style={{ background: T.success + "12", border: `1px solid ${T.success}25`, width: 34, height: 34, borderRadius: 8, cursor: "pointer" }}><BIcon name="bi-download" size={15} color={T.success} /></button>
          <button onClick={printPage} title="Print" style={{ background: T.accent + "12", border: `1px solid ${T.accent}25`, width: 34, height: 34, borderRadius: 8, cursor: "pointer" }}><BIcon name="bi-printer" size={15} color={T.accent} /></button>
          <div style={{ width: 1, height: 28, background: "#fff", opacity: 0.12 }} />
          <button onClick={() => setThemeName(n => (n === "dark" ? "light" : "dark"))} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8, padding: "6px 12px", cursor: "pointer" }}>
            <BIcon name={themeName === "dark" ? "bi-sun-fill" : "bi-moon-fill"} size={15} color="#fff" />
          </button>
          <span style={{ fontSize: 13, color: "#fff", opacity: 0.7 }}>18 May 2026</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 12px 4px 4px", background: "rgba(255,255,255,0.06)", borderRadius: 24, border: "1px solid rgba(255,255,255,0.2)" }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg,#0EA5E9,#8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center" }}><BIcon name="bi-person-fill" size={13} color="#fff" /></div>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>Admin</span>
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="no-print" style={{ display: "flex", alignItems: "center", background: HDR, borderTop: "1px solid rgba(255,255,255,0.08)", padding: "0 22px", height: 54, gap: 16, flexShrink: 0, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={barLabel}>Service</span>
          <select value={service} onChange={e => setService(e.target.value)} style={barSelect}>
            {SERVICES.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={barLabel}>Group Data</span>
          <select value={groupData} onChange={e => setGroupData(e.target.value)} style={barSelect}>
            {GROUP_DATA.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={barLabel}>Frequency</span>
          <select value={frequency} onChange={e => onFrequency(e.target.value)} style={barSelect}>
            <option value="monthly">Monthly</option>
            <option value="halfYearly">Half Yearly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={barLabel}>Frequency Key</span>
          <select value={frequencyKey} onChange={e => setFrequencyKey(e.target.value)} style={barSelect}>
            {keyOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={barLabel}>Year</span>
          <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} style={barSelect}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, paddingLeft: 16, borderLeft: "1px solid rgba(255,255,255,0.15)" }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Period</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{periodLabel}</span>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ flex: 1, overflow: "auto", padding: "16px 24px 24px" }}>
        {/* KPI BANNERS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 14 }}>
          <KpiBanner color="#F59E0B" icon="bi-clipboard-check-fill" value={d.kpi.approvedPendingSnf} label="Approved BER but Pending SNF V4" />
          <KpiBanner color="#0EA5E9" icon="bi-wrench" value={d.kpi.broughtForward} label="Pending and Brought Forward VVF" />
          <KpiBanner color="#8B5CF6" icon="bi-wrench" value={d.kpi.throughForward} label="Pending and Through Forward VVF" />
        </div>

        {/* TABLES */}
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 3, padding: "20px 24px 28px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 12, rowGap: 28 }}>
            <DataTable
              T={T}
              title="SNF Status"
              headers={["Status", "Count", "Cumulative Count"]}
              rows={d.snfStatus.map(r => [r.label, <Num key="c" v={r.count} T={T} />, <Num key="u" v={r.cum} T={T} />])}
            />
            <DataTable
              T={T}
              title="SNF Pending With"
              headers={["Pending With", "Count"]}
              rows={d.snfPending.map(r => [r.label, <Num key="c" v={r.count} T={T} />])}
            />
            <DataTable
              T={T}
              title="Variation Status"
              headers={["Status", "Count", "Cumulative Count"]}
              rows={d.variation.map(r => [r.label, <Num key="c" v={r.count} T={T} />, <Num key="u" v={r.cum} T={T} />])}
            />
            <DataTable
              T={T}
              title="VVF Pending Status"
              headers={["Pending Verification", "Count", "Count Rejection"]}
              rows={d.vvfPending.map(r => [r.label, <Num key="c" v={r.count} T={T} />, <Num key="u" v={r.rejected} T={T} />])}
            />
          </div>
        </div>

        <div style={{ marginTop: 16, fontSize: 11, color: T.muted, textAlign: "center" }}>
          Variation Management · Hospital Tunku Azizah · {periodLabel} · Last updated: 18 May 2026
        </div>
      </div>
    </div>
  );
}
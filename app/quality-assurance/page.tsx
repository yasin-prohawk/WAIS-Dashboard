"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDashboardNav } from "@/components/dashboard-nav-provider";

declare global {
  interface Window {
    Chart: any;
    XLSX: any;
  }
}

/* ─── QAP DATA ────────────────────────────── */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May"];

const QAP_SERVICES = [
  {
    id: "FEMS", label: "Facility & Engineering Management Services", accent: "#0EA5E9",
    completion: 86.84, trend: [82, 84, 85, 86, 86.84],
    indicators: [
      { label: "PPM Completion Rate",  value: 86.84, color: "#0EA5E9", target: 100 },
      { label: "Service Availability", value: 98.2,  color: "#06B6D4", target: 98  },
    ],
  },
  {
    id: "BEMS", label: "Bio-Medical Engineering Management Services", accent: "#F59E0B",
    completion: 100, trend: [98, 99, 99.5, 100, 100],
    indicators: [
      { label: "Biomedical PPM",        value: 100, color: "#F59E0B", target: 100 },
      { label: "Service Availability",  value: 100, color: "#FBBF24", target: 98  },
    ],
  },
  {
    id: "CLS", label: "Cleaning Services", accent: "#10B981",
    completion: 99.19, trend: [98.2, 98.9, 99.0, 99.1, 99.19],
    indicators: [
      { label: "Cleansing Quality Score",  value: 99.19, color: "#10B981", target: 98  },
      { label: "General Waste Collection", value: 100,   color: "#34D399", target: 100 },
    ],
  },
  {
    id: "LLS", label: "Linen & Laundry Services", accent: "#8B5CF6",
    completion: 100, trend: [99.7, 100, 100, 100, 100],
    indicators: [
      { label: "Linen Acceptance",   value: 100, color: "#8B5CF6", target: 98 },
      { label: "Linen Supply",       value: 100, color: "#A78BFA", target: 98 },
      { label: "Timely Delivery",    value: 100, color: "#7C3AED", target: 98 },
    ],
  },
  {
    id: "HWMS", label: "Healthcare Waste Management Services", accent: "#6F42C1",
    completion: 100, trend: [98.5, 99, 100, 100, 100],
    indicators: [
      { label: "Clinical Waste Collection", value: 100, color: "#6F42C1", target: 100 },
      { label: "Clinical Waste Manifests",  value: 100, color: "#007BFF", target: 100 },
    ],
  },
];

/* Detailed asset-level breakdown shown in the "Click Here" pop-out for
   indicators that report % Service Availability per QAP Asset Group / Type Code */
type CarStats = { notMeetingTarget: number; siqs: number; openCar: number; closedCar: number; totalCar: number };
type AssetRow = {
  group: string; typeCode: string; typeDesc: string; assets: number;
  cumulativeDowntimeHours: number; serviceAvailability: number;
  monthly: CarStats; cumulative: CarStats;
};
const ZERO_CAR: CarStats = { notMeetingTarget: 0, siqs: 0, openCar: 0, closedCar: 0, totalCar: 0 };

const FEMS_F2_ASSETS: AssetRow[] = [
  { group: "Electrical", typeCode: "ELC090401", typeDesc: "Electrical Supply, UPS, Control Panel", assets: 5, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC010301", typeDesc: "Air Conditioning, Air Handling Unit", assets: 175, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC010101", typeDesc: "Air Conditioning, Chilled Water System, Chiller, Centrifugal", assets: 4, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC010401", typeDesc: "Air Conditioning, Fan Coil Unit", assets: 610, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC010701", typeDesc: "Air Conditioning, Split Unit", assets: 49, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC160404", typeDesc: "Refrigeration, Refrigerator, Medical", assets: 138, cumulativeDowntimeHours: 3914.42, serviceAvailability: 99.68, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Mechanical", typeCode: "MEC200902", typeDesc: "Transportation, Vehicles, Ambulance", assets: 6, cumulativeDowntimeHours: 3170.00, serviceAvailability: 93.97, monthly: ZERO_CAR, cumulative: ZERO_CAR },
];

/* BEMS B2 asset-level breakdown — biomedical equipment groups */
const BEMS_B2_ASSETS: AssetRow[] = [
  { group: "Diagnostic",   typeCode: "12-647", typeDesc: "Physiologic Monitoring Systems, Acute Care", assets: 541, cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Dialysis",     typeCode: "11-218", typeDesc: "Hemodialysis Units",                          assets: 13,  cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Laboratory",   typeCode: "15-709", typeDesc: "Analyzers, Laboratory, Blood Gas/pH",          assets: 13,  cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Life Support", typeCode: "17-429", typeDesc: "Ventilators, Intensive Care",                  assets: 30,  cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
  { group: "Radiology",    typeCode: "11-758", typeDesc: "Radiographic/Fluoroscopic Units, Mobile",      assets: 4,   cumulativeDowntimeHours: 0.00, serviceAvailability: 100.00, monthly: ZERO_CAR, cumulative: ZERO_CAR },
];

/* Indicator-code breakdown used in the "Overall Performance Indicator Summary" table
   (mirrors the F1/F2/B1/B2… structure). Rows with assetBreakdown open the detailed
   Type Code / CAR "Click Here" pop-out (currently F2 and B2 — the only indicators with
   asset-group-level data). Every other indicator's detail lives inline on its own
   service page instead of behind a pop-out. */
const QAP_INDICATOR_DETAILS: {
  service: string; accent: string;
  rows: {
    code: string; desc: string; target: number; value: number; note?: string;
    assetBreakdown?: AssetRow[];
  }[];
}[] = [
  {
    service: "FEMS", accent: "#0EA5E9",
    rows: [
      { code: "F1", desc: "% of PPM completion", target: 100, value: 86.84 },
      {
        code: "F2", desc: "% of service availability for selected type codes", target: 98, value: 98.20,
        assetBreakdown: FEMS_F2_ASSETS,
      },
    ],
  },
  {
    service: "BEMS", accent: "#F59E0B",
    rows: [
      { code: "B1", desc: "% of PPM completion", target: 100, value: 96.65 },
      {
        code: "B2", desc: "% of service availability for selected type codes", target: 98, value: 100,
        assetBreakdown: BEMS_B2_ASSETS,
      },
    ],
  },
  {
    service: "CLS", accent: "#10B981",
    rows: [
      { code: "C1", desc: "% of acceptable cleansing quality based on joint inspection per month", target: 95, value: 99.99, note: "Hospital Tunku Azizah (HTA)" },
      { code: "C2", desc: "% of general waste collections as scheduled per month", target: 100, value: 100.00 },
    ],
  },
  {
    service: "LLS", accent: "#8B5CF6",
    rows: [
      { code: "L1", desc: "% of accepted linen per month", target: 100, value: 99.55 },
      { code: "L2", desc: "% of linen issued against request per month", target: 100, value: 99.93 },
      { code: "L3", desc: "% of compliance to linen delivery scheduled per month", target: 100, value: 96.64 },
    ],
  },
  {
    service: "HWMS", accent: "#6F42C1",
    rows: [
      { code: "H1", desc: "% of collection of clinical waste as scheduled per month", target: 100, value: 90.32 },
      { code: "H2", desc: "% of transportation of clinical waste as scheduled per month", target: 100, value: 100 },
    ],
  },
];

/* ─── THEMES ────────────────────────────────────── */
const THEMES = {
  dark: {
    bg: "#0d1520", panel: "#111d2b", card: "#162233", border: "#1e3248",
    text: "#e0e7ff", muted: "#8a9cb8", accent: "#5a9fd4",
    success: "#22c55e", warn: "#f59e0b", danger: "#ef4444",
    gridColor: "rgba(255,255,255,0.07)", tickColor: "#6b8099",
    scrollThumb: "#2a3f55", inputBg: "#162233", selectBg: "#162233",
    tableHeaderBg: "rgba(90,159,212,0.08)",
    sidebarBg: "#0d1a27", sidebarActiveBg: "#1a3a5c",
  },
  light: {
    bg: "#f0f4f8", panel: "#ffffff", card: "#ffffff", border: "#dde3ed",
    text: "#1a2636", muted: "#6b7fa3", accent: "#1a6bb5",
    success: "#16a34a", warn: "#d97706", danger: "#dc2626",
    gridColor: "rgba(0,0,0,0.06)", tickColor: "#8a9cb8",
    scrollThumb: "#c5cfe0", inputBg: "#f8fafc", selectBg: "#f8fafc",
    tableHeaderBg: "rgba(26,107,181,0.06)",
    sidebarBg: "#e8edf5", sidebarActiveBg: "#d0e4f7",
  },
};
type Theme = typeof THEMES.dark;

/* ─── CHART HELPERS ─────────────────────────────── */
function drawChart(id: string, type: string, data: any, options: any) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  if (!window.Chart) { setTimeout(() => drawChart(id, type, data, options), 150); return; }
  const ctx = c.getContext("2d");
  if (!ctx) return;
  const ex = window.Chart.getChart(c);
  if (ex) ex.destroy();
  try { new window.Chart(ctx, { type: type as any, data, options: { ...options, animation: false, responsive: true, maintainAspectRatio: false } }); } catch (e) { }
}

function mkLine(id: string, labels: string[], datasets: any[], T: Theme, extra?: any) {
  const yticks: any = { color: T.tickColor, font: { size: 11 } };
  if (extra?.scales?.y?.callback) yticks.callback = extra.scales.y.callback;
  const opts: any = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: T.gridColor }, ticks: { color: T.tickColor, font: { size: 11 } }, border: { color: "transparent" } },
      y: { grid: { color: T.gridColor }, border: { color: "transparent" }, ticks: yticks, min: 0, max: 120 },
    }
  };
  if (extra?.plugins) opts.plugins = { ...opts.plugins, ...extra.plugins };
  drawChart(id, "line", { labels, datasets: datasets.map((d: any) => ({ ...d, borderWidth: d.borderWidth || 2, pointRadius: d.pointRadius || 3, tension: d.tension || 0.35, fill: false })) }, opts);
}

function mkBar(id: string, labels: string[], data: number[], colors: string[] | string, T: Theme, extra?: any) {
  const scales: any = {
    x: { grid: { color: T.gridColor }, ticks: { color: T.tickColor, font: { size: 11 } }, border: { color: "transparent" } },
    y: { grid: { color: T.gridColor }, ticks: { color: T.tickColor, font: { size: 11 }, callback: (v: number) => v + "%" }, border: { color: "transparent" }, min: 0, max: 120 },
  };
  drawChart(id, "bar", { labels, datasets: [{ data, backgroundColor: colors, borderRadius: 6 }] }, { plugins: { legend: { display: false } }, scales });
}

/* ─── EXPORT ─────────────────────────────────────── */
function exportExcelQAP() {
  if (!window.XLSX) return;
  const wb = window.XLSX.utils.book_new();
  const sheetData: any[][] = [
    ["Quality Assurance Program - Tapah (PRK350)", "May 2026"], [],
    ["Service", "Compliance %", "Indicator", "Status"]
  ];
  QAP_SERVICES.forEach(s => sheetData.push([s.label, s.completion + "%", s.indicators.map(i => i.label).join(", "), s.completion >= 95 ? "OK" : "Review"]));
  const ws = window.XLSX.utils.aoa_to_sheet(sheetData);
  window.XLSX.utils.book_append_sheet(wb, ws, "QAP_Summary");
  window.XLSX.writeFile(wb, `QAP_Dashboard_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function exportServiceExcel(svc: typeof QAP_SERVICES[0]) {
  if (!window.XLSX) return;
  const wb = window.XLSX.utils.book_new();
  const detailData: any[][] = [[`${svc.id} - ${svc.label}`], [""], ["Indicator", "Compliance %", "Target %"]];
  svc.indicators.forEach(ind => detailData.push([ind.label, ind.value + "%", ind.target + "%"]));
  detailData.push(["Overall Compliance", svc.completion + "%", ""]);
  const ws = window.XLSX.utils.aoa_to_sheet(detailData);
  window.XLSX.utils.book_append_sheet(wb, ws, svc.id);
  window.XLSX.writeFile(wb, `QAP_${svc.id}_Export.xlsx`);
}

function printPage() {
  const s = document.createElement("style");
  s.id = "ps";
  s.textContent = "@page{size:A4 landscape;margin:10mm}@media print{body{-webkit-print-color-adjust:exact!important}.no-print{display:none!important}}";
  document.head.appendChild(s);
  window.print();
  setTimeout(() => { const e = document.getElementById("ps"); if (e) e.remove(); }, 1000);
}

/* ─── COMPONENTS ────────────────────────────────── */
function BIcon({ name, size = 16, color }: { name: string; size?: number; color?: string }) {
  return <i className={`bi ${name}`} style={{ fontSize: size, color: color || "inherit", lineHeight: 1 }} />;
}

function Badge({ children, color = "green", T }: { children: string; color?: string; T: Theme }) {
  const m: Record<string, string> = { green: "rgba(16,185,129,.12)", warn: "rgba(217,119,6,.12)", danger: "rgba(220,38,38,.12)", blue: "rgba(26,107,181,.12)" };
  const tc: Record<string, string> = { green: T.success, warn: T.warn, danger: T.danger, blue: T.accent };
  return <span style={{ background: m[color], color: tc[color], padding: "4px 12px", borderRadius: 24, fontSize: 11, fontWeight: 700 }}>{children}</span>;
}

function StatusDot({ value, target }: { value: number; target: number }) {
  const color = value >= target ? "#22c55e" : value >= target * 0.9 ? "#f59e0b" : "#ef4444";
  return <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, display: "inline-block", flexShrink: 0 }} />;
}

function getContrastText(h: string) {
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 128 ? "#ffffff" : "#ffffff";
}

/* ─── MAIN ──────────────────────────────────────── */
export default function QAPDashboard() {
  const { openSidebar } = useDashboardNav();
  const [themeName, setThemeName] = useState<"dark" | "light">("light");
  const [frequency, setFrequency] = useState("monthly");
  const [frequencyKey, setFrequencyKey] = useState("may");
  const [selectedYear, setSelectedYear] = useState("2026");
  const [activeService, setActiveService] = useState<string>("all");
  const [highlightedService, setHighlightedService] = useState<string | null>(null);
  const [assetModalCode, setAssetModalCode] = useState<string | null>(null);
  const [assetView, setAssetView] = useState<"monthly" | "cumulative">("monthly");

  const T = THEMES[themeName];
  const scriptsReady = useRef(false);
  const chartsInited = useRef(false);
  const HDR = "#0f172a";
  const htc = getContrastText(HDR);

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ── Aggregates ── */
  const currentService = activeService === "all" ? null : QAP_SERVICES.find(s => s.id === activeService);

  /* ── Asset breakdown / report pop-out lookup ── */
  const assetModalEntry = assetModalCode
    ? QAP_INDICATOR_DETAILS.flatMap(svc => svc.rows.map(row => ({ svc, row }))).find(e => e.row.code === assetModalCode)
    : null;

  useEffect(() => {
    if (scriptsReady.current) return;
    const load = (src: string, cb: () => void) => { const s = document.createElement("script"); s.src = src; s.onload = cb; document.head.appendChild(s); };
    load("https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js", () => {
      load("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js", () => {
        scriptsReady.current = true;
        setTimeout(() => { initCharts(); chartsInited.current = true; }, 400);
      });
    });
  }, []);

  useEffect(() => {
    if (scriptsReady.current && chartsInited.current) setTimeout(initCharts, 200);
  }, [themeName, activeService, highlightedService]);

  const initCharts = () => {
    if (!window.Chart) { setTimeout(initCharts, 200); return; }

    const destroyAll = (ids: string[]) => ids.forEach(id => {
      const c = document.getElementById(id) as HTMLCanvasElement;
      if (c) { const ex = window.Chart.getChart(c); if (ex) ex.destroy(); }
    });

    /* ── ALL OVERVIEW charts ── */
    if (activeService === "all") {
      destroyAll(["overviewLine", "overviewBar"]);
      const lineDatasets = QAP_SERVICES.map(svc => {
        const isHL = highlightedService === svc.id;
        const isDim = highlightedService && highlightedService !== svc.id;
        return {
          data: svc.trend, borderColor: svc.accent, backgroundColor: svc.accent, fill: false,
          pointRadius: isHL ? 5 : 3, borderWidth: isHL ? 3 : (isDim ? 1 : 2),
          pointBackgroundColor: svc.accent, pointBorderColor: "#fff", pointBorderWidth: isHL ? 2 : 1,
          label: svc.id, tension: 0.35, borderDash: isDim ? [5, 5] : [],
        };
      });
      mkLine("overviewLine", MONTHS, lineDatasets, T, {
        plugins: {
          legend: { display: true, position: "bottom", labels: { color: T.muted, font: { size: 10 }, boxWidth: 12, padding: 10, usePointStyle: true, pointStyleWidth: 8 } }
        },
        scales: { y: { callback: (v: number) => v.toFixed(0) + "%" } }
      });
      mkBar("overviewBar", QAP_SERVICES.map(s => s.id), QAP_SERVICES.map(s => s.completion), QAP_SERVICES.map(s => s.accent), T);
    }

    /* ── SINGLE SERVICE charts ── */
    if (activeService !== "all" && currentService) {
      destroyAll(["serviceLine", "serviceBar"]);
      mkLine("serviceLine", MONTHS, [{
        data: currentService.trend, borderColor: currentService.accent,
        backgroundColor: currentService.accent + "22", fill: true,
        pointRadius: 5, borderWidth: 3,
        pointBackgroundColor: currentService.accent, pointBorderColor: "#fff", pointBorderWidth: 2, tension: 0.4,
      }], T, { scales: { y: { callback: (v: number) => v.toFixed(2) + "%" } } });
      mkBar("serviceBar", currentService.indicators.map(i => i.label), currentService.indicators.map(i => i.value), currentService.indicators.map(i => i.color), T);
    }
  };

  const card = (e?: React.CSSProperties): React.CSSProperties => ({ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, ...e });
  const thStyle: React.CSSProperties = { background: T.tableHeaderBg, color: T.accent, padding: "10px 14px", textAlign: "left", fontWeight: 700, fontSize: 12, borderBottom: `2px solid ${T.border}` };
  const tdStyle: React.CSSProperties = { padding: "10px 14px", borderBottom: `1px solid ${T.border}`, color: T.text };

  /* ── Monthly / Cumulative segmented toggle — shared above every asset table ── */
  const renderAssetViewToggle = (accent: string) => (
    <div style={{ display: "inline-flex", background: T.bg, border: `1px solid ${T.border}`, borderRadius: 8, padding: 3, gap: 2, marginBottom: 12 }}>
      {(["monthly", "cumulative"] as const).map(v => (
        <button
          key={v}
          onClick={() => setAssetView(v)}
          style={{
            border: "none", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer",
            background: assetView === v ? accent : "transparent",
            color: assetView === v ? "#fff" : T.muted,
            transition: "all 0.15s",
          }}
        >
          {v === "monthly" ? "Monthly" : "Cumulative"}
        </button>
      ))}
    </div>
  );

  /* ── Detailed Type Code / CAR-SIQ asset breakdown table — shared by the F2/B2
         pop-out and the FEMS/BEMS per-service "Asset Breakdown" card. Shows only
         the selected view's 5 CAR/SIQ columns (via renderAssetViewToggle) so the
         table stays a manageable width instead of Monthly + Cumulative side by side. ── */
  const renderAssetTable = (rows: AssetRow[], target: number, accent: string) => {
    const groupCounts: Record<string, number> = {};
    rows.forEach(r => { groupCounts[r.group] = (groupCounts[r.group] || 0) + 1; });
    const seen: Record<string, boolean> = {};
    return (
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, whiteSpace: "nowrap" }}>
        <thead>
          <tr>
            {["QAP Asset Group", "Type Code", "Type Description", "No. of Assets", "Downtime (hrs)", "% Availability"].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
            {["Not Meeting Target", "No. of SIQs", "Open CAR", "Closed CAR", "Total CAR"].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const isFirstOfGroup = !seen[r.group];
            seen[r.group] = true;
            const stats = assetView === "monthly" ? r.monthly : r.cumulative;
            return (
              <tr key={r.typeCode} style={{ background: isFirstOfGroup ? accent + "06" : "transparent" }}>
                {isFirstOfGroup && (
                  <td rowSpan={groupCounts[r.group]} style={{ ...tdStyle, fontWeight: 700, color: accent, verticalAlign: "top", borderRight: `2px solid ${accent}30` }}>{r.group}</td>
                )}
                <td style={tdStyle}>{r.typeCode}</td>
                <td style={{ ...tdStyle, whiteSpace: "normal", minWidth: 220 }}>{r.typeDesc}</td>
                <td style={tdStyle}>{r.assets}</td>
                <td style={tdStyle}>{r.cumulativeDowntimeHours.toFixed(2)}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: r.serviceAvailability >= target ? T.success : T.danger }}>{r.serviceAvailability.toFixed(2)}%</td>
                <td style={tdStyle}>{stats.notMeetingTarget}</td>
                <td style={tdStyle}>{stats.siqs}</td>
                <td style={tdStyle}>{stats.openCar}</td>
                <td style={tdStyle}>{stats.closedCar}</td>
                <td style={tdStyle}>{stats.totalCar}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };



  /* ─── RENDER ─────────────────────────────────── */
  return (
    <div
      className="dashboard-module-page"
      style={{ fontFamily: "'DM Sans',system-ui,sans-serif", background: T.bg, color: T.text, fontSize: 15, height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        *,::-webkit-scrollbar{scrollbar-width:thin;scrollbar-color:${T.scrollThumb} transparent}
        ::-webkit-scrollbar{width:5px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${T.scrollThumb};border-radius:99px}
        @page{size:A4 landscape;margin:10mm}
        @media print{body{-webkit-print-color-adjust:exact!important}.no-print{display:none!important}}
      `}</style>

      {/* ══ TOP BAR — identical structure to Deduction page ══ */}
      <div
        className="no-print dashboard-top-bar"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: HDR, borderBottom: `1px solid ${htc}15`, padding: "0 24px", height: 62, flexShrink: 0 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={openSidebar} style={{ background: "transparent", border: "none", color: htc, cursor: "pointer", padding: "8px 11px", borderRadius: 10 }}>
            <BIcon name="bi-list" size={22} color={htc} />
          </button>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: `1px solid ${htc}30`, color: htc, textDecoration: "none", fontSize: 13, fontWeight: 500 }}>
            <BIcon name="bi-arrow-left" size={16} color={htc} /><span>Back</span>
          </Link>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: htc }}>Quality Assurance Program</div>
            <div style={{ fontSize: 11, color: htc, opacity: 0.6 }}>
              QAP KPI — {activeService === "all" ? "All Services Overview" : (currentService?.id + " Details")}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => {
                if (activeService === "all") exportExcelQAP();
                else if (currentService) exportServiceExcel(currentService);
              }}
              title="Export"
              style={{ background: T.success + "12", border: `1px solid ${T.success}25`, color: T.success, width: 34, height: 34, borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <BIcon name="bi-download" size={15} color={T.success} />
            </button>
            <button onClick={printPage} title="Print" style={{ background: T.accent + "12", border: `1px solid ${T.accent}25`, color: T.accent, width: 34, height: 34, borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <BIcon name="bi-printer" size={15} color={T.accent} />
            </button>
          </div>
          <div style={{ width: 1, height: 28, background: htc, opacity: 0.12 }} />
          <button onClick={() => setThemeName(n => n === "dark" ? "light" : "dark")} style={{ background: "transparent", border: `1px solid ${htc}20`, color: htc, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 14 }}>
            <BIcon name={themeName === "dark" ? "bi-sun-fill" : "bi-moon-fill"} size={15} color={htc} />
          </button>
          <span style={{ fontSize: 13, color: htc, opacity: 0.7 }}>18 May 2026</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 12px 4px 4px", background: htc + "08", borderRadius: 24, border: `1px solid ${htc}20` }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg,#0EA5E9,#8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <BIcon name="bi-person-fill" size={13} color="#fff" />
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, color: htc }}>Admin</span>
          </div>
        </div>
      </div>

      {/* ══ FILTER BAR — identical structure to Deduction page ══ */}
      <div
        className="no-print dashboard-filter-bar"
        style={{ display: "flex", alignItems: "center", background: HDR, borderBottom: `1px solid ${htc}15`, padding: "0 22px", height: 54, gap: 16, flexShrink: 0, flexWrap: "wrap" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>Frequency</span>
          <select value={frequency} onChange={e => { setFrequency(e.target.value); setFrequencyKey("all"); }} style={{ background: "#fff", color: "#1a2636", padding: "6px 30px 6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>Frequency Key</span>
          <select value={frequencyKey} onChange={e => setFrequencyKey(e.target.value)} style={{ background: "#fff", color: "#1a2636", padding: "6px 30px 6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            <option value="all">All Months</option>
            {months.map(m => <option key={m} value={m.toLowerCase()}>{m}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>Year</span>
          <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} style={{ background: "#fff", color: "#1a2636", padding: "6px 30px 6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        </div>
        <div style={{ width: 1, height: 28, background: "rgba(255,255,255,0.15)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>Service</span>
          <select
            value={activeService}
            onChange={e => { setActiveService(e.target.value); setHighlightedService(null); }}
            style={{ background: "#fff", color: "#1a2636", padding: "6px 30px 6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
          >
            <option value="all">All Services</option>
            {QAP_SERVICES.map(svc => <option key={svc.id} value={svc.id}>{svc.id}</option>)}
          </select>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, paddingLeft: 16, borderLeft: "1px solid rgba(255,255,255,0.2)" }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.55)", textTransform: "uppercase" }}>As of</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>18 May 2026</span>
        </div>
      </div>

      {/* ══ CONTENT AREA ══ */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* ════════════════════════════════════════════
            VIEW 1 — ALL SERVICES OVERVIEW
        ════════════════════════════════════════════ */}
        {activeService === "all" && (
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>

            {/* Service summary cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 14, marginBottom: 16 }}>
              {QAP_SERVICES.map(svc => {
                const isHL = highlightedService === svc.id;
                const isDim = highlightedService && highlightedService !== svc.id;
                return (
                  <div
                    key={svc.id}
                    style={{
                      ...card({ padding: "16px", textAlign: "center", border: `2px solid ${isHL ? svc.accent : svc.accent + "30"}`, cursor: "pointer", position: "relative" }),
                      background: `linear-gradient(135deg,${svc.accent}18,${svc.accent}08)`,
                      opacity: isDim ? 0.5 : 1,
                      transform: isHL ? "scale(1.03)" : "scale(1)",
                      transition: "all 0.25s ease",
                      boxShadow: isHL ? `0 4px 20px ${svc.accent}30` : "none",
                    }}
                    onClick={() => setActiveService(svc.id)}
                    onMouseEnter={() => setHighlightedService(svc.id)}
                    onMouseLeave={() => setHighlightedService(null)}
                  >
                    {svc.completion === Math.max(...QAP_SERVICES.map(s => s.completion)) && <div style={{ position: "absolute", top: 8, right: 8, fontSize: 9, color: T.success, fontWeight: 700 }}>✓ Highest</div>}
                    {svc.completion === Math.min(...QAP_SERVICES.map(s => s.completion)) && svc.completion < 95 && <div style={{ position: "absolute", top: 8, right: 8, fontSize: 9, color: T.warn, fontWeight: 700 }}>Review</div>}
                    <div style={{ fontSize: 14, fontWeight: 700, color: svc.accent, marginBottom: 4 }}>{svc.id}</div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: svc.accent, lineHeight: 1, marginTop: 8 }}>{svc.completion.toFixed(2)}<span style={{ fontSize: 12 }}>%</span></div>
                    <div style={{ fontSize: 9, color: T.muted, marginTop: 4 }}>Compliance</div>
                    <div style={{ marginTop: 8, display: "flex", justifyContent: "center" }}>
                      <StatusDot value={svc.completion} target={95} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Charts row */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginBottom: 16 }}>
              <div style={card({ padding: "16px" })}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Compliance Trend — All Services (Jan–May {selectedYear})</span>
                  {highlightedService && <button onClick={() => setHighlightedService(null)} style={{ background: "transparent", border: "none", color: T.accent, cursor: "pointer", fontSize: 11, fontWeight: 600 }}>Reset</button>}
                </div>
                <div style={{ position: "relative", height: 260 }}><canvas id="overviewLine" /></div>
              </div>
              <div style={card({ padding: "16px" })}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12 }}>Compliance by Service</div>
                <div style={{ position: "relative", height: 260 }}><canvas id="overviewBar" /></div>
              </div>
            </div>

            {/* Summary table */}
            <div style={card({ padding: "16px" })}>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12 }}>Overall Performance Indicator Summary (May '{selectedYear.slice(2)} to May '{selectedYear.slice(2)})</div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr>{["Service", "Performance %", "Indicators"].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {QAP_INDICATOR_DETAILS.map(svc => svc.rows.map((row, idx) => (
                    <tr
                      key={row.code}
                      style={{ background: highlightedService === svc.service ? svc.accent + "08" : "transparent", transition: "background 0.2s" }}
                      onMouseEnter={() => setHighlightedService(svc.service)}
                      onMouseLeave={() => setHighlightedService(null)}
                    >
                      {idx === 0 && (
                        <td
                          rowSpan={svc.rows.length}
                          style={{ ...tdStyle, fontWeight: 700, color: svc.accent, verticalAlign: "top", cursor: "pointer", background: svc.accent + "08" }}
                          onClick={() => setActiveService(svc.service)}
                        >
                          {svc.service}
                        </td>
                      )}
                      <td style={{ ...tdStyle, fontWeight: 700, color: row.value >= row.target ? T.success : T.danger }}>
                        {row.value.toFixed(2)}%
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                          <span style={{ fontWeight: 700, color: T.accent, minWidth: 20 }}>{row.code}</span>
                          <span>{row.desc} ({row.target}%)</span>
                          {row.note && <span style={{ fontSize: 10, color: T.muted }}>— {row.note}</span>}
                          {row.assetBreakdown && (
                            <button
                              onClick={() => setAssetModalCode(row.code)}
                              style={{ background: "transparent", border: `1px solid ${T.accent}40`, color: T.accent, borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                            >
                              Click Here
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════
            VIEW 2 — SINGLE SERVICE DETAIL
        ════════════════════════════════════════════ */}
        {activeService !== "all" && currentService && (
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            <div style={{ marginBottom: 14 }}>
              <button onClick={() => setActiveService("all")} style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent, padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                <BIcon name="bi-arrow-left" size={14} color={T.accent} /> Back to All Services Overview
              </button>
            </div>

            {/* Service header */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, padding: "16px", ...card({}), background: `linear-gradient(135deg,${currentService.accent}15,${currentService.accent}05)`, border: `1px solid ${currentService.accent}30` }}>
              <div style={{ width: 50, height: 50, borderRadius: 14, background: currentService.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 800, color: "#fff" }}>{currentService.id.slice(0, 1)}</div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: currentService.accent }}>{currentService.id}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{currentService.label}</div>
              </div>
            </div>

            {/* KPI cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, marginBottom: 16 }}>
              <div style={{ background: `linear-gradient(135deg,${currentService.accent}15,${currentService.accent}05)`, borderRadius: 14, padding: "18px", textAlign: "center", border: `1px solid ${currentService.accent}25` }}>
                <div style={{ fontSize: 11, color: currentService.accent, textTransform: "uppercase", marginBottom: 8 }}>Overall Compliance</div>
                <div style={{ fontSize: 34, fontWeight: 800, color: currentService.accent }}>{currentService.completion.toFixed(2)}%</div>
              </div>
              <div style={card({ padding: "18px", textAlign: "center" })}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", marginBottom: 8 }}>Total Indicators</div>
                <div style={{ fontSize: 34, fontWeight: 800, color: T.text }}>{currentService.indicators.length}</div>
              </div>
            </div>

            {/* Indicator cards */}
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${currentService.indicators.length},1fr)`, gap: 12, marginBottom: 16 }}>
              {currentService.indicators.map(ind => (
                <div key={ind.label} style={{ ...card({ padding: "14px", textAlign: "center", border: `1px solid ${ind.color}30` }), background: `linear-gradient(135deg,${ind.color}12,${ind.color}04)` }}>
                  <StatusDot value={ind.value} target={ind.target} />
                  <div style={{ fontSize: 22, fontWeight: 800, color: ind.color, marginTop: 6 }}>{ind.value}%</div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>{ind.label}</div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
              <div style={card({ padding: "16px" })}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12 }}>Compliance Trend (Jan–May {selectedYear})</div>
                <div style={{ position: "relative", height: 250 }}><canvas id="serviceLine" /></div>
              </div>
              <div style={card({ padding: "16px" })}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12 }}>Indicator Performance</div>
                <div style={{ position: "relative", height: 250 }}><canvas id="serviceBar" /></div>
              </div>
            </div>

            {/* Indicator-code summary table — plain F1/F2-style rows, no nesting */}
            {(() => {
              const svcDetail = QAP_INDICATOR_DETAILS.find(s => s.service === currentService.id);
              if (!svcDetail) return null;
              const assetRows = svcDetail.rows.filter(r => r.assetBreakdown);
              return (
                <>
                  <div style={card({ padding: "16px" })}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12 }}>{svcDetail.service} Performance Indicators</div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr>{["Performance %", "Indicator"].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {svcDetail.rows.map(row => (
                          <tr key={row.code}>
                            <td style={{ ...tdStyle, fontWeight: 700, color: row.value >= row.target ? T.success : T.danger }}>
                              {row.value.toFixed(2)}%
                            </td>
                            <td style={tdStyle}>
                              <span style={{ fontWeight: 700, color: svcDetail.accent, marginRight: 8 }}>{row.code}</span>
                              <span>{row.desc} ({row.target}%)</span>
                              {row.note && <span style={{ fontSize: 10, color: T.muted, marginLeft: 8 }}>— {row.note}</span>}
                              {row.assetBreakdown && (
                                <span style={{ fontSize: 10, color: T.muted, marginLeft: 8 }}>· see breakdown below ↓</span>
                              )}
                            </td>
                          </tr>
                        ))}
                        <tr style={{ background: T.tableHeaderBg }}>
                          <td style={{ ...tdStyle, fontWeight: 800, color: currentService.accent }}>{currentService.completion.toFixed(2)}%</td>
                          <td style={{ ...tdStyle, fontWeight: 800 }}>Overall</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Asset-group breakdown — its own card, separate from the summary table above */}
                  {assetRows.map(row => (
                    <div key={row.code} style={{ ...card({ padding: "16px" }), marginTop: 16 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>
                            <span style={{ color: svcDetail.accent, marginRight: 6 }}>{row.code}</span>
                            Asset Breakdown — {row.desc}
                          </div>
                          <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>By QAP asset group and type code · Target {row.target}%</div>
                        </div>
                        {renderAssetViewToggle(svcDetail.accent)}
                      </div>
                      <div style={{ overflow: "auto" }}>{renderAssetTable(row.assetBreakdown!, row.target, svcDetail.accent)}</div>
                    </div>
                  ))}
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* ══ ASSET BREAKDOWN / FACILITY REPORT POP-OUT ══ */}
      {assetModalEntry && (
        <div
          className="no-print"
          onClick={() => setAssetModalCode(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, maxWidth: "94vw", maxHeight: "88vh",
              width: 1180, display: "flex", flexDirection: "column", overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.border}` }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: assetModalEntry.svc.accent }}>
                  {assetModalEntry.row.code} — {assetModalEntry.row.desc}
                </div>
                <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{assetModalEntry.svc.service} · Target {assetModalEntry.row.target}%</div>
              </div>
              <button
                onClick={() => setAssetModalCode(null)}
                style={{ background: "transparent", border: `1px solid ${T.border}`, color: T.muted, width: 30, height: 30, borderRadius: 8, cursor: "pointer" }}
              >
                <BIcon name="bi-x-lg" size={13} color={T.muted} />
              </button>
            </div>

            <div style={{ overflow: "auto", padding: 16 }}>
              {assetModalEntry.row.assetBreakdown && (
                <>
                  {renderAssetViewToggle(assetModalEntry.svc.accent)}
                  {renderAssetTable(assetModalEntry.row.assetBreakdown, assetModalEntry.row.target, assetModalEntry.svc.accent)}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
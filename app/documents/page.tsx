"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDashboardNav } from "@/components/dashboard-nav-provider";
import { useTheme } from "@/components/theme-provider";

declare global {
  interface Window {
    XLSX: any;
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. TYPES
   ═══════════════════════════════════════════════════════════════════════════ */
type Scope = "library" | "transaction";
type FileType = { id: string; label: string; count: number };
type ModuleDef = { code: string; name: string; icon: string; fileTypes: FileType[] };
type DocRow = { id: string; service: string; ref: string; screen: string; title: string; iso: string };
type DocQuery = {
  scope: Scope; module: string; fileTypeId: string;
  title: string; refNo: string; dateFrom: string; dateTo: string; screen: string; assetNo: string;
  page: number; pageSize: number; sortDir: "asc" | "desc";
};
type DocResult = { rows: DocRow[]; total: number };

/* ═══════════════════════════════════════════════════════════════════════════
   2. DATA LAYER  (CP: replace the mock bodies of these 3 functions with real
   WAIS API calls. Keep the signatures and the rest of the page keeps working.
   Ideally move this block to lib/dms-api.ts.)
   ═══════════════════════════════════════════════════════════════════════════ */
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/* TODO(CP): GET modules + file types + counts for a scope */
async function getModules(scope: Scope): Promise<ModuleDef[]> {
  await sleep(150);
  return scope === "library" ? MOCK_LIBRARY : MOCK_TRANSACTION;
}

/* TODO(CP): POST filters → paged rows. Filtering, sorting and paging
   should be done server-side; total = number of rows matching the filters. */
async function getDocuments(q: DocQuery): Promise<DocResult> {
  await sleep(250);
  const mods = q.scope === "library" ? MOCK_LIBRARY : MOCK_TRANSACTION;
  const mod = mods.find(m => m.code === q.module);
  const ft = mod?.fileTypes.find(f => f.id === q.fileTypeId);
  if (!mod || !ft) return { rows: [], total: 0 };

  let list = MOCK_ROWS[`${q.scope}:${ft.id}`] ?? synthRows(mod.code, ft);
  const has = (s: string, n: string) => s.toLowerCase().includes(n.toLowerCase());
  list = list.filter(r =>
    (!q.title || has(r.title, q.title)) &&
    (!q.refNo || has(r.ref, q.refNo)) &&
    (!q.screen || r.screen === q.screen) &&
    (!q.dateFrom || r.iso >= q.dateFrom) &&
    (!q.dateTo || r.iso <= q.dateTo)
  );
  list = [...list].sort((a, b) => (q.sortDir === "desc" ? b.iso.localeCompare(a.iso) : a.iso.localeCompare(b.iso)));
  return { rows: list.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: list.length };
}

/* TODO(CP): wire to the real download + complaint endpoints */
function downloadDoc(row: DocRow) { console.log("download", row.ref); }
function raiseComplaint(row: DocRow) { console.log("complaint", row.ref); }

/* ─── MOCK DATA (from the current WAIS screens) ────────────────────────── */
const SERVICE_COLOR: Record<string, string> = {
  FEMS: "#0EA5E9", BEMS: "#EF4444", CLS: "#F59E0B", LLS: "#8B5CF6", HWMS: "#16A34A",
  CM: "#0891B2", QAP: "#64748B", BER: "#DB2777", GM: "#EA580C",
};

const one = (code: string, name: string, icon: string, count: number, label = "All Documents"): ModuleDef => ({
  code, name, icon, fileTypes: [{ id: `${code.toLowerCase()}-all`, label, count }],
});

const MOCK_LIBRARY: ModuleDef[] = [
  { code: "FEMS", name: "Facility Engineering", icon: "bi-building", fileTypes: [
    { id: "fems-cp", label: "Contingency Plan", count: 16 },
    { id: "fems-oth", label: "Others", count: 1 },
  ]},
  one("BEMS", "Biomedical Engineering", "bi-heart-pulse", 5),
  one("CLS", "Cleansing Service", "bi-droplet", 23),
  one("LLS", "Linen & Laundry", "bi-basket", 8),
  one("HWMS", "Hospital Waste Mgmt", "bi-trash3", 10),
];

const MOCK_TRANSACTION: ModuleDef[] = [
  { code: "FEMS", name: "Facility Engineering", icon: "bi-building", fileTypes: [
    { id: "attendance", label: "Attendance Form", count: 6 },
    { id: "certificate", label: "Certificate", count: 46 },
    { id: "est", label: "EST", count: 1 },
    { id: "feedback", label: "Feedback Form", count: 4 },
    { id: "ji", label: "JI Reschedule", count: 1 },
    { id: "license", label: "License", count: 549 },
    { id: "others-1", label: "Others", count: 11559 },
    { id: "others-2", label: "Others", count: 20 },
    { id: "others-3", label: "Others", count: 7 },
    { id: "swo", label: "Scheduled Work Order", count: 791098 },
    { id: "sreport", label: "Service Report", count: 28 },
    { id: "sreq", label: "Service Request", count: 7 },
    { id: "swork", label: "Service Work", count: 128 },
    { id: "uwo", label: "Unscheduled Work Order", count: 79490 },
  ]},
  one("BEMS", "Biomedical Engineering", "bi-heart-pulse", 91384),
  one("CLS", "Cleansing Service", "bi-droplet", 66224),
  one("LLS", "Linen & Laundry", "bi-basket", 138174),
  { code: "HWMS", name: "Hospital Waste Mgmt", icon: "bi-trash3", fileTypes: [
    { id: "hwms-cn", label: "Consignment Note (OSWCN)", count: 7 },
    { id: "hwms-oth", label: "Other Documents", count: 22221 },
  ]},
  one("CM", "Contract Management", "bi-clipboard-data", 70760),
  one("QAP", "Quality Assurance", "bi-patch-check", 0),
  one("BER", "Beyond Economic Repair", "bi-tools", 4410),
  one("GM", "General Maintenance", "bi-gear-wide-connected", 26740),
];

const mkRow = (scope: string, svc: string, ref: string, screen: string, title: string, iso: string): DocRow =>
  ({ id: `${scope}:${ref}`, service: svc, ref, screen, title, iso });

const MOCK_ROWS: Record<string, DocRow[]> = {
  "library:fems-cp": [
    [8, "CP GANGGUAN OPERASI TELEFON"], [6, "CP GANGGUAN BEKALAN ELEKTRIK"], [5, "CP GANGGUAN BEKALAN AIR"],
    [3, "CP BANJIR KILAT"], [2, "CP INSIDEN KEBAKARAN"], [1, "CP LIFT"], [4, "CP KEBOCRAN DAN LIMPAHAN AIR"],
    [7, "CP GANGGUAN UPS"], [9, "CP GANGGUAN OPERASI PENDINGIN HAWA"], [10, "CP GANGGUAN OPERASI PTS"],
    [11, "CP GANGGUAN OPERASI AMBULAN"], [12, "CP GANGGUAN OPERASI MEDICAL GAS"],
    [13, "CP GANGGUAN OPERASI MILK PASTEURISER"], [14, "CP GANGGUAN OPERASI AUTOCLAVE"],
    [15, "CP KEROSAKAN EQUIPEMNT FEMS"], [16, "CP PENYUMBERLUARAN"],
  ].map(([n, t]) => mkRow("library", "DMS", `DOC/CON/FEMS/202502/${String(n).padStart(6, "0")}`, "Digital Library", t as string, "2026-10-14")),
  "transaction:hwms-cn": [
    ["CN/2026/381724", "SW429", "2026-09-30"], ["CN/2026/381725", "SW409", "2026-09-29"],
    ["CN/2026/381728", "SW109", "2026-09-29"], ["CN/2026/079100", "SW409", "2026-04-03"],
    ["CN/2026/079114", "sw429", "2026-04-03"], ["CN/2026/079079", "CN_2026_079079", "2026-03-11"],
    ["CN/2025/166206", "CN_2025_166206", "2026-03-04"],
  ].map(([ref, t, d]) => mkRow("transaction", "HWMS", ref, "Consignment Note (OSWCN)", t, d)),
};

/* Sample rows for file types that have no real mock rows yet (mock only). */
function synthRows(code: string, ft: FileType): DocRow[] {
  const n = Math.min(ft.count, 60);
  const base = Date.UTC(2026, 10, 20);
  return Array.from({ length: n }, (_, i) => {
    const iso = new Date(base - i * 3 * 86400000).toISOString().slice(0, 10);
    return mkRow(ft.id, code, `${code}/2026/${String(500000 - i * 13)}`, ft.label, `${code}-${1000 + i}`, iso);
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. THEMES, HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */
const THEMES = {
  dark: {
    bg: "#0d1520", card: "#162233", cardAlt: "#1a2a3f", border: "#1e3248",
    text: "#e0e7ff", muted: "#8a9cb8", accent: "#5a9fd4",
    success: "#22c55e", warn: "#f59e0b", danger: "#ef4444",
    scrollThumb: "#2a3f55", rowHover: "rgba(90,159,212,0.08)", track: "#223650", sel: "rgba(90,159,212,0.16)",
  },
  light: {
    bg: "#f0f4f8", card: "#ffffff", cardAlt: "#f8fafc", border: "#dde3ed",
    text: "#1a2636", muted: "#6b7fa3", accent: "#1a6bb5",
    success: "#16a34a", warn: "#d97706", danger: "#dc2626",
    scrollThumb: "#c5cfe0", rowHover: "rgba(26,107,181,0.06)", track: "#e6ecf4", sel: "rgba(26,107,181,0.10)",
  },
};
type Theme = typeof THEMES.dark;

/* Layer for the full-screen page. Raise it if the global header still shows through,
   lower it if the sidebar drawer opens underneath the page. */
const PAGE_Z = 45;

const fmt = (n: number) => n.toLocaleString("en-US");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const showDate = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}-${MONTHS[Number(m) - 1]}-${y}`; };
const sumCount = (m: ModuleDef) => m.fileTypes.reduce((a, f) => a + f.count, 0);

function exportExcel(lib: ModuleDef[], trx: ModuleDef[], rows: DocRow[], label: string) {
  if (!window.XLSX) return;
  const wb = window.XLSX.utils.book_new();
  const summary: any[][] = [
    ["Document Management Dashboard"], [],
    ["Digital Library"], ["Module", "File Type", "Documents"],
    ...lib.flatMap(m => m.fileTypes.map(f => [m.code, f.label, f.count])), [],
    ["Transaction Document"], ["Module", "File Type", "Documents"],
    ...trx.flatMap(m => m.fileTypes.map(f => [m.code, f.label, f.count])),
  ];
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(summary), "DMS_Summary");
  if (rows.length) {
    const sheet: any[][] = [
      ["Service Name", "Source Reference No.", "Screen Name", "Document Title", "Upload Date"],
      ...rows.map(r => [r.service, r.ref, r.screen, r.title, showDate(r.iso)]),
    ];
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(sheet), "Documents");
  }
  window.XLSX.writeFile(wb, `DMS_${label || "Dashboard"}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function printPage() {
  const s = document.createElement("style");
  s.id = "ps";
  s.textContent = "@page{size:A4 landscape;margin:10mm}@media print{body{-webkit-print-color-adjust:exact!important}.no-print{display:none!important}}";
  document.head.appendChild(s);
  window.print();
  setTimeout(() => document.getElementById("ps")?.remove(), 1000);
}

/* ═══════════════════════════════════════════════════════════════════════════
   4. SMALL COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */
function BIcon({ name, size = 16, color }: { name: string; size?: number; color?: string }) {
  return <i className={`bi ${name}`} style={{ fontSize: size, color: color || "inherit", lineHeight: 1 }} />;
}

function KpiBanner({ color, icon, value, label, onClick }: { color: string; icon: string; value: string; label: string; onClick?: () => void }) {
  return (
    <div style={{ background: color, borderRadius: 4, color: "#fff", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "14px 18px 10px" }}>
        <BIcon name={icon} size={26} color="#fff" />
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.1 }}>{value}</div>
          <div style={{ fontSize: 11, fontWeight: 600, marginTop: 6, opacity: 0.95 }}>{label}</div>
        </div>
      </div>
      <div onClick={onClick} style={{ background: "rgba(0,0,0,0.14)", padding: "7px 18px", textAlign: "right", fontSize: 11, fontWeight: 600, cursor: onClick ? "pointer" : "default", marginTop: "auto" }}>
        View more <BIcon name="bi-arrow-right" size={11} color="#fff" />
      </div>
    </div>
  );
}

function Panel({ title, subtitle, right, T, children }: { title: React.ReactNode; subtitle?: string; right?: React.ReactNode; T: Theme; children: React.ReactNode }) {
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 3, padding: "18px 22px 22px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14, gap: 12 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>{subtitle}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function BarRow({ code, label, value, max, total, T, onClick }: {
  code: string; label?: string; value: number; max: number; total: number; T: Theme; onClick?: () => void;
}) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 1.5 : 0) : 0;
  const share = total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";
  return (
    <div onClick={onClick} style={{ display: "grid", gridTemplateColumns: "150px 1fr 96px 52px", alignItems: "center", gap: 12, padding: "10px 8px", borderBottom: `1px solid ${T.border}`, cursor: onClick ? "pointer" : "default" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <span style={{ width: 8, height: 8, borderRadius: 2, background: SERVICE_COLOR[code], flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>{code}</div>
          {label && <div style={{ fontSize: 10, color: T.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>}
        </div>
      </div>
      <div style={{ height: 10, background: T.track, borderRadius: 99, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: SERVICE_COLOR[code], borderRadius: 99 }} />
      </div>
      <div style={{ textAlign: "right", fontSize: 13, fontWeight: 700, color: T.accent }}>{fmt(value)}</div>
      <div style={{ textAlign: "right", fontSize: 11, color: T.muted }}>{share}%</div>
    </div>
  );
}

function IconBtn({ icon, color, title, onClick }: { icon: string; color: string; title: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} title={title} style={{ background: color + "14", border: `1px solid ${color}30`, width: 30, height: 30, borderRadius: 6, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <BIcon name={icon} size={13} color={color} />
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   5. DOCUMENT BROWSER  (module tree on the left, filters + table on the right;
   used for both Digital Library and Transaction Document)
   ═══════════════════════════════════════════════════════════════════════════ */
function DocumentBrowser({ scope, modules, initialModule, T, onRowsChange }: {
  scope: Scope; modules: ModuleDef[]; initialModule: string | null; T: Theme;
  onRowsChange: (rows: DocRow[], label: string) => void;
}) {
  const [openMod, setOpenMod] = useState<string | null>(initialModule);
  const [sel, setSel] = useState<{ module: string; ft: FileType } | null>(null);
  const [treeSearch, setTreeSearch] = useState("");

  const blank = { title: "", refNo: "", dateFrom: "", dateTo: "", screen: "", assetNo: "" };
  const [form, setForm] = useState(blank);
  const [applied, setApplied] = useState(blank);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [res, setRes] = useState<DocResult>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(false);

  const pick = (module: string, ft: FileType) => {
    setSel({ module, ft });
    setForm(blank); setApplied(blank); setPage(1); setExpanded(null);
  };

  useEffect(() => {
    if (!sel) { onRowsChange([], ""); return; }
    let alive = true;
    setLoading(true);
    getDocuments({ scope, module: sel.module, fileTypeId: sel.ft.id, ...applied, page, pageSize, sortDir }).then(r => {
      if (!alive) return;
      setRes(r); setLoading(false); onRowsChange(r.rows, `${sel.module}_${sel.ft.label}`.replace(/\s+/g, "_"));
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, sel, applied, page, pageSize, sortDir]);

  const totalPages = Math.max(1, Math.ceil(res.total / pageSize));
  const safePage = Math.min(page, totalPages);

  const input: React.CSSProperties = { width: "100%", padding: "9px 12px", fontSize: 13, border: `1px solid ${T.border}`, borderRadius: 6, background: T.cardAlt, color: T.text, fontFamily: "inherit", outline: "none", boxSizing: "border-box" };
  const label: React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 600, color: T.muted, marginBottom: 5 };
  const th: React.CSSProperties = { background: T.accent, color: "#fff", padding: "13px 14px", textAlign: "left", fontWeight: 700, fontSize: 12, border: `1px solid ${T.border}`, whiteSpace: "nowrap" };
  const td: React.CSSProperties = { padding: "12px 14px", fontSize: 13, color: T.text, borderBottom: `1px solid ${T.border}`, verticalAlign: "middle" };
  const ghostBtn: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.cardAlt, color: T.text, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
  const pageBtn = (off: boolean): React.CSSProperties => ({ padding: "6px 12px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.cardAlt, color: T.text, cursor: off ? "not-allowed" : "pointer", opacity: off ? 0.4 : 1, fontFamily: "inherit" });

  const set = (k: keyof typeof blank, v: string) => setForm(f => ({ ...f, [k]: v }));
  const onFind = () => { setApplied(form); setPage(1); };
  const onReset = () => { setForm(blank); setApplied(blank); setPage(1); };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 12, alignItems: "start" }}>
      {/* ── LEFT: MODULE TREE ── */}
      <div className="no-print" style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ padding: "14px 14px 10px" }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{scope === "library" ? "Digital Library" : "Transaction Document"}</div>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 10, top: 10 }}><BIcon name="bi-search" size={12} color={T.muted} /></span>
            <input value={treeSearch} onChange={e => setTreeSearch(e.target.value)} placeholder="Search file type" style={{ ...input, paddingLeft: 30 }} />
          </div>
        </div>
        <div style={{ maxHeight: "calc(100vh - 380px)", minHeight: 280, overflowY: "auto", borderTop: `1px solid ${T.border}` }}>
          {modules.map(m => {
            const open = openMod === m.code;
            const types = m.fileTypes.filter(f => f.label.toLowerCase().includes(treeSearch.toLowerCase()));
            if (treeSearch && types.length === 0) return null;
            const showTypes = open || !!treeSearch;
            return (
              <div key={m.code} style={{ borderBottom: `1px solid ${T.border}` }}>
                <div onClick={() => setOpenMod(open ? null : m.code)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", cursor: "pointer", background: showTypes ? T.cardAlt : "transparent" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 7, background: SERVICE_COLOR[m.code] + "1f", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <BIcon name={m.icon} size={15} color={SERVICE_COLOR[m.code]} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{m.code}</div>
                    <div style={{ fontSize: 10, color: T.muted }}>{m.fileTypes.length} file type{m.fileTypes.length === 1 ? "" : "s"}</div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: T.accent }}>{fmt(sumCount(m))}</span>
                  <BIcon name={showTypes ? "bi-chevron-up" : "bi-chevron-down"} size={11} color={T.muted} />
                </div>
                {showTypes && (
                  <div style={{ background: T.cardAlt }}>
                    {types.map(f => {
                      const on = sel?.module === m.code && sel.ft.id === f.id;
                      return (
                        <div key={f.id} onClick={() => pick(m.code, f)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "9px 14px 9px 54px", cursor: "pointer", fontSize: 12, background: on ? T.sel : "transparent", borderLeft: `3px solid ${on ? T.accent : "transparent"}`, color: on ? T.accent : T.text, fontWeight: on ? 700 : 500 }}>
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.label}</span>
                          <span style={{ fontSize: 11, color: T.muted, fontWeight: 600 }}>{fmt(f.count)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {modules.length === 0 && <div style={{ padding: 24, fontSize: 12, color: T.muted, textAlign: "center" }}>No modules to show.</div>}
        </div>
      </div>

      {/* ── RIGHT: FILTERS + TABLE ── */}
      {!sel ? (
        <div style={{ background: T.card, border: `1px dashed ${T.border}`, borderRadius: 3, padding: "80px 24px", textAlign: "center", color: T.muted }}>
          <BIcon name="bi-folder2-open" size={34} color={T.muted} />
          <div style={{ fontSize: 14, fontWeight: 700, color: T.text, marginTop: 14 }}>Pick a file type to see its documents</div>
          <div style={{ fontSize: 12, marginTop: 6 }}>Open a module on the left, then choose a file type.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <Panel
            T={T}
            title={
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ color: T.muted, fontWeight: 500 }}>{scope === "library" ? "Digital Library" : "Transaction Document"}</span>
                <BIcon name="bi-chevron-right" size={10} color={T.muted} />
                <span style={{ background: SERVICE_COLOR[sel.module] + "1f", color: SERVICE_COLOR[sel.module], padding: "2px 10px", borderRadius: 99, fontSize: 12 }}>{sel.module}</span>
                <BIcon name="bi-chevron-right" size={10} color={T.muted} />
                <span>{sel.ft.label}</span>
              </span>
            }
            subtitle={`${fmt(sel.ft.count)} documents in this file type`}
          >
            <div className="no-print" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
              <div>
                <label style={label}>Document title</label>
                <input value={form.title} onChange={e => set("title", e.target.value)} onKeyDown={e => e.key === "Enter" && onFind()} placeholder="Enter document title" style={input} />
              </div>
              <div>
                <label style={label}>Source reference no.</label>
                <input value={form.refNo} onChange={e => set("refNo", e.target.value)} onKeyDown={e => e.key === "Enter" && onFind()} placeholder="Enter source reference no." style={input} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={label}>Uploaded from</label>
                  <input type="date" value={form.dateFrom} onChange={e => set("dateFrom", e.target.value)} style={input} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={label}>Uploaded to</label>
                  <input type="date" value={form.dateTo} onChange={e => set("dateTo", e.target.value)} style={input} />
                </div>
              </div>
              <div>
                <label style={label}>Screen name</label>
                <select value={form.screen} onChange={e => { set("screen", e.target.value); if (!e.target.value) set("assetNo", ""); }} style={input}>
                  <option value="">All screens</option>
                  <option value={scope === "library" ? "Digital Library" : sel.ft.label}>{scope === "library" ? "Digital Library" : sel.ft.label}</option>
                </select>
              </div>
              <div>
                <label style={label}>Asset no.</label>
                <input value={form.assetNo} disabled={!form.screen} onChange={e => set("assetNo", e.target.value)} placeholder={form.screen ? "Enter asset no." : "Select a screen first"} style={{ ...input, opacity: form.screen ? 1 : 0.55 }} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end", gap: 8 }}>
                <button onClick={onReset} style={ghostBtn}><BIcon name="bi-arrow-counterclockwise" size={13} /> Reset</button>
                <button onClick={onFind} style={{ ...ghostBtn, background: T.accent, color: "#fff", border: "none", padding: "8px 22px" }}><BIcon name="bi-search" size={13} color="#fff" /> Find</button>
              </div>
            </div>
          </Panel>

          <Panel T={T} title="Documents" subtitle={loading ? "Loading…" : `${fmt(res.total)} match${res.total === 1 ? "es" : ""}`}>
            <div style={{ overflowX: "auto", border: `1px solid ${T.border}`, opacity: loading ? 0.55 : 1, transition: "opacity .15s" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", background: T.card }}>
                <thead>
                  <tr>
                    <th style={{ ...th, width: 40 }} />
                    <th style={th}>Service</th>
                    <th style={th}>Source Reference No.</th>
                    <th style={th}>Screen Name</th>
                    <th style={th}>Document Title</th>
                    <th style={{ ...th, cursor: "pointer" }} onClick={() => { setSortDir(d => (d === "desc" ? "asc" : "desc")); setPage(1); }}>
                      Upload Date <BIcon name={sortDir === "desc" ? "bi-sort-down" : "bi-sort-up"} size={12} color="#fff" />
                    </th>
                    <th style={{ ...th, textAlign: "center", width: 90 }}>Download</th>
                    <th style={{ ...th, textAlign: "center", width: 90 }}>Complaint</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && res.rows.length === 0 && (
                    <tr><td colSpan={8} style={{ ...td, textAlign: "center", color: T.muted, padding: 36 }}>No documents match these filters. Clear a field or press Reset.</td></tr>
                  )}
                  {res.rows.map(r => {
                    const open = expanded === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr className="dms-row">
                          <td style={{ ...td, textAlign: "center", padding: "12px 6px" }}>
                            <button onClick={() => setExpanded(open ? null : r.id)} title="Details" style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                              <BIcon name={open ? "bi-chevron-down" : "bi-chevron-right"} size={12} color={T.muted} />
                            </button>
                          </td>
                          <td style={td}>
                            <span style={{ background: (SERVICE_COLOR[sel.module] || T.accent) + "1f", color: SERVICE_COLOR[sel.module] || T.accent, fontWeight: 700, fontSize: 11, padding: "3px 9px", borderRadius: 99 }}>{r.service}</span>
                          </td>
                          <td style={{ ...td, fontFamily: "ui-monospace,monospace", fontSize: 12, color: T.muted }}>{r.ref}</td>
                          <td style={{ ...td, color: T.accent }}>{r.screen}</td>
                          <td style={{ ...td, fontWeight: 600 }}>{r.title}</td>
                          <td style={{ ...td, color: T.muted, whiteSpace: "nowrap" }}>{showDate(r.iso)}</td>
                          <td style={{ ...td, textAlign: "center" }}><IconBtn icon="bi-download" color={T.accent} title="Download" onClick={() => downloadDoc(r)} /></td>
                          <td style={{ ...td, textAlign: "center" }}><IconBtn icon="bi-envelope-fill" color={T.warn} title="Raise complaint" onClick={() => raiseComplaint(r)} /></td>
                        </tr>
                        {open && (
                          <tr>
                            <td colSpan={8} style={{ ...td, background: T.cardAlt, fontSize: 12, color: T.muted }}>
                              <span style={{ marginRight: 28 }}>Module: <b style={{ color: T.text }}>{sel.module}</b></span>
                              <span style={{ marginRight: 28 }}>File type: <b style={{ color: T.text }}>{sel.ft.label}</b></span>
                              <span>Uploaded: <b style={{ color: T.text }}>{showDate(r.iso)}</b></span>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="no-print" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14, fontSize: 12, color: T.muted, flexWrap: "wrap", gap: 10 }}>
              <span>Showing {res.total === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, res.total)} of {fmt(res.total)}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} style={pageBtn(safePage <= 1)}><BIcon name="bi-chevron-left" size={11} /> Prev</button>
                <span>Page <b style={{ color: T.text }}>{safePage}</b> of {totalPages}</span>
                <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} style={pageBtn(safePage >= totalPages)}>Next <BIcon name="bi-chevron-right" size={11} /></button>
                <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }} style={{ ...input, width: "auto", padding: "6px 10px" }}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} / page</option>)}
                </select>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   6. PAGE
   ═══════════════════════════════════════════════════════════════════════════ */
type Tab = "overview" | "library" | "transaction";

export default function DMSDashboard() {
  const { openSidebar } = useDashboardNav();
  const { theme, setTheme } = useTheme(); // same theme as the rest of WAIS (html.dark)
  const themeName: "dark" | "light" = theme === "dark" ? "dark" : "light";
  const [tab, setTab] = useState<Tab>("overview");
  const [lib, setLib] = useState<ModuleDef[]>([]);
  const [trx, setTrx] = useState<ModuleDef[]>([]);
  const [jump, setJump] = useState<{ scope: Scope; module: string; n: number } | null>(null);
  const [exportRows, setExportRows] = useState<{ rows: DocRow[]; label: string }>({ rows: [], label: "" });

  const T = THEMES[themeName];
  const HDR = "#0f172a";

  useEffect(() => {
    getModules("library").then(setLib);
    getModules("transaction").then(setTrx);
  }, []);

  const libTotal = useMemo(() => lib.reduce((a, m) => a + sumCount(m), 0), [lib]);
  const trxTotal = useMemo(() => trx.reduce((a, m) => a + sumCount(m), 0), [trx]);
  const libMax = Math.max(1, ...lib.map(sumCount));
  const trxMax = Math.max(1, ...trx.map(sumCount));

  const open = (scope: Scope, module: string) => { setJump({ scope, module, n: Date.now() }); setTab(scope); };

  const linkBtn: React.CSSProperties = { background: "none", border: "none", color: T.accent, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };

  const tabs: { id: Tab; label: string; icon: string; count: string }[] = [
    { id: "overview", label: "Overview", icon: "bi-grid-1x2-fill", count: "" },
    { id: "library", label: "Digital Library", icon: "bi-journal-bookmark-fill", count: fmt(libTotal) },
    { id: "transaction", label: "Transaction Document", icon: "bi-folder2-open", count: fmt(trxTotal) },
  ];

  return (
    <div className="dashboard-module-page" style={{ fontFamily: "'DM Sans',system-ui,sans-serif", background: T.bg, color: T.text, fontSize: 15, position: "fixed", inset: 0, zIndex: PAGE_Z, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
      <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" async />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        ::-webkit-scrollbar { width: 5px; height: 5px }
        ::-webkit-scrollbar-track { background: transparent }
        ::-webkit-scrollbar-thumb { background: ${T.scrollThumb}; border-radius: 99px }
        .dms-row:hover td { background: ${T.rowHover} }
        @page { size: A4 landscape; margin: 10mm }
        @media print { body { -webkit-print-color-adjust: exact !important } .no-print { display: none !important } .dashboard-module-page { position: static !important; height: auto !important; overflow: visible !important } }
      `}</style>

      {/* TOP BAR */}
      <div className="no-print" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: HDR, padding: "0 24px", height: 62, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={openSidebar} style={{ background: "transparent", border: "none", cursor: "pointer", padding: "8px 11px" }}><BIcon name="bi-list" size={22} color="#fff" /></button>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 500 }}>
            <BIcon name="bi-arrow-left" size={16} color="#fff" /><span>Back</span>
          </Link>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>Document Management</div>
            <div style={{ fontSize: 11, color: "#fff", opacity: 0.6 }}>Hospital Tunku Azizah</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => exportExcel(lib, trx, exportRows.rows, exportRows.label)} title="Export" style={{ background: T.success + "12", border: `1px solid ${T.success}25`, width: 34, height: 34, borderRadius: 8, cursor: "pointer" }}><BIcon name="bi-download" size={15} color={T.success} /></button>
          <button onClick={printPage} title="Print" style={{ background: T.accent + "12", border: `1px solid ${T.accent}25`, width: 34, height: 34, borderRadius: 8, cursor: "pointer" }}><BIcon name="bi-printer" size={15} color={T.accent} /></button>
          <div style={{ width: 1, height: 28, background: "#fff", opacity: 0.12 }} />
          <button onClick={() => setTheme(themeName === "dark" ? "light" : "dark")} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8, padding: "6px 12px", cursor: "pointer" }}>
            <BIcon name={themeName === "dark" ? "bi-sun-fill" : "bi-moon-fill"} size={15} color="#fff" />
          </button>
          <span style={{ fontSize: 13, color: "#fff", opacity: 0.7 }}>30 Nov 2026</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 12px 4px 4px", background: "rgba(255,255,255,0.06)", borderRadius: 24, border: "1px solid rgba(255,255,255,0.2)" }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg,#0EA5E9,#8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center" }}><BIcon name="bi-person-fill" size={13} color="#fff" /></div>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>Admin</span>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ flex: 1, overflow: "auto", padding: "16px 24px 24px" }}>
        {/* KPI BANNERS */}
        <div className="no-print" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, marginBottom: 14 }}>
          <KpiBanner color="#0EA5E9" icon="bi-journal-bookmark-fill" value={fmt(libTotal)} label="Documents in Digital Library" onClick={() => setTab("library")} />
          <KpiBanner color="#8B5CF6" icon="bi-folder2-open" value={fmt(trxTotal)} label="Transaction Documents" onClick={() => setTab("transaction")} />
        </div>

        {/* TABS */}
        <div className="no-print" style={{ display: "flex", gap: 4, borderBottom: `2px solid ${T.border}`, marginBottom: 14 }}>
          {tabs.map(t => {
            const on = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 18px", background: "transparent", border: "none", borderBottom: `3px solid ${on ? T.accent : "transparent"}`, marginBottom: -2, color: on ? T.accent : T.muted, fontWeight: on ? 700 : 500, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                <BIcon name={t.icon} size={14} />
                {t.label}
                {t.count && <span style={{ background: on ? T.accent : T.track, color: on ? "#fff" : T.muted, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>{t.count}</span>}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Panel T={T} title="Digital Library by module" subtitle={`${fmt(libTotal)} documents · click a row to browse`} right={<button onClick={() => setTab("library")} style={linkBtn}>Open library</button>}>
              {lib.map(m => <BarRow key={m.code} code={m.code} label={m.name} value={sumCount(m)} max={libMax} total={libTotal} T={T} onClick={() => open("library", m.code)} />)}
            </Panel>
            <Panel T={T} title="Transaction documents by module" subtitle={`${fmt(trxTotal)} documents · bars are relative to the largest module`} right={<button onClick={() => setTab("transaction")} style={linkBtn}>Open all</button>}>
              {trx.map(m => <BarRow key={m.code} code={m.code} label={m.name} value={sumCount(m)} max={trxMax} total={trxTotal} T={T} onClick={() => open("transaction", m.code)} />)}
            </Panel>
          </div>
        )}

        {/* BROWSERS (key resets the tree when an Overview row opens a module) */}
        {tab === "library" && (
          <DocumentBrowser key={`lib-${jump?.scope === "library" ? jump.n : 0}`} scope="library" modules={lib} initialModule={jump?.scope === "library" ? jump.module : null} T={T} onRowsChange={(rows, label) => setExportRows({ rows, label })} />
        )}
        {tab === "transaction" && (
          <DocumentBrowser key={`trx-${jump?.scope === "transaction" ? jump.n : 0}`} scope="transaction" modules={trx} initialModule={jump?.scope === "transaction" ? jump.module : null} T={T} onRowsChange={(rows, label) => setExportRows({ rows, label })} />
        )}

        <div style={{ marginTop: 16, fontSize: 11, color: T.muted, textAlign: "center" }}>
          Document Management · Hospital Tunku Azizah · Last updated: 30 Nov 2026
        </div>
      </div>
    </div>
  );
}

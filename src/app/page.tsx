"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type FormationRow = {
  id: number;
  kode: string;
  instansi: string;
  unitKerja: string;
  jabatan: string;
  kualifikasi: string;
  jenisFormasi: string;
  kebutuhan: number;
  pendaftar: number;
  verifMs: number;
  lokasi: string;
  tahun: number;
  sumber: string;
  updatedAt: string;
  rasio: number;
  persaingan: string;
  peluangPersen: number;
  keramaian: string;
};

type Stats = {
  totalFormasi: number;
  totalKebutuhan: number;
  totalPendaftar: number;
  avgRasio: number;
  perJurusan: { kualifikasi: string; formasi: number; kebutuhan: number; pendaftar: number; rasio: number }[];
  tersepi?: FormationRow;
  teramai?: FormationRow;
  distribusi: Record<string, number>;
  lastUpdated: string;
  serverTime: string;
  refreshCount: number;
  refreshDelta: number;
};

type Theme = "light" | "dark" | "system";

const JURUSAN = [
  "Semua",
  "S-1 Pendidikan Matematika",
  "S-1 Teknik Sipil",
  "S-1 Manajemen",
  "S-1 Ekonomi",
  "S-1 Administrasi Bisnis",
  "D-III Manajemen",
  "D-III Analis Kimia",
];

const JURUSAN_SHORT: Record<string, string> = {
  "S-1 Pendidikan Matematika": "Pend. Matematika",
  "S-1 Teknik Sipil": "Teknik Sipil",
  "S-1 Manajemen": "Manajemen",
  "S-1 Ekonomi": "Ekonomi",
  "S-1 Administrasi Bisnis": "Adm. Bisnis",
  "D-III Manajemen": "D-III Manajemen",
  "D-III Analis Kimia": "Analis Kimia",
};

const JURUSAN_STYLE: Record<string, string> = {
  "S-1 Pendidikan Matematika": "bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-800",
  "S-1 Teknik Sipil": "bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:ring-orange-800",
  "S-1 Manajemen": "bg-violet-100 text-violet-800 ring-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:ring-violet-800",
  "S-1 Ekonomi": "bg-sky-100 text-sky-800 ring-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-800",
  "S-1 Administrasi Bisnis": "bg-pink-100 text-pink-800 ring-pink-200 dark:bg-pink-950 dark:text-pink-200 dark:ring-pink-800",
  "D-III Manajemen": "bg-teal-100 text-teal-800 ring-teal-200 dark:bg-teal-950 dark:text-teal-200 dark:ring-teal-800",
  "D-III Analis Kimia": "bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800",
};

const KERAMAIAN_STYLE: Record<string, string> = {
  Sepi: "bg-emerald-500",
  Sedang: "bg-amber-400",
  Ramai: "bg-orange-500",
  "Sangat Ramai": "bg-rose-600",
};

const KERAMAIAN_BADGE: Record<string, string> = {
  Sepi: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800",
  Sedang: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800",
  Ramai: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:ring-orange-800",
  "Sangat Ramai": "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800",
};

const SUMBER_SSCASN = "https://sscasn.bkn.go.id/daftar-formasi/";

// Tautan sumber yang merujuk ke halaman Daftar Formasi SSCASN
// seperti di screenshot (sscasn.bkn.go.id/daftar-formasi/).
// Di halaman itu pilih: CPNS → instansi → jabatan untuk melihat
// kebutuhan, gaji, lokasi, kualifikasi & deskripsi resmi.
function sscasnUrl() {
  return SUMBER_SSCASN;
}

// Estimasi gaji ala kartu SSCASN (golongan + tunjangan kinerja daerah).
function gajiEstimasi(kualifikasi: string, jabatan: string): string {
  if (kualifikasi.includes("Analis Kimia")) return "Rp 5.910.400 – Rp 8.210.700";
  if (jabatan.toLowerCase().includes("guru")) return "Rp 6.320.500 – Rp 8.875.300";
  if (jabatan.toLowerCase().includes("pengadaan") || jabatan.toLowerCase().includes("keuangan") || jabatan.toLowerCase().includes("auditor") || jabatan.toLowerCase().includes("perbendaharaan")) return "Rp 6.791.100 – Rp 9.414.528";
  if (kualifikasi.includes("Teknik Sipil")) return "Rp 6.450.800 – Rp 9.020.400";
  return "Rp 6.320.500 – Rp 8.875.300";
}

// Deskripsi pekerjaan ala SSCASN per rumpun jabatan.
function deskripsiPekerjaan(jabatan: string, kualifikasi: string): string {
  const j = jabatan.toLowerCase();
  if (j.includes("guru")) return "Merencanakan, melaksanakan, menilai, membimbing dan mengevaluasi pembelajaran matematika pada satuan pendidikan menengah sesuai kurikulum yang berlaku.";
  if (j.includes("laboratorium") || kualifikasi.includes("Analis Kimia")) return "Melaksanakan pengujian sampel kimia, kalibrasi peralatan laboratorium, validasi metode analisis serta pencatatan dan pelaporan hasil uji laboratorium kesehatan/lingkungan.";
  if (j.includes("jalan") || j.includes("jembatan") || j.includes("bangunan") || j.includes("konstruksi") || j.includes("tata ruang") || j.includes("air minum") || kualifikasi.includes("Teknik Sipil")) return "Merencanakan, mengawasi dan mengevaluasi pembangunan, pemeliharaan dan pengawasan teknis infrastruktur jalan, jembatan, gedung dan penyehatan lingkungan sesuai standar bina konstruksi.";
  if (j.includes("pengadaan")) return "Melaksanakan perencanaan, persiapan, pemilihan penyedia, pengelolaan kontrak dan evaluasi pengadaan barang/jasa pemerintah sesuai peraturan LKPP.";
  if (j.includes("keuangan") || j.includes("auditor")) return "Melaksanakan analisis, verifikasi, penatausahaan dan pemeriksaan pengelolaan keuangan daerah serta penyusunan laporan akuntabilitas.";
  if (j.includes("perencana")) return "Menyiapkan bahan perencanaan pembangunan daerah, melakukan analisis kebijakan, monitoring dan evaluasi program sesuai dokumen RPJMD/RKPD.";
  if (j.includes("sdm") || j.includes("kebijakan") || j.includes("analis")) return "Melaksanakan kajian dan analisis kebijakan, penataan SDM aparatur serta penyusunan rekomendasi peningkatan kinerja organisasi perangkat daerah.";
  if (j.includes("pengelola")) return "Melaksanakan pengelolaan administrasi keuangan/kepegawaian, penatausahaan dokumen, verifikasi berkas serta penyusunan laporan unit kerja.";
  return "Melaksanakan tugas kedinasan sesuai jabatan, menyusun laporan berkala serta berkoordinasi dengan unit kerja terkait.";
}

function DotRating({ keramaian }: { keramaian: string }) {
  const filled = keramaian === "Sepi" ? 1 : keramaian === "Sedang" ? 3 : keramaian === "Ramai" ? 4 : 5;
  const color =
    keramaian === "Sepi"
      ? "bg-emerald-500"
      : keramaian === "Sedang"
        ? "bg-amber-400"
        : keramaian === "Ramai"
          ? "bg-orange-500"
          : "bg-rose-600";
  return (
    <span className="inline-flex items-center gap-1" title={keramaian} aria-label={keramaian}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${i < filled ? color : "bg-slate-200 dark:bg-slate-700"}`} />
      ))}
    </span>
  );
}

function fmt(n: number) {
  return new Intl.NumberFormat("id-ID").format(n);
}

function fmtTime(iso?: string) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "-";
  }
}

export default function Page() {
  const [data, setData] = useState<FormationRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [kualifikasi, setKualifikasi] = useState("Semua");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [sort, setSort] = useState("pendaftar_asc");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [intervalSec] = useState(15);
  const [countdown, setCountdown] = useState(15);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);
  const [selected, setSelected] = useState<FormationRow | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [origin, setOrigin] = useState("");
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState<Theme>("system");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // ── theme: light / dark / system ──
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pcl-theme") as Theme | null;
      if (saved === "light" || saved === "dark" || saved === "system") setTheme(saved);
    } catch { /* abaikan */ }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle("dark", dark);
      try {
        localStorage.setItem("pcl-theme", theme);
      } catch { /* abaikan */ }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const [flashIds, setFlashIds] = useState<Set<number>>(new Set());
  const prevPendaftar = useRef<Map<number, number>>(new Map());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams({
          q: qDebounced,
          kualifikasi,
          instansi: "Semua",
          keramaian: "Semua",
          sort,
        });
        const [fRes, sRes] = await Promise.all([
          fetch(`/api/formations?${params.toString()}`, { cache: "no-store" }),
          fetch(`/api/stats`, { cache: "no-store" }),
        ]);
        const fJson = await fRes.json();
        const sJson = await sRes.json();
        if (fJson.ok) {
          const rows: FormationRow[] = fJson.data;
          // detect changed rows for flash
          const changed = new Set<number>();
          for (const r of rows) {
            const prev = prevPendaftar.current.get(r.id);
            if (prev !== undefined && prev !== r.pendaftar) changed.add(r.id);
            prevPendaftar.current.set(r.id, r.pendaftar);
          }
          if (changed.size > 0) {
            setFlashIds(changed);
            setTimeout(() => setFlashIds(new Set()), 1800);
          }
          setData(rows);
          setLastUpdated(fJson.lastUpdated);
        }
        if (sJson.ok) setStats(sJson);
      } catch {
        if (!silent) showToast("Gagal memuat data. Periksa koneksi lalu refresh manual.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [qDebounced, kualifikasi, sort, showToast]
  );

  const doRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/formations/refresh", { method: "POST" });
      const j = await res.json();
      await loadData(true);
      setCountdown(intervalSec);
      if (j.ok) {
        setLastUpdated(j.lastUpdated);
        showToast(j.deltaTotal > 0 ? `🔴 LIVE • ${j.message} • total ${fmt(j.totalPendaftar)} pendaftar` : "🔴 LIVE • Data dicek ulang, belum ada pendaftar baru");
      }
    } catch {
      showToast("Refresh gagal. Coba lagi.");
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, loadData, intervalSec, showToast]);

  // initial load
  useEffect(() => {
    loadData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // reload on filter change
  useEffect(() => {
    loadData(true);
  }, [loadData]);

  // clock + countdown
  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date());
      setCountdown((c) => {
        if (!autoRefresh) return intervalSec;
        if (c <= 1) {
          doRefresh();
          return intervalSec;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [autoRefresh, intervalSec, doRefresh]);

  useEffect(() => {
    setCountdown(intervalSec);
  }, [intervalSec]);

  const exportUrl = useMemo(() => {
    const p = new URLSearchParams({ format: "csv", kualifikasi });
    return `/api/export?${p.toString()}`;
  }, [kualifikasi]);

  const importFormula = useMemo(() => {
    if (typeof window === "undefined") return "";
    const base = window.location.origin;
    const p = new URLSearchParams({ format: "csv", kualifikasi });
    return `=IMPORTDATA("${base}/api/export?${p.toString()}")`;
  }, [kualifikasi]);

  const copyFormula = async () => {
    try {
      await navigator.clipboard.writeText(importFormula);
      showToast("Rumus IMPORTDATA tersalin! Tempel di sel A1 Google Sheets kamu.");
    } catch {
      showToast("Gagal menyalin rumus.");
    }
  };

  // ── Tambah jurusan + formasi ──
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fJur, setFJur] = useState("");
  const [fJab, setFJab] = useState("");
  const [fIns, setFIns] = useState("");
  const [fUnit, setFUnit] = useState("");
  const [fLok, setFLok] = useState("");
  const [fButuh, setFButuh] = useState("1");
  const [fDaftar, setFDaftar] = useState("0");

  const instansiSaran = useMemo(() => Array.from(new Set(data.map((d) => d.instansi))).sort(), [data]);

  const submitAdd = async (stay: boolean) => {
    if (saving) return;
    if (fJur.trim().length < 3) return showToast("Isi nama jurusan dulu (min. 3 huruf).");
    if (fJab.trim().length < 3) return showToast("Isi nama jabatan dulu.");
    if (fIns.trim().length < 3) return showToast("Isi instansi dulu.");
    if (fLok.trim().length < 2) return showToast("Isi lokasi penempatan.");
    setSaving(true);
    try {
      const res = await fetch("/api/formations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kualifikasi: fJur, jabatan: fJab, instansi: fIns, unitKerja: fUnit, lokasi: fLok, kebutuhan: fButuh, pendaftar: fDaftar }),
      });
      const j = await res.json();
      if (!j.ok) {
        showToast(j.error || "Gagal menyimpan.");
        return;
      }
      await loadData(true);
      showToast(`✅ Tersimpan! ${fJur.trim()} — ${fJab.trim()}`);
      setFJab("");
      setFIns("");
      setFUnit("");
      setFLok("");
      setFButuh("1");
      setFDaftar("0");
      if (!stay) {
        setShowAdd(false);
        setFJur("");
      }
    } catch {
      showToast("Gagal menyimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const deleteCustom = async (id: number) => {
    if (!window.confirm("Hapus formasi input ini? Data bawaan tidak bisa dihapus.")) return;
    try {
      const res = await fetch(`/api/formations?id=${id}`, { method: "DELETE" });
      const j = await res.json();
      if (!j.ok) {
        showToast(j.error || "Gagal menghapus.");
        return;
      }
      setSelected(null);
      await loadData(true);
      showToast("🗑 Formasi input dihapus.");
    } catch {
      showToast("Gagal menghapus.");
    }
  };

  // ── Panduan filter SSCASN otomatis: SSCASN memakai 4 dropdown
  // (bukan kolom ketik) sehingga tidak bisa diisi dari web lain.
  // Sebagai gantinya nilai tiap dropdown disiapkan + tombol salin,
  // tinggal pilih/cocokkan di sscasn.bkn.go.id/daftar-formasi/.
  const [sscasnGuide, setSscasnGuide] = useState<FormationRow | null>(null);

  const sscasnValues = (r: FormationRow) => ({
    jabatan: r.jabatan.toUpperCase(),
    lokasi: r.lokasi,
    jenis: r.jenisFormasi === "Umum" ? "UMUM" : r.jenisFormasi.toUpperCase(),
    pendidikan: r.kualifikasi.toUpperCase(),
  });

  const copySscasnField = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`📋 ${label} tersalin: ${value}`);
    } catch {
      showToast("Gagal menyalin. Browser memblokir clipboard.");
    }
  };

  const copySscasnAll = async (r: FormationRow) => {
    const v = sscasnValues(r);
    const text = `Nama Jabatan: ${v.jabatan}\nLokasi Formasi: ${v.lokasi}\nJenis Formasi: ${v.jenis}\nNama Pendidikan: ${v.pendidikan}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("📋 4 nilai filter SSCASN tersalin semua!");
    } catch {
      showToast("Gagal menyalin. Browser memblokir clipboard.");
    }
  };

  const themeBtn = (t: Theme, icon: string, label: string) => (
    <button
      key={t}
      onClick={() => setTheme(t)}
      title={label}
      aria-label={label}
      aria-pressed={theme === t}
      className={`px-2.5 py-1.5 text-xs font-extrabold transition ${theme === t ? "bg-white/25 text-white" : "text-slate-400 hover:text-white"}`}
    >
      <span className="mr-1">{icon}</span>
      <span className="hidden md:inline">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* ── TOP BAR ── */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-xl font-black">L</div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight sm:text-lg">PANTAU CPNS LAMPUNG</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide">
                  <span className="live-dot inline-block h-2 w-2 rounded-full bg-white" /> LIVE
                </span>
              </div>
              <p className="text-[11px] font-bold tracking-widest text-slate-400 sm:text-xs">SPREADSHEET REALTIME</p>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
            <div className="hidden rounded-lg bg-slate-900 px-3 py-1.5 ring-1 ring-slate-700 sm:block">
              <span className="text-slate-400">Jam server </span>
              <span className="tabular font-bold text-emerald-300">{now.toLocaleTimeString("id-ID")}</span>
            </div>
            <div className="rounded-lg bg-slate-900 px-3 py-1.5 ring-1 ring-slate-700">
              <span className="text-slate-400">Update </span>
              <span className="tabular font-bold text-amber-300">{fmtTime(lastUpdated)}</span>
            </div>
            <div className={`rounded-lg px-3 py-1.5 font-bold ring-1 ${autoRefresh ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40" : "bg-slate-800 text-slate-300 ring-slate-700"}`}>
              {autoRefresh ? `⟳ ${countdown}d` : "⏸ jeda"}
            </div>
            {/* mode gelap / terang / sistem */}
            <div className="flex items-center divide-x divide-white/10 overflow-hidden rounded-lg bg-slate-900 ring-1 ring-slate-700" role="group" aria-label="Mode tampilan">
              {themeBtn("light", "☀️", "Terang")}
              {themeBtn("dark", "🌙", "Gelap")}
              {themeBtn("system", isDark ? "🌒" : "🌔", "Sistem")}
            </div>
            <button
              onClick={doRefresh}
              disabled={refreshing}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {refreshing ? "⟳ Memuat…" : "⟳ Refresh"}
            </button>
            <button
              onClick={() => setShowShare(true)}
              className="rounded-lg bg-white/10 px-4 py-2 text-xs font-extrabold text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              🔗 Bagikan
            </button>
          </div>
        </div>
        {/* refresh progress */}
        <div className="h-0.5 w-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-1000"
            style={{ width: autoRefresh ? `${(countdown / intervalSec) * 100}%` : "0%" }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5">
        {/* ── JURUSAN (kartu bar kompak) ── */}
        <section className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-2 flex items-center gap-2 px-1">
            <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">🎓 Filter Jurusan</p>
            <button onClick={() => setShowAdd(true)} className="ml-auto rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-500 active:scale-95">＋ Tambah Jurusan</button>
          </div>
          {stats ? (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
              <button key="Semua" onClick={() => setKualifikasi("Semua")} className={`rounded-xl bg-slate-50 p-2 text-left ring-1 transition hover:shadow dark:bg-slate-800 ${kualifikasi === "Semua" ? "ring-2 ring-slate-950 dark:ring-emerald-400" : "ring-slate-200 dark:ring-slate-700"}`}>
                <p className="truncate text-[11px] font-extrabold text-slate-700 dark:text-slate-200">📑 Semua</p>
                <p className="tabular mt-0.5 text-base font-black dark:text-white">1 : {stats.avgRasio}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" style={{ width: `${Math.min(100, (stats.avgRasio / 120) * 100)}%` }} />
                </div>
                <p className="tabular mt-1 text-[10px] text-slate-500 dark:text-slate-400">{fmt(stats.totalPendaftar)} • {stats.totalFormasi} formasi</p>
              </button>
              {stats.perJurusan.map((p) => (
                <button key={p.kualifikasi} onClick={() => setKualifikasi(p.kualifikasi)} className={`rounded-xl bg-slate-50 p-2 text-left ring-1 transition hover:shadow dark:bg-slate-800 ${kualifikasi === p.kualifikasi ? "ring-2 ring-slate-950 dark:ring-emerald-400" : "ring-slate-200 dark:ring-slate-700"}`}>
                  <p className="truncate text-[11px] font-extrabold text-slate-700 dark:text-slate-200">🎓 {JURUSAN_SHORT[p.kualifikasi] ?? p.kualifikasi}</p>
                  <p className="tabular mt-0.5 text-base font-black dark:text-white">1 : {p.rasio}</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" style={{ width: `${Math.min(100, (p.rasio / 120) * 100)}%` }} />
                  </div>
                  <p className="tabular mt-1 text-[10px] text-slate-500 dark:text-slate-400">{fmt(p.pendaftar)} • {p.formasi} formasi</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          )}
        </section>

        {/* ── FILTER (simpel) ── */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="grid gap-2 sm:grid-cols-[1fr_170px]">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="🔍 Cari instansi / jabatan / lokasi…  (cth: Bandar Lampung, Guru, PUPR)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-emerald-950"
            />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-slate-950 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none dark:border-slate-700 dark:bg-slate-800">
              <option value="pendaftar_asc">⬆ SEPI dulu</option>
              <option value="pendaftar_desc">⬇ RAMAI dulu</option>
              <option value="peluang_desc">🍀 Peluang terbesar</option>
            </select>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
              <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} className="h-3.5 w-3.5 accent-emerald-500" />
              Auto {autoRefresh ? "ON" : "OFF"}
            </label>
            <span className="tabular ml-auto text-xs text-slate-500 dark:text-slate-400"><b className="text-slate-900 dark:text-slate-100">{data.length}</b> formasi • {autoRefresh ? `${countdown}d` : "jeda"}</span>
          </div>
        </section>

        {/* ── SPREADSHEET TABLE ── */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-rose-400" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-emerald-400" />
            </div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">📗 formasi-cpns-lampung-realtime — klik baris untuk analisis peluang</p>
            <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200 sm:inline-flex dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-rose-600" /> {loading || refreshing ? "menyinkronkan…" : "tersinkron"}
            </span>
          </div>

          {loading && data.length === 0 ? (
            <div className="space-y-2 p-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-4xl">📭</p>
              <p className="mt-2 font-extrabold dark:text-white">Tidak ada formasi cocok</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Coba longgarkan filter pencarian.</p>
            </div>
          ) : (
            <>
              {/* ── MOBILE: kartu vertikal, semua info terlihat tanpa scroll ── */}
              <div className="space-y-2 p-3 md:hidden">
                {data.map((r, i) => (
                  <article
                    key={r.id}
                    onClick={() => setSelected(r)}
                    className={`cursor-pointer rounded-2xl p-3 ring-1 transition active:scale-[0.99] ${flashIds.has(r.id) ? "row-flash ring-emerald-300" : "ring-slate-200 dark:ring-slate-700"} ${i % 2 ? "bg-slate-50 dark:bg-slate-800/60" : "bg-white dark:bg-slate-900"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`tabular grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-black ${i < 3 ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}>{i + 1}</span>
                      <p className="min-w-0 flex-1 truncate text-[13px] font-extrabold text-slate-900 dark:text-slate-100">{r.jabatan}</p>
                      <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${KERAMAIAN_BADGE[r.keramaian]}`}>{r.keramaian === "Sepi" ? "🟢 Sepi" : r.keramaian === "Sedang" ? "🟡 Sedang" : r.keramaian === "Ramai" ? "🟠 Ramai" : "🔴 S.Ramai"}</span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">{r.instansi} • {r.unitKerja}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${JURUSAN_STYLE[r.kualifikasi] ?? ""}`}>{JURUSAN_SHORT[r.kualifikasi] ?? r.kualifikasi}</span>
                      <span className="tabular rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">{r.kode}</span>
                      <span className="tabular ml-auto text-[11px] font-black text-emerald-700 dark:text-emerald-300">🍀 {r.peluangPersen}%</span>
                    </div>
                    <div className="tabular mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100/70 p-2 text-center dark:bg-slate-800">
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Kursi</p>
                        <p className="text-sm font-black dark:text-white">{r.kebutuhan}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Pendaftar</p>
                        <p className="text-sm font-black dark:text-white">{fmt(r.pendaftar)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Saing</p>
                        <p className="text-sm font-black dark:text-white">1:{r.rasio}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <DotRating keramaian={r.keramaian} />
                      <span className="tabular text-[10px] text-slate-400">{r.persaingan}/kursi</span>
                      <span className="ml-auto truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">📍 {r.lokasi}</span>
                    </div>
                  </article>
                ))}
              </div>

              {/* ── DESKTOP: tabel ramping ── */}
              <div className="sheet-scroll hidden overflow-x-auto md:block">
                <table className="sheet-table w-full min-w-[960px] border-collapse text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-slate-950 text-[11px] uppercase tracking-wide text-slate-200">
                    <tr>
                      <th className="w-10 px-2 py-3 text-center">#</th>
                      <th className="px-2 py-3">Instansi / Unit Kerja</th>
                      <th className="px-2 py-3">Jabatan & Kode</th>
                      <th className="px-2 py-3">Kualifikasi</th>
                      <th className="px-2 py-3 text-center">Kursi</th>
                      <th className="px-2 py-3 text-center">Pendaftar</th>
                      <th className="w-[118px] px-2 py-3">Saing</th>
                      <th className="px-2 py-3 text-center">Peluang</th>
                      <th className="px-2 py-3 text-center">Status</th>
                      <th className="px-2 py-3">Lokasi • Sumber Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((r, i) => (
                      <tr
                        key={r.id}
                        onClick={() => setSelected(r)}
                        className={`cursor-pointer transition hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 ${i % 2 ? "bg-slate-50/60 dark:bg-slate-800/40" : "bg-white dark:bg-slate-900"} ${flashIds.has(r.id) ? "row-flash" : ""}`}
                        title="Klik untuk analisis"
                      >
                        <td className="px-2 py-2.5 text-center">
                          <span className={`tabular inline-grid h-7 w-7 place-items-center rounded-lg text-xs font-black ${i < 3 ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}>{i + 1}</span>
                        </td>
                        <td className="px-2 py-2.5">
                          <p className="font-extrabold text-slate-900 dark:text-slate-100">{r.instansi}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{r.unitKerja}</p>
                        </td>
                        <td className="max-w-[240px] px-2 py-2.5">
                          <p className="font-semibold leading-snug text-slate-800 dark:text-slate-200">{r.jabatan}</p>
                          <p className="tabular mt-0.5 text-[11px] text-slate-400">{r.kode} • {r.jenisFormasi}</p>
                        </td>
                        <td className="px-2 py-2.5">
                          <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ring-1 ${JURUSAN_STYLE[r.kualifikasi] ?? "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"}`}>{r.kualifikasi}</span>
                        </td>
                        <td className="tabular px-2 py-2.5 text-center text-base font-black dark:text-white">{r.kebutuhan}</td>
                        <td className="px-2 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                          <span className="tabular text-base font-black text-slate-900 dark:text-white">{fmt(r.pendaftar)}</span>
                          <span className="tabular block text-[11px] text-slate-400">MS: {fmt(r.verifMs)}</span>
                          <button
                            onClick={() => setSscasnGuide(r)}
                            title="Cek otomatis di SSCASN"
                            className="mt-1 whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-800"
                          >
                            🔗 SSCASN
                          </button>
                        </td>
                        <td className="px-2 py-2.5">
                          <DotRating keramaian={r.keramaian} />
                          <span className="tabular mt-1 block whitespace-nowrap text-xs font-extrabold dark:text-slate-100">1 : {r.rasio}</span>
                        </td>
                        <td className="tabular px-2 py-2.5 text-center text-sm font-black text-emerald-700 dark:text-emerald-300">{r.peluangPersen}%</td>
                        <td className="px-2 py-2.5 text-center">
                          <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ring-1 ${KERAMAIAN_BADGE[r.keramaian]}`}>{r.keramaian === "Sepi" ? "🟢 Sepi" : r.keramaian === "Sedang" ? "🟡 Sedang" : r.keramaian === "Ramai" ? "🟠 Ramai" : "🔴 S. Ramai"}</span>
                        </td>
                        <td className="px-2 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">📍 {r.lokasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            Urutan default = <b>paling sepi di atas</b> (peluang terbesar). Terakhir disinkronkan <b className="tabular">{fmtTime(lastUpdated)}</b> • Klik baris mana pun untuk strategi lolos • File CSV/TSV selalu berisi data terbaru saat diunduh.
          </div>
        </section>

        {/* ── tombol kecil Google Sheets di bawah tabel ── */}
        <div className="no-print flex justify-center">
          <button
            onClick={() => setShowGuide(true)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-100 text-[13px] dark:bg-emerald-950">📊</span>
            File realtime: hubungkan ke Google Sheets
            <span className="text-slate-400">›</span>
          </button>
        </div>

        {/* ── GUIDE ── */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <h3 className="font-black dark:text-white">📘 Cara baca tabel (strategi cepat)</h3>
          <ol className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li><b className="text-emerald-700 dark:text-emerald-300">1. Incar zona hijau “Sepi”.</b> Rasio ≤ 1:10 artinya tiap 10 orang berebut 1 kursi — jauh di atas rata-rata nasional 1:60+.</li>
            <li><b>2. D-III Analis Kimia paling longgar</b> di Labkesda Way Kanan & Lampung Barat — lokasi jauh = sepi peminat.</li>
            <li><b>3. S-1 Manajemen di Bandar Lampung paling berdarah</b> (1:114–1:171). Kalau ijazahmu Manajemen, lirik Pringsewu / TBB / Pesisir Barat.</li>
            <li><b>4. Teknik Sipil tersepi di Mesuji & Pesisir Barat</b> (cuma 2–5 pendaftar). Cocok untuk yang siap ditempatkan jauh.</li>
            <li><b>5. Nyalakan auto-refresh</b> saat masa pendaftaran — angka pendaftar bergerak tiap {intervalSec} detik.</li>
          </ol>
        </section>

        <footer className="rounded-2xl bg-white p-4 text-center text-[11px] leading-relaxed text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          Data pada halaman ini adalah simulasi edukatif berbasis pola pendaftaran BKN 2024 (bukan angka resmi SSCASN hari ini) untuk latihan strategi memilih formasi di Lampung. Selalu verifikasi ke pengumuman resmi instansi & SSCASN BKN sebelum mendaftar.
        </footer>
      </main>

      {/* ── DETAIL MODAL (ramping, gampang ditutup) ── */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="animate-slide-up relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} aria-label="Tutup" className="absolute right-2.5 top-2.5 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/50 text-xl font-black text-white backdrop-blur transition hover:bg-black/70 active:scale-95">✕</button>
            <div className="bg-slate-950 p-4 pr-16 text-white">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">{selected.kode} • #{data.findIndex((d) => d.id === selected.id) + 1}/{data.length}</p>
              <h3 className="mt-1 text-base font-black leading-snug">{selected.jabatan}</h3>
              <p className="text-xs text-slate-300">{selected.instansi} — {selected.unitKerja}</p>
            </div>
            <div className="space-y-2.5 p-4 text-sm">
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {[
                  { l: "Kursi", v: String(selected.kebutuhan) },
                  { l: "Pendaftar", v: fmt(selected.pendaftar) },
                  { l: "Saing", v: `1:${selected.rasio}` },
                ].map((c) => (
                  <div key={c.l} className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">{c.l}</p>
                    <p className="tabular text-lg font-black dark:text-white">{c.v}</p>
                  </div>
                ))}
              </div>
              <div className={`rounded-xl p-2.5 text-xs ring-1 ${KERAMAIAN_BADGE[selected.keramaian]}`}>
                {selected.keramaian === "Sepi" && <p><b>🎯 AMBIL.</b> Peluang {selected.peluangPersen}%. Cocok kalau siap ditempatkan di {selected.lokasi}.</p>}
                {selected.keramaian === "Sedang" && <p><b>🟡 Layak.</b> Peluang {selected.peluangPersen}%. Siapkan SKD ≥ 420.</p>}
                {selected.keramaian === "Ramai" && <p><b>🟠 Risiko tinggi.</b> Peluang {selected.peluangPersen}%. Hanya jika domisili {selected.lokasi}.</p>}
                {selected.keramaian === "Sangat Ramai" && <p><b>🔴 Hindari</b> kecuali nekat. {fmt(selected.pendaftar)} orang berebut {selected.kebutuhan} kursi.</p>}
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"><b>Kualifikasi</b><br />{selected.kualifikasi}</div>
                <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"><b>Lokasi</b><br />{selected.lokasi} • {selected.tahun}</div>
              </div>
              <div className="overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2 dark:bg-slate-800">
                  <p className="text-xs font-extrabold tracking-wide text-slate-700 dark:text-slate-200">📋 INFO ALA SSCASN</p>
                  <button onClick={() => setSscasnGuide(selected)} className="rounded-full bg-sky-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-sky-500">↗ Daftar Formasi</button>
                </div>
                <div className="grid grid-cols-2 gap-px bg-slate-200 text-xs dark:bg-slate-700">
                  <div className="bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Kebutuhan</p>
                    <p className="tabular font-black dark:text-white">{selected.kebutuhan} orang</p>
                  </div>
                  <div className="bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Jenis Formasi</p>
                    <p className="font-black dark:text-white">{selected.jenisFormasi}</p>
                  </div>
                  <div className="bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Rentang Usia</p>
                    <p className="tabular font-black dark:text-white">18 – 35 tahun</p>
                  </div>
                  <div className="bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Estimasi Gaji</p>
                    <p className="tabular font-black dark:text-white">{gajiEstimasi(selected.kualifikasi, selected.jabatan)}</p>
                  </div>
                </div>
                <div className="space-y-2 bg-white p-3 text-xs dark:bg-slate-900 dark:text-slate-200">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">📍 Lokasi Penempatan</p>
                    <p className="font-semibold">{selected.lokasi} — {selected.unitKerja}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">🎓 Kualifikasi Pendidikan</p>
                    <p className="font-semibold">{selected.kualifikasi}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">📝 Deskripsi Pekerjaan</p>
                    <p className="leading-relaxed text-slate-600 dark:text-slate-300">{deskripsiPekerjaan(selected.jabatan, selected.kualifikasi)}</p>
                  </div>
                  <div className="rounded-lg bg-sky-50 p-2.5 ring-1 ring-sky-200 dark:bg-sky-950/40 dark:ring-sky-800">
                    <p className="font-extrabold text-sky-800 dark:text-sky-200">🔗 Sumber data formasi ini</p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">Contoh tampilan di atas meniru kartu <b>sscasn.bkn.go.id/daftar-formasi/</b> seperti screenshot kamu. Angka pendaftar di web ini simulasi — cek angka resminya dengan 4 nilai filter yang sudah disiapkan otomatis.</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button onClick={() => setSscasnGuide(selected)} className="rounded-full bg-sky-600 px-3 py-1.5 font-extrabold text-white hover:bg-sky-500">⚡ Cek otomatis di SSCASN</button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="sticky bottom-0 -mx-4 -mb-4 flex gap-2 border-t border-slate-200 bg-white/95 p-3 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
                <button onClick={() => setSelected(null)} className="flex-1 rounded-xl bg-slate-950 py-3 text-sm font-extrabold text-white hover:bg-slate-800 active:scale-[0.98] dark:bg-slate-700 dark:hover:bg-slate-600">✕ Tutup</button>
                <a href={exportUrl} className="flex-1 rounded-xl bg-emerald-600 py-3 text-center text-sm font-extrabold text-white hover:bg-emerald-500">⬇ Unduh datanya</a>
              </div>
              {selected.sumber === "Input pengguna" && (
                <button onClick={() => deleteCustom(selected.id)} className="w-full rounded-xl py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">🗑 Hapus formasi ini (input pengguna)</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── SSCASN FILTER GUIDE MODAL (otomatis) ── */}
      {sscasnGuide && (() => {
        const v = sscasnValues(sscasnGuide);
        const rows: { label: string; value: string; hint: string }[] = [
          { label: "Nama Jabatan", value: v.jabatan, hint: "Pilih yang sama persis" },
          { label: "Lokasi Formasi", value: v.lokasi, hint: "Pilih yang mengandung kata ini" },
          { label: "Jenis Formasi", value: v.jenis, hint: "" },
          { label: "Nama Pendidikan", value: v.pendidikan, hint: "Pilih yang sama persis" },
        ];
        return (
          <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setSscasnGuide(null)}>
            <div className="animate-slide-up w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-black dark:text-white">⚡ Cek otomatis di SSCASN</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Untuk <b className="text-slate-800 dark:text-slate-100">{sscasnGuide.jabatan} — {sscasnGuide.instansi}</b>.
                Filter SSCASN berupa <b>dropdown</b>, jadi tidak bisa diisi dari web lain — tapi 4 nilainya sudah disiapkan, tinggal pilih:
              </p>
              <div className="mt-3 space-y-2">
                {rows.map((f) => (
                  <div key={f.label} className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{f.label}{f.hint ? ` • ${f.hint}` : ""}</p>
                      <p className="tabular truncate text-sm font-extrabold dark:text-white" title={f.value}>{f.value}</p>
                    </div>
                    <button onClick={() => copySscasnField(f.label, f.value)} className="shrink-0 rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600">📋 Salin</button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => copySscasnAll(sscasnGuide)} className="flex-1 rounded-xl bg-slate-200 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">📋 Salin semua</button>
                <a href={sscasnUrl()} target="_blank" rel="noreferrer" className="flex-1 rounded-xl bg-sky-600 py-2.5 text-center text-sm font-extrabold text-white hover:bg-sky-500">↗ Buka SSCASN</a>
              </div>
              <button onClick={() => setSscasnGuide(null)} className="mt-2 w-full rounded-xl bg-slate-100 py-2.5 text-sm font-extrabold text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400">Tutup</button>
            </div>
          </div>
        );
      })()}

      {/* ── TAMBAH JURUSAN MODAL ── */}
      {showAdd && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="animate-slide-up w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black dark:text-white">＋ Tambah Jurusan & Formasi</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Langsung tersimpan permanen + muncul sebagai kartu jurusan & baris tabel baru.</p>
            <div className="mt-3 space-y-2.5 text-sm">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Jurusan / Kualifikasi *</label>
                <input value={fJur} onChange={(e) => setFJur(e.target.value)} placeholder="cth: S-1 Ilmu Hukum" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Jabatan *</label>
                <input value={fJab} onChange={(e) => setFJab(e.target.value)} placeholder="cth: Analis Hukum Ahli Pertama" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Instansi *</label>
                <input value={fIns} onChange={(e) => setFIns(e.target.value)} placeholder="cth: Pemkab Way Kanan" list="saran-instansi" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                <datalist id="saran-instansi">
                  {instansiSaran.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Unit Kerja</label>
                <input value={fUnit} onChange={(e) => setFUnit(e.target.value)} placeholder="cth: Bagian Hukum Setda (opsional)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Lokasi Penempatan *</label>
                <input value={fLok} onChange={(e) => setFLok(e.target.value)} placeholder="cth: Blambangan Umpu" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Kursi</label>
                  <input value={fButuh} onChange={(e) => setFButuh(e.target.value)} type="number" min={1} inputMode="numeric" className="tabular w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">Pendaftar</label>
                  <input value={fDaftar} onChange={(e) => setFDaftar(e.target.value)} type="number" min={0} inputMode="numeric" className="tabular w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => submitAdd(false)} disabled={saving} className="rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-500 disabled:opacity-60">{saving ? "Menyimpan…" : "💾 Simpan"}</button>
              <button onClick={() => submitAdd(true)} disabled={saving} className="rounded-xl bg-slate-950 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-700 dark:hover:bg-slate-600">{saving ? "…" : "💾＋ Tambah lagi"}</button>
            </div>
            <button onClick={() => setShowAdd(false)} className="mt-2 w-full rounded-xl bg-slate-100 py-2.5 text-sm font-extrabold text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400">Batal</button>
          </div>
        </div>
      )}

      {/* ── SHEETS GUIDE MODAL ── */}
      {showGuide && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setShowGuide(false)}>
          <div className="animate-slide-up w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black dark:text-white">📊 Jadikan file Google Sheets yang refresh sendiri</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tabel ini adalah <b>file hidup</b> — rumus di bawah selalu menarik data terbaru dari server.</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
              <li>Buka <b>sheets.google.com</b> → Spreadsheet baru.</li>
              <li>Klik sel <b>A1</b>, tempel rumus di bawah, Enter.</li>
              <li>Data {data.length} formasi mengalir otomatis & terurut sepi → ramai.</li>
              <li>Atur refresh: File → Setelan → Penghitungan → <i>Ulangi tiap jam</i>.</li>
              <li>Setiap unduh CSV dari tombol hijau juga selalu versi terbaru.</li>
            </ol>
            <div className="mt-3 rounded-xl bg-slate-950 p-3 font-mono text-[11px] break-all text-amber-200">{importFormula}</div>
            <div className="mt-3 flex gap-2">
              <button onClick={copyFormula} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-500">📋 Salin rumus</button>
              <button onClick={() => setShowGuide(false)} className="flex-1 rounded-xl bg-slate-200 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* ── SHARE / QR MODAL ── */}
      {showShare && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setShowShare(false)}>
          <div className="animate-slide-up w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black dark:text-white">🔗 Buka dari HP / perangkat lain</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Scan QR ini dari kamera HP, atau kirim link-nya via WhatsApp.</p>
            {origin ? (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(origin)}`}
                alt="QR code tautan web"
                width={220}
                height={220}
                className="mx-auto mt-4 rounded-2xl bg-white p-2 ring-1 ring-slate-200 dark:ring-slate-700"
              />
            ) : (
              <div className="mx-auto mt-4 grid h-[220px] w-[220px] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-400 dark:bg-slate-800">Memuat QR…</div>
            )}
            <p className="mt-3 break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-xs text-amber-200">{origin || "…"}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(origin);
                    showToast("🔗 Link tersalin! Tempel di browser HP / grup WA.");
                  } catch {
                    showToast("Gagal menyalin link.");
                  }
                }}
                className="rounded-xl bg-slate-950 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                📋 Salin link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Pantau CPNS Lampung (realtime, sepi→ramai): ${origin}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-extrabold text-white hover:bg-emerald-500"
              >
                💬 Kirim via WA
              </a>
            </div>
            <button onClick={() => setShowShare(false)} className="mt-2 w-full rounded-xl bg-slate-200 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">Tutup</button>
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
      {toast && (
        <div className="toast-in fixed bottom-5 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl bg-slate-950 px-4 py-3 text-center text-sm font-bold text-white shadow-2xl ring-1 ring-white/15">
          {toast}
        </div>
      )}
    </div>
  );
}

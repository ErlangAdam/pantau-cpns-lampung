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

// Link pengumuman resmi per instansi — sumber data formasi.
// Data di web ini adalah simulasi pola BKN 2024, tautan di bawah
// mengarah ke kanal pengumuman resmi tempat angka resmi diverifikasi.
const SUMBER_PENGUMUMAN: Record<string, string> = {
  "Pemprov Lampung": "https://lampungprov.go.id",
  "Pemkot Bandar Lampung": "https://bandarlampungkota.go.id",
  "Pemkot Metro": "https://metrokota.go.id",
  "Pemkab Lampung Selatan": "https://lampungselatankab.go.id",
  "Pemkab Lampung Tengah": "https://lampungtengahkab.go.id",
  "Pemkab Lampung Utara": "https://lampungutarakab.go.id",
  "Pemkab Lampung Timur": "https://lampungtimurkab.go.id",
  "Pemkab Lampung Barat": "https://lampungbaratkab.go.id",
  "Pemkab Tanggamus": "https://tanggamuskab.go.id",
  "Pemkab Way Kanan": "https://waykanankab.go.id",
  "Pemkab Pesawaran": "https://pesawarankab.go.id",
  "Pemkab Pringsewu": "https://pringsewukab.go.id",
  "Pemkab Mesuji": "https://mesujikab.go.id",
  "Pemkab Tulang Bawang": "https://tulangbawangkab.go.id",
  "Pemkab Tulang Bawang Barat": "https://tulangbawangbaratkab.go.id",
  "Pemkab Pesisir Barat": "https://pesisirbaratkab.go.id",
};

function sumberUrl(instansi: string) {
  return SUMBER_PENGUMUMAN[instansi] ?? SUMBER_SSCASN;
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
  const [instansiList, setInstansiList] = useState<string[]>([]);
  const [kualifikasi, setKualifikasi] = useState("Semua");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [instansi, setInstansi] = useState("Semua");
  const [keramaian, setKeramaian] = useState("Semua");
  const [sort, setSort] = useState("pendaftar_asc");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [intervalSec, setIntervalSec] = useState(15);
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
          instansi,
          keramaian,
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
          setInstansiList(fJson.instansiList ?? []);
          setLastUpdated(fJson.lastUpdated);
        }
        if (sJson.ok) setStats(sJson);
      } catch {
        if (!silent) showToast("Gagal memuat data. Periksa koneksi lalu refresh manual.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [qDebounced, kualifikasi, instansi, keramaian, sort, showToast]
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

  const counts = useMemo(() => {
    const m: Record<string, number> = { Semua: stats?.totalFormasi ?? 0 };
    for (const p of stats?.perJurusan ?? []) m[p.kualifikasi] = p.formasi;
    return m;
  }, [stats]);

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
              <p className="text-[11px] text-slate-400 sm:text-xs">Spreadsheet realtime • Sepi → Ramai • 5 jurusan • Se-Provinsi Lampung</p>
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
        {/* ── HERO + STATS ── */}
        <section className="animate-slide-up overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 text-white shadow-xl ring-1 ring-slate-800 sm:p-7 dark:ring-slate-700">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-[260px] flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">Formasi CPNS Lampung • Tahun 2024 • Pola BKN</p>
              <h2 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">
                Dari yang <span className="text-emerald-300">paling sepi</span> sampai <span className="text-rose-300">paling ramai.</span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Tabel di bawah sudah <b>urut otomatis dari pendaftar paling sedikit</b> untuk 5 jurusan: <b>S-1 Pendidikan Matematika</b>, <b>S-1 Teknik Sipil</b>, <b>S-1 Manajemen</b>, <b>S-1 Manajemen Bisnis Syariah</b>, dan <b>D-III Analis Kimia</b>. Data me-refresh sendiri tiap {intervalSec} detik — seperti Google Sheets yang hidup.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                  <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} className="h-3.5 w-3.5 accent-emerald-400" />
                  Auto-refresh {autoRefresh ? "ON" : "OFF"}
                </label>
                {[10, 15, 30, 60].map((s) => (
                  <button
                    key={s}
                    onClick={() => setIntervalSec(s)}
                    className={`rounded-full px-3 py-1.5 font-bold ring-1 ${intervalSec === s ? "bg-emerald-400 text-slate-950 ring-emerald-300" : "bg-white/10 text-slate-200 ring-white/15 hover:bg-white/20"}`}
                  >
                    {s}d
                  </button>
                ))}
              </div>
            </div>
            {stats && (
              <div className="grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  { l: "Total Formasi", v: fmt(stats.totalFormasi), s: "titik" },
                  { l: "Total Kebutuhan", v: fmt(stats.totalKebutuhan), s: "kursi" },
                  { l: "Total Pendaftar", v: fmt(stats.totalPendaftar), s: "submit" },
                  { l: "Rata2 Persaingan", v: `1 : ${stats.avgRasio}`, s: "per kursi" },
                  { l: "Refresh ke", v: fmt(stats.refreshCount), s: `+${fmt(stats.refreshDelta)} masuk` },
                  { l: "Cakupan", v: "15+", s: "kab/kota" },
                ].map((c) => (
                  <div key={c.l} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">{c.l}</p>
                    <p className="tabular text-xl font-black text-white">{c.v}</p>
                    <p className="text-[11px] text-slate-400">{c.s}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* extrem cards */}
          {stats?.tersepi && stats?.teramai && (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-400/10 p-3 ring-1 ring-emerald-400/30">
                <span className="text-2xl">🎯</span>
                <div className="text-xs">
                  <p className="font-extrabold uppercase tracking-wide text-emerald-300">Peluang emas • Paling sepi</p>
                  <p className="mt-0.5 font-bold text-white">{stats.tersepi.jabatan} — {stats.tersepi.instansi}</p>
                  <p className="tabular text-slate-300">{stats.tersepi.pendaftar} pendaftar • {stats.tersepi.kebutuhan} kursi • {stats.tersepi.persaingan}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-rose-500/10 p-3 ring-1 ring-rose-400/30">
                <span className="text-2xl">🔥</span>
                <div className="text-xs">
                  <p className="font-extrabold uppercase tracking-wide text-rose-300">Paling ramai • Hindari jika cari aman</p>
                  <p className="mt-0.5 font-bold text-white">{stats.teramai.jabatan} — {stats.teramai.instansi}</p>
                  <p className="tabular text-slate-300">{stats.teramai.pendaftar} pendaftar • {stats.teramai.kebutuhan} kursi • {stats.teramai.persaingan}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── JURUSAN TABS ── */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {JURUSAN.map((j) => (
              <button
                key={j}
                onClick={() => setKualifikasi(j)}
                className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-extrabold ring-1 transition sm:text-sm ${kualifikasi === j ? "bg-slate-950 text-white ring-slate-950 shadow dark:bg-emerald-400 dark:text-slate-950 dark:ring-emerald-300" : "bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"}`}
              >
                {j === "Semua" ? "📑 Semua Jurusan" : `🎓 ${JURUSAN_SHORT[j]}`}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] tabular ${kualifikasi === j ? "bg-white/20" : "bg-slate-200 dark:bg-slate-700"}`}>{counts[j] ?? 0}</span>
              </button>
            ))}
          </div>

          {/* per jurusan bars */}
          {stats && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {stats.perJurusan.map((p) => (
                <button key={p.kualifikasi} onClick={() => setKualifikasi(p.kualifikasi)} className={`rounded-xl bg-slate-50 p-3 text-left ring-1 transition hover:shadow dark:bg-slate-800 ${kualifikasi === p.kualifikasi ? "ring-2 ring-slate-950 dark:ring-emerald-400" : "ring-slate-200 dark:ring-slate-700"}`}>
                  <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">{JURUSAN_SHORT[p.kualifikasi] ?? p.kualifikasi}</p>
                  <p className="tabular mt-1 text-lg font-black dark:text-white">1 : {p.rasio} <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">rata-rata</span></p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" style={{ width: `${Math.min(100, (p.rasio / 120) * 100)}%` }} />
                  </div>
                  <p className="tabular mt-1 text-[11px] text-slate-500 dark:text-slate-400">{fmt(p.pendaftar)} pendaftar • {p.formasi} formasi</p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ── FILTER + EXPORT BAR ── */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="grid gap-2 lg:grid-cols-[1fr_170px_150px_170px]">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="🔍 Cari instansi / jabatan / unit kerja / lokasi…  (cth: Bandar Lampung, Guru, PUPR)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-emerald-950"
            />
            <select value={instansi} onChange={(e) => setInstansi(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <option value="Semua">🏛 Semua Instansi</option>
              {instansiList.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
            <select value={keramaian} onChange={(e) => setKeramaian(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <option value="Semua">📶 Semua tingkat</option>
              <option value="Sepi">🟢 Sepi (≤1:10)</option>
              <option value="Sedang">🟡 Sedang (1:11–40)</option>
              <option value="Ramai">🟠 Ramai (1:41–100)</option>
              <option value="Sangat Ramai">🔴 Sangat Ramai (&gt;1:100)</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-slate-950 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none dark:border-slate-700 dark:bg-slate-800">
              <option value="pendaftar_asc">⬆ Paling SEPI dulu (default)</option>
              <option value="pendaftar_desc">⬇ Paling RAMAI dulu</option>
              <option value="rasio_asc">🎯 Rasio terkecil dulu</option>
              <option value="rasio_desc">🔥 Rasio terbesar dulu</option>
              <option value="peluang_desc">🍀 Peluang terbesar dulu</option>
              <option value="kebutuhan_desc">💺 Kebutuhan terbanyak</option>
            </select>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="tabular text-xs text-slate-500 dark:text-slate-400">Menampilkan <b className="text-slate-900 dark:text-slate-100">{data.length}</b> formasi • {autoRefresh ? `refresh otomatis ${countdown}d` : "auto-refresh mati"}</span>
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

      {/* ── DETAIL MODAL ── */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="animate-slide-up w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700" onClick={(e) => e.stopPropagation()}>
            <div className="bg-slate-950 p-5 text-white">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">{selected.kode} • Peringkat #{data.findIndex((d) => d.id === selected.id) + 1} dari {data.length} (sepi → ramai)</p>
              <h3 className="mt-1 text-lg font-black leading-snug">{selected.jabatan}</h3>
              <p className="text-sm text-slate-300">{selected.instansi} — {selected.unitKerja}</p>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { l: "Kursi", v: String(selected.kebutuhan) },
                  { l: "Pendaftar", v: fmt(selected.pendaftar) },
                  { l: "Persaingan", v: `1:${selected.rasio}` },
                ].map((c) => (
                  <div key={c.l} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <p className="text-[11px] uppercase text-slate-500 dark:text-slate-400">{c.l}</p>
                    <p className="tabular text-xl font-black dark:text-white">{c.v}</p>
                  </div>
                ))}
              </div>
              <div className={`rounded-xl p-3 text-sm ring-1 ${KERAMAIAN_BADGE[selected.keramaian]}`}>
                {selected.keramaian === "Sepi" && <p><b>🎯 Rekomendasi: AMBIL.</b> Peluang lolos {selected.peluangPersen}%. Formasi sepi biasanya karena lokasi jauh — justru itu keunggulanmu kalau siap ditempatkan di {selected.lokasi}.</p>}
                {selected.keramaian === "Sedang" && <p><b>🟡 Layak diperjuangkan.</b> Peluang {selected.peluangPersen}%. Siapkan SKD ≥ 420 agar aman di perangkingan.</p>}
                {selected.keramaian === "Ramai" && <p><b>🟠 Risiko tinggi.</b> Peluang tinggal {selected.peluangPersen}%. Hanya ambil jika kamu domisili {selected.lokasi} / punya nilai TOEFL/SKD di atas rata-rata.</p>}
                {selected.keramaian === "Sangat Ramai" && <p><b>🔴 Sebaiknya hindari</b> kecuali nekat. {fmt(selected.pendaftar)} orang berebut {selected.kebutuhan} kursi ({selected.peluangPersen}% peluang). Cari alternatif sepi di jurusan sama.</p>}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"><b>Kualifikasi</b><br />{selected.kualifikasi}</div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"><b>Lokasi</b><br />{selected.lokasi} • {selected.tahun}</div>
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
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 rounded-xl bg-slate-950 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600">Tutup</button>
                <a href={exportUrl} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-extrabold text-white hover:bg-emerald-500">⬇ Unduh datanya</a>
              </div>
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

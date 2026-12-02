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

const JURUSAN = [
  "Semua",
  "S-1 Pendidikan Matematika",
  "S-1 Teknik Sipil",
  "S-1 Manajemen",
  "D-III Analis Kimia",
];

const JURUSAN_SHORT: Record<string, string> = {
  "S-1 Pendidikan Matematika": "Pend. Matematika",
  "S-1 Teknik Sipil": "Teknik Sipil",
  "S-1 Manajemen": "Manajemen",
  "D-III Analis Kimia": "Analis Kimia",
};

const JURUSAN_STYLE: Record<string, string> = {
  "S-1 Pendidikan Matematika": "bg-blue-100 text-blue-800 ring-blue-200",
  "S-1 Teknik Sipil": "bg-orange-100 text-orange-800 ring-orange-200",
  "S-1 Manajemen": "bg-violet-100 text-violet-800 ring-violet-200",
  "D-III Analis Kimia": "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const KERAMAIAN_STYLE: Record<string, string> = {
  Sepi: "bg-emerald-500",
  Sedang: "bg-amber-400",
  Ramai: "bg-orange-500",
  "Sangat Ramai": "bg-rose-600",
};

const KERAMAIAN_BADGE: Record<string, string> = {
  Sepi: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Sedang: "bg-amber-50 text-amber-700 ring-amber-200",
  Ramai: "bg-orange-50 text-orange-700 ring-orange-200",
  "Sangat Ramai": "bg-rose-50 text-rose-700 ring-rose-200",
};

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

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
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

  const copyTSV = async () => {
    const header = ["No", "Kode", "Instansi", "Unit Kerja", "Jabatan", "Kualifikasi", "Kebutuhan", "Pendaftar", "MS", "Persaingan", "Peluang%", "Keramaian", "Lokasi"];
    const lines = [header.join("\t")];
    data.forEach((r, i) => {
      lines.push([i + 1, r.kode, r.instansi, r.unitKerja, r.jabatan, r.kualifikasi, r.kebutuhan, r.pendaftar, r.verifMs, r.persaingan, r.peluangPersen, r.keramaian, r.lokasi].join("\t"));
    });
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast(`📋 ${data.length} baris tersalin (TSV). Tempel langsung ke Google Sheets / Excel!`);
    } catch {
      showToast("Gagal menyalin. Browser memblokir clipboard.");
    }
  };

  const copyFormula = async () => {
    try {
      await navigator.clipboard.writeText(importFormula);
      showToast("Rumus IMPORTDATA tersalin! Tempel di sel A1 Google Sheets kamu.");
    } catch {
      showToast("Gagal menyalin rumus.");
    }
  };

  const maxRasio = useMemo(() => Math.max(1, ...data.map((d) => d.rasio)), [data]);

  return (
    <div className="min-h-screen bg-slate-100">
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
              <p className="text-[11px] text-slate-400 sm:text-xs">Spreadsheet realtime • Sepi → Ramai • 4 jurusan • Se-Provinsi Lampung</p>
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
            <a
              href="/hosting-gratis"
              className="rounded-lg bg-amber-300 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-200"
            >
              🚀 Hosting Gratis
            </a>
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
        <section className="animate-slide-up overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 text-white shadow-xl ring-1 ring-slate-800 sm:p-7">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-[260px] flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">Formasi CPNS Lampung • Tahun 2024 • Pola BKN</p>
              <h2 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">
                Dari yang <span className="text-emerald-300">paling sepi</span> sampai <span className="text-rose-300">paling ramai.</span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Tabel di bawah sudah <b>urut otomatis dari pendaftar paling sedikit</b> untuk 4 jurusan: <b>S-1 Pendidikan Matematika</b>, <b>S-1 Teknik Sipil</b>, <b>S-1 Manajemen</b>, dan <b>D-III Analis Kimia</b>. Data me-refresh sendiri tiap {intervalSec} detik — seperti Google Sheets yang hidup.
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
                <button onClick={() => setShowGuide(true)} className="rounded-full bg-amber-300 px-3 py-1.5 font-extrabold text-slate-950 hover:bg-amber-200">
                  📊 Sambungkan ke Google Sheets
                </button>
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
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {JURUSAN.map((j) => (
              <button
                key={j}
                onClick={() => setKualifikasi(j)}
                className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-extrabold ring-1 transition sm:text-sm ${kualifikasi === j ? "bg-slate-950 text-white ring-slate-950 shadow" : "bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100"}`}
              >
                {j === "Semua" ? "📑 Semua Jurusan" : `🎓 ${JURUSAN_SHORT[j]}`}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] tabular ${kualifikasi === j ? "bg-white/20" : "bg-slate-200"}`}>{counts[j] ?? 0}</span>
              </button>
            ))}
          </div>

          {/* per jurusan bars */}
          {stats && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {stats.perJurusan.map((p) => (
                <button key={p.kualifikasi} onClick={() => setKualifikasi(p.kualifikasi)} className={`rounded-xl p-3 text-left ring-1 transition hover:shadow ${kualifikasi === p.kualifikasi ? "ring-2 ring-slate-950" : "ring-slate-200"} bg-slate-50`}>
                  <p className="text-[11px] font-extrabold text-slate-700">{JURUSAN_SHORT[p.kualifikasi] ?? p.kualifikasi}</p>
                  <p className="tabular mt-1 text-lg font-black">1 : {p.rasio} <span className="text-[11px] font-medium text-slate-500">rata-rata</span></p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" style={{ width: `${Math.min(100, (p.rasio / 120) * 100)}%` }} />
                  </div>
                  <p className="tabular mt-1 text-[11px] text-slate-500">{fmt(p.pendaftar)} pendaftar • {p.formasi} formasi</p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ── FILTER + EXPORT BAR ── */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <div className="grid gap-2 lg:grid-cols-[1fr_170px_150px_170px]">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="🔍 Cari instansi / jabatan / unit kerja / lokasi…  (cth: Bandar Lampung, Guru, PUPR)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            <select value={instansi} onChange={(e) => setInstansi(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:border-emerald-400">
              <option value="Semua">🏛 Semua Instansi</option>
              {instansiList.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
            <select value={keramaian} onChange={(e) => setKeramaian(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:border-emerald-400">
              <option value="Semua">📶 Semua tingkat</option>
              <option value="Sepi">🟢 Sepi (≤1:10)</option>
              <option value="Sedang">🟡 Sedang (1:11–40)</option>
              <option value="Ramai">🟠 Ramai (1:41–100)</option>
              <option value="Sangat Ramai">🔴 Sangat Ramai (&gt;1:100)</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-slate-950 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none">
              <option value="pendaftar_asc">⬆ Paling SEPI dulu (default)</option>
              <option value="pendaftar_desc">⬇ Paling RAMAI dulu</option>
              <option value="rasio_asc">🎯 Rasio terkecil dulu</option>
              <option value="rasio_desc">🔥 Rasio terbesar dulu</option>
              <option value="peluang_desc">🍀 Peluang terbesar dulu</option>
              <option value="kebutuhan_desc">💺 Kebutuhan terbanyak</option>
            </select>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a href={exportUrl} className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500">⬇ Unduh CSV / Excel</a>
            <a href={`/api/export?format=tsv&kualifikasi=${encodeURIComponent(kualifikasi)}`} className="rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-teal-500">⬇ TSV utk Sheets</a>
            <button onClick={copyTSV} className="rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-slate-800">📋 Salin {data.length} baris</button>
            <button onClick={() => setShowGuide(true)} className="rounded-lg bg-amber-100 px-3.5 py-2 text-xs font-extrabold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-200">⚡ Cara realtime di Google Sheets</button>
            <button onClick={() => window.print()} className="rounded-lg bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">🖨 Cetak</button>
            <span className="tabular ml-auto text-xs text-slate-500">Menampilkan <b className="text-slate-900">{data.length}</b> formasi • {autoRefresh ? `refresh otomatis ${countdown}d` : "auto-refresh mati"}</span>
          </div>
        </section>

        {/* ── SPREADSHEET TABLE ── */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <div className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-rose-400" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-emerald-400" />
            </div>
            <p className="text-xs font-bold text-slate-600">📗 formasi-cpns-lampung-realtime — klik baris untuk analisis peluang</p>
            <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200 sm:inline-flex">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-rose-600" /> {loading || refreshing ? "menyinkronkan…" : "tersinkron"}
            </span>
          </div>

          {loading && data.length === 0 ? (
            <div className="space-y-2 p-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-4xl">📭</p>
              <p className="mt-2 font-extrabold">Tidak ada formasi cocok</p>
              <p className="text-sm text-slate-500">Coba longgarkan filter pencarian.</p>
            </div>
          ) : (
            <div className="sheet-scroll overflow-x-auto">
              <table className="sheet-table w-full min-w-[1180px] border-collapse text-left text-[13px]">
                <thead className="sticky top-0 z-10 bg-slate-950 text-[11px] uppercase tracking-wide text-slate-200">
                  <tr>
                    <th className="w-12 px-3 py-3 text-center">#</th>
                    <th className="px-3 py-3">Instansi / Unit Kerja</th>
                    <th className="px-3 py-3">Jabatan & Kode</th>
                    <th className="px-3 py-3">Kualifikasi</th>
                    <th className="px-3 py-3 text-center">Kursi</th>
                    <th className="px-3 py-3 text-center">Pendaftar</th>
                    <th className="min-w-[190px] px-3 py-3">Persaingan</th>
                    <th className="px-3 py-3 text-center">Peluang</th>
                    <th className="px-3 py-3 text-center">Status</th>
                    <th className="px-3 py-3">Lokasi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r, i) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelected(r)}
                      className={`cursor-pointer transition hover:bg-emerald-50/70 ${i % 2 ? "bg-slate-50/60" : "bg-white"} ${flashIds.has(r.id) ? "row-flash" : ""}`}
                      title="Klik untuk analisis"
                    >
                      <td className="px-3 py-2.5 text-center">
                        <span className={`tabular inline-grid h-7 w-7 place-items-center rounded-lg text-xs font-black ${i < 3 ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700"}`}>{i + 1}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-extrabold text-slate-900">{r.instansi}</p>
                        <p className="text-xs text-slate-500">{r.unitKerja}</p>
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5">
                        <p className="font-semibold leading-snug text-slate-800">{r.jabatan}</p>
                        <p className="tabular mt-0.5 text-[11px] text-slate-400">{r.kode} • {r.jenisFormasi}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ring-1 ${JURUSAN_STYLE[r.kualifikasi] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}>{r.kualifikasi}</span>
                      </td>
                      <td className="tabular px-3 py-2.5 text-center text-base font-black">{r.kebutuhan}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="tabular text-base font-black text-slate-900">{fmt(r.pendaftar)}</span>
                        <span className="tabular block text-[11px] text-slate-400">MS: {fmt(r.verifMs)}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-24 overflow-hidden rounded-full bg-slate-200">
                            <div className={`h-full rounded-full ${KERAMAIAN_STYLE[r.keramaian]}`} style={{ width: `${Math.min(100, (r.rasio / maxRasio) * 100)}%` }} />
                          </div>
                          <span className="tabular whitespace-nowrap text-xs font-extrabold">1 : {r.rasio}</span>
                        </div>
                        <p className="tabular text-[11px] text-slate-400">{r.persaingan} per kursi</p>
                      </td>
                      <td className="tabular px-3 py-2.5 text-center text-sm font-black text-emerald-700">{r.peluangPersen}%</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ring-1 ${KERAMAIAN_BADGE[r.keramaian]}`}>{r.keramaian === "Sepi" ? "🟢 Sepi" : r.keramaian === "Sedang" ? "🟡 Sedang" : r.keramaian === "Ramai" ? "🟠 Ramai" : "🔴 S. Ramai"}</span>
                      </td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-slate-600">{r.lokasi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
            Urutan default = <b>paling sepi di atas</b> (peluang terbesar). Terakhir disinkronkan <b className="tabular">{fmtTime(lastUpdated)}</b> • Klik baris mana pun untuk strategi lolos • File CSV/TSV selalu berisi data terbaru saat diunduh.
          </div>
        </section>

        {/* ── GUIDE ── */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="font-black">📘 Cara baca tabel (strategi cepat)</h3>
            <ol className="mt-2 space-y-2 text-sm text-slate-600">
              <li><b className="text-emerald-700">1. Incar zona hijau “Sepi”.</b> Rasio ≤ 1:10 artinya tiap 10 orang berebut 1 kursi — jauh di atas rata-rata nasional 1:60+.</li>
              <li><b>2. D-III Analis Kimia paling longgar</b> di Labkesda Way Kanan & Lampung Barat — lokasi jauh = sepi peminat.</li>
              <li><b>3. S-1 Manajemen di Bandar Lampung paling berdarah</b> (1:114–1:171). Kalau ijazahmu Manajemen, lirik Pringsewu / TBB / Pesisir Barat.</li>
              <li><b>4. Teknik Sipil tersepi di Mesuji & Pesisir Barat</b> (cuma 2–5 pendaftar). Cocok untuk yang siap ditempatkan jauh.</li>
              <li><b>5. Nyalakan auto-refresh</b> saat masa pendaftaran — angka pendaftar bergerak tiap {intervalSec} detik.</li>
            </ol>
          </div>
          <div className="rounded-2xl bg-slate-950 p-5 text-white shadow-sm ring-1 ring-slate-800">
            <h3 className="font-black text-emerald-300">⚡ File realtime: hubungkan ke Google Sheets</h3>
            <p className="mt-1 text-sm text-slate-300">Tabel ini adalah <b>file hidup</b>. Setiap unduhan & rumus di bawah selalu menarik data terbaru dari server (bukan file statis).</p>
            <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-[11px] break-all text-amber-200 ring-1 ring-slate-700">{importFormula || "…"}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={copyFormula} className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300">📋 Salin rumus</button>
              <button onClick={() => setShowGuide(true)} className="rounded-lg bg-white/10 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/20">Lihat langkah lengkap</button>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">Di Google Sheets: File → Baru → tempel rumus di A1 → data mengalir & ikut ter-update tiap buka file.</p>
          </div>
        </section>

        <footer className="rounded-2xl bg-white p-4 text-center text-[11px] text-slate-500 ring-1 ring-slate-200">
          Data pada halaman ini adalah <b>simulasi edukatif berbasis pola pendaftaran BKN 2024</b> (bukan angka resmi SSCASN hari ini) untuk latihan strategi memilih formasi di Lampung. Selalu verifikasi ke pengumuman resmi instansi & SSCASN BKN sebelum mendaftar. Dibangun dengan Next.js + PostgreSQL + auto-refresh.
        </footer>
      </main>

      {/* ── DETAIL MODAL ── */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="animate-slide-up w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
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
                  <div key={c.l} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                    <p className="text-[11px] uppercase text-slate-500">{c.l}</p>
                    <p className="tabular text-xl font-black">{c.v}</p>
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
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200"><b>Kualifikasi</b><br />{selected.kualifikasi}</div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200"><b>Lokasi</b><br />{selected.lokasi} • {selected.tahun}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 rounded-xl bg-slate-950 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800">Tutup</button>
                <a href={exportUrl} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-center text-sm font-extrabold text-white hover:bg-emerald-500">⬇ Unduh datanya</a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SHEETS GUIDE MODAL ── */}
      {showGuide && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setShowGuide(false)}>
          <div className="animate-slide-up w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">📊 Jadikan file Google Sheets yang refresh sendiri</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
              <li>Buka <b>sheets.google.com</b> → Spreadsheet baru.</li>
              <li>Klik sel <b>A1</b>, tempel rumus di bawah, Enter.</li>
              <li>Data {data.length} formasi mengalir otomatis & terurut sepi → ramai.</li>
              <li>Atur refresh: File → Setelan → Penghitungan → <i>Ulangi tiap jam</i>.</li>
              <li>Setiap unduh CSV dari tombol hijau juga selalu versi terbaru.</li>
            </ol>
            <div className="mt-3 rounded-xl bg-slate-950 p-3 font-mono text-[11px] break-all text-amber-200">{importFormula}</div>
            <div className="mt-3 flex gap-2">
              <button onClick={copyFormula} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-500">📋 Salin rumus</button>
              <button onClick={() => setShowGuide(false)} className="flex-1 rounded-xl bg-slate-200 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-300">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* ── SHARE / QR MODAL ── */}
      {showShare && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setShowShare(false)}>
          <div className="animate-slide-up w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">🔗 Buka dari HP / perangkat lain</h3>
            <p className="mt-1 text-sm text-slate-500">Scan QR ini dari kamera HP, atau kirim link-nya via WhatsApp.</p>
            {origin ? (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(origin)}`}
                alt="QR code tautan web"
                width={220}
                height={220}
                className="mx-auto mt-4 rounded-2xl ring-1 ring-slate-200"
              />
            ) : (
              <div className="mx-auto mt-4 grid h-[220px] w-[220px] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-400">Memuat QR…</div>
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
                className="rounded-xl bg-slate-950 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800"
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
            <a href="/hosting-gratis" className="mt-2 block rounded-xl bg-amber-100 py-2.5 text-sm font-extrabold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-200">
              🚀 Mau URL permanen gratis? Lihat panduan hosting →
            </a>
            <button onClick={() => setShowShare(false)} className="mt-2 w-full rounded-xl bg-slate-200 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-300">Tutup</button>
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

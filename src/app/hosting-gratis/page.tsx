import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hosting Gratis — Pantau CPNS Lampung",
  description:
    "Panduan deploy web Pantau CPNS Lampung ke hosting gratis (Vercel + Neon) agar bisa diakses dari HP dan perangkat lain.",
};

const STEPS = [
  {
    n: "1",
    t: "Taruh kode di GitHub — via browser saja (gratis)",
    d: "a) Download file ZIP kode dari kotak hijau di atas, lalu extract (klik kanan → Extract). b) Buka github.com → daftar/login → klik + (pojok kanan atas) → New repository → nama: pantau-cpns-lampung → Create. c) Di halaman repo klik tulisan 'uploading an existing file' → drag SEMUA file hasil extract → klik Commit changes. Selesai! Vercel nanti membaca kode dari sini, dan tiap kamu upload perubahan, web ikut update otomatis.",
    code: "Tidak perlu terminal ✅ — cukup drag & drop di browser",
  },
  {
    n: "2",
    t: "Ambil connection string di Neon — klik tombol Connect",
    d: "Di halaman Branch overview seperti screenshot kamu, connection string TIDAK tampil otomatis. a) Klik tombol hijau Connect di menu kiri. b) Muncul jendela Connect to your database → pilih Branch: production, Database: neondb, Role: owner. c) Nyalakan Pooling (disarankan untuk Vercel) → klik Copy → simpan di catatan. Wujudnya seperti contoh di bawah. Kalau password tidak muncul, klik Reset password di jendela yang sama lalu copy lagi.",
    code: "Klik: Connect (hijau, kiri) → Pooling ON → Copy → postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
  },
  {
    n: "3",
    t: "Deploy web di Vercel (5 menit)",
    d: "a) Buka vercel.com → Sign Up pakai GitHub → Add New → Project → pilih repo pantau-cpns-lampung → Import. b) PENTING sebelum tekan Deploy: buka bagian Environment Variables → Name isi DATABASE_URL → Value tempel connection string Neon tadi → Add. c) Baru klik Deploy → tunggu 1–2 menit → dapat URL https://pantau-cpns-lampung.vercel.app yang bisa dibuka dari HP mana pun. 🎉",
    code: "Environment Variables → Name: DATABASE_URL → Value: (tempel string dari Neon) → Add → Deploy",
  },
  {
    n: "4",
    t: "Nyalakan database — buka 1 link ajaib (1 menit, tanpa terminal)",
    d: "Tidak perlu ketik perintah apa pun! Cukup buka link ini sekali di browser: ALAMAT-WEB-MU.vercel.app/api/setup. Link itu otomatis membuat tabel + mengisi 40 formasi. Kalau muncul { ok: true, ... } berarti sukses. Lalu buka halaman utama — tabel harus sudah penuh. Cek juga /api/health harus menjawab { ok: true }.",
    code: "Buka sekali: https://ALAMAT-WEB-MU.vercel.app/api/setup → lalu buka halaman utama",
  },
];

const ALT = [
  { h: "Vercel + Neon", b: "Web Next.js", db: "Neon Postgres 1 GB", s: "⭐ Rekomendasi — dibuat pembuat Next.js, deploy 2 menit", c: "Gratis, tanpa kartu kredit" },
  { h: "Netlify + Supabase", b: "Netlify (100 GB/bulan)", db: "Supabase 500 MB + auth", s: "Bagus kalau butuh login/user nanti", c: "Gratis" },
  { h: "Railway", b: "Web + DB satu tempat", db: "Postgres included", s: "Paling gampang, tapi kredit gratis kecil (~$1/bln)", c: "Gratis terbatas" },
  { h: "Render", b: "Web service gratis", db: "Postgres gratis 30 hari lalu dihapus!", s: "Hati-hati: DB gratis kedaluwarsa — jangan untuk data penting", c: "⚠️ DB sementara" },
  { h: "Cloudflare Pages", b: "Frontend super cepat", db: "Harus pakai D1/Turso (bukan Postgres)", s: "Cocok kalau nanti migrasi DB", c: "Gratis" },
];

export default function HostingPage() {
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-xl font-black">L</Link>
          <div>
            <h1 className="text-base font-extrabold sm:text-lg">HOSTING GRATIS + AKSES DARI HP</h1>
            <p className="text-[11px] text-slate-400 sm:text-xs">Panduan deploy Pantau CPNS Lampung • Rp 0 • ±15 menit</p>
          </div>
          <Link href="/" className="ml-auto rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400">← Kembali</Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-5">
        <section className="rounded-2xl bg-emerald-500 p-5 text-slate-950 shadow-lg sm:p-6">
          <h2 className="text-xl font-black sm:text-2xl">👶 Kamu awam? Mulai dari sini (tanpa terminal!)</h2>
          <p className="mt-1 text-sm font-medium">Cukup HP/laptop + browser. Tidak perlu install apa pun, tidak perlu ketik perintah aneh-aneh.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <a href="/download/pantau-cpns-lampung-source.zip" className="rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-extrabold text-white hover:bg-slate-800">⬇ 1. Download kode (.zip)</a>
            <a href="https://github.com/new" target="_blank" rel="noreferrer" className="rounded-xl bg-white px-4 py-3 text-center text-sm font-extrabold text-slate-900 hover:bg-slate-100">⬆ 2. Upload ke GitHub</a>
            <a href="https://vercel.com/new" target="_blank" rel="noreferrer" className="rounded-xl bg-white px-4 py-3 text-center text-sm font-extrabold text-slate-900 hover:bg-slate-100">🚀 3. Deploy di Vercel</a>
          </div>
          <p className="mt-2 text-xs font-semibold">Caranya: download ZIP di bawah → extract → di halaman GitHub repo barumu pilih <i>&ldquo;uploading an existing file&rdquo;</i> → drag semua file → Commit. Detail tiap langkah ada di bawah. 👇</p>
        </section>

        <section className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 text-white ring-1 ring-slate-800 sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">Jawaban singkat</p>
          <h2 className="mt-1 text-2xl font-black sm:text-3xl">Pakai <span className="text-emerald-300">Vercel</span> + <span className="text-amber-300">Neon</span>. Gratis. Bisa dibuka dari perangkat apa pun.</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Vercel (pembuat Next.js) meng-host web-nya gratis + memberi URL publik <b>https://nama.vercel.app</b> yang langsung bisa dibuka dari HP, laptop, atau dibagikan via WhatsApp/QR.
            Neon memberi database Postgres gratis 1 GB. Keduanya tanpa kartu kredit. Aplikasi ini sudah disiapkan (koneksi SSL otomatis + pool hemat) sehingga tinggal deploy.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-emerald-400/15 px-3 py-1.5 ring-1 ring-emerald-400/40">💸 Rp 0 / bulan</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">⏱ ±15 menit</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">📱 URL publik + QR</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">🔄 Update otomatis dari GitHub</span>
          </div>
        </section>

        <section className="space-y-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-950 text-base font-black text-emerald-300">{s.n}</span>
                <div className="min-w-0">
                  <h3 className="font-black">{s.t}</h3>
                  <p className="mt-1 text-sm text-slate-600">{s.d}</p>
                  <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] break-all whitespace-pre-wrap text-amber-200">{s.code}</pre>
                </div>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-950 ring-1 ring-emerald-200">
          <h3 className="font-black">🔌 Dari layar kamu sekarang (Branch overview): ambil string-nya begini</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li>Klik tombol hijau <b>Connect</b> di menu kiri (di atas tulisan Overview, persis seperti di screenshot kamu).</li>
            <li>Di jendela yang muncul, pastikan: <b>Branch = production</b>, <b>Database = neondb</b>, <b>Role = owner</b>.</li>
            <li>Aktifkan <b>Connection pooling</b> (penting untuk Vercel agar tidak kehabisan koneksi).</li>
            <li>Pilih tab <b>Connection string</b> → klik <b>Copy</b> → tempel ke Vercel sebagai <b>DATABASE_URL</b>.</li>
            <li>Kalau kolom password berisi titik-titik / tidak bisa dicopy → klik <b>Reset password</b> di jendela itu, lalu copy string barunya.</li>
          </ol>
          <p className="mt-2 rounded-xl bg-slate-950 p-3 font-mono text-[11px] break-all text-amber-200">Contoh hasil copy: postgresql://neondb_owner:xxxx@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require</p>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h3 className="font-black">📱 Cara buka dari HP / perangkat lain setelah deploy</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>Buka URL <b>https://nama.vercel.app</b> di browser HP — langsung tampil, tanpa install.</li>
            <li>Di halaman utama tekan <b>🔗 Bagikan / QR</b> → scan QR dari HP lain, atau kirim link via WhatsApp.</li>
            <li>Di Chrome HP: menu ⋮ → <b>Add to Home Screen</b> — web jadi ikon aplikasi.</li>
            <li>Semua perangkat melihat <b>data realtime yang sama</b> karena tersambung ke satu database Neon.</li>
          </ol>
        </section>

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <h3 className="border-b border-slate-200 bg-slate-50 px-5 py-3 font-black">🆚 Perbandingan hosting gratis (2026)</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-950 text-[11px] uppercase tracking-wide text-slate-200">
                <tr><th className="px-4 py-2.5">Paket</th><th className="px-4 py-2.5">Web</th><th className="px-4 py-2.5">Database</th><th className="px-4 py-2.5">Catatan</th><th className="px-4 py-2.5">Harga</th></tr>
              </thead>
              <tbody>
                {ALT.map((a) => (
                  <tr key={a.h} className="border-t border-slate-100">
                    <td className="px-4 py-2.5 font-extrabold">{a.h}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.b}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.db}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.s}</td>
                    <td className="px-4 py-2.5 font-bold text-emerald-700">{a.c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl bg-rose-50 p-5 text-sm text-rose-950 ring-1 ring-rose-200">
          <h3 className="font-black">🛟 Kalau error (masalah paling sering untuk pemula)</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li><b>Connection string tidak muncul</b> → itu normal di halaman Branch overview. Klik tombol hijau <b>Connect</b> di kiri → pilih tab Connection string → Copy. Bukan di halaman ini.</li>
            <li><b>Layar &ldquo;DATABASE_URL is required&rdquo;</b> → kamu lupa langkah 3b. Buka Vercel → project → Settings → Environment Variables → tambah DATABASE_URL → Deployments → Redeploy.</li>
            <li><b>Tabel kosong / 0 formasi</b> → buka sekali alamat <b>/api/formations</b> (langkah 4) untuk memancing isi data otomatis.</li>
            <li><b>Deploy gagal (build failed)</b> → biasanya ada file kurang saat upload ke GitHub. Upload ulang semua file dari ZIP, pastikan ada folder <b>src</b> dan file <b>package.json</b>.</li>
            <li><b>Web lemot saat pertama dibuka</b> → normal! Database Neon &ldquo;tidur&rdquo; setelah 5 menit sepi, butuh 2–3 detik untuk bangun.</li>
          </ul>
        </section>

        <section className="rounded-2xl bg-amber-50 p-5 text-sm text-amber-900 ring-1 ring-amber-200">
          <h3 className="font-black">💡 Tips hemat kuota gratis</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Neon tidur otomatis setelah 5 menit sepi — kunjungan pertama agak lambat 2–3 detik, itu normal.</li>
            <li>Jangan pasang auto-refresh di bawah 10 detik di web publik agar jam compute Neon tidak cepat habis.</li>
            <li>Batas Vercel Hobby: pemakaian pribadi/non-komersial, 100 GB bandwidth/bulan — lebih dari cukup untuk spreadsheet ini.</li>
            <li>Butuh domain sendiri? Tambahkan domain .my.id / .xyz (±Rp 15–30 rb/tahun) via menu Domains di Vercel.</li>
          </ul>
        </section>

        <div className="flex flex-wrap gap-2">
          <Link href="/" className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-extrabold text-white hover:bg-slate-800">← Kembali ke spreadsheet</Link>
          <a href="https://vercel.com/new" target="_blank" rel="noreferrer" className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-500">🚀 Mulai deploy di Vercel →</a>
          <a href="https://neon.tech" target="_blank" rel="noreferrer" className="rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Buat DB Neon →</a>
        </div>
      </main>
    </div>
  );
}

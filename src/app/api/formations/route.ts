import { NextResponse } from "next/server";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { setupDatabase } from "@/db/setup";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

function keramaian(ratio: number): string {
  if (ratio <= 10) return "Sepi";
  if (ratio <= 40) return "Sedang";
  if (ratio <= 100) return "Ramai";
  return "Sangat Ramai";
}

export async function GET(req: Request) {
  try {
    await setupDatabase();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").toLowerCase().trim();
    const kualifikasi = searchParams.get("kualifikasi") || "";
    const instansi = searchParams.get("instansi") || "";
    const tingkat = searchParams.get("keramaian") || "";
    const sort = searchParams.get("sort") || "pendaftar_asc";

    const rows = await db.select().from(formations);

    let enriched = rows.map((r) => {
      const kebutuhan = r.kebutuhan || 1;
      const ratio = r.pendaftar / kebutuhan;
      const peluang = kebutuhan / Math.max(r.pendaftar, 1);
      return {
        ...r,
        rasio: Math.round(ratio * 10) / 10,
        persaingan: `1 : ${ratio.toFixed(1)}`,
        peluangPersen: Math.round(peluang * 1000) / 10,
        keramaian: keramaian(ratio),
      };
    });

    if (kualifikasi && kualifikasi !== "Semua") {
      enriched = enriched.filter((r) => r.kualifikasi === kualifikasi);
    }
    if (instansi && instansi !== "Semua") {
      enriched = enriched.filter((r) => r.instansi === instansi);
    }
    if (tingkat && tingkat !== "Semua") {
      enriched = enriched.filter((r) => r.keramaian === tingkat);
    }
    if (q) {
      enriched = enriched.filter((r) =>
        `${r.instansi} ${r.unitKerja} ${r.jabatan} ${r.kode} ${r.lokasi}`
          .toLowerCase()
          .includes(q)
      );
    }

    const sorters: Record<string, (a: (typeof enriched)[number], b: (typeof enriched)[number]) => number> = {
      pendaftar_asc: (a, b) => a.pendaftar - b.pendaftar,
      pendaftar_desc: (a, b) => b.pendaftar - a.pendaftar,
      rasio_asc: (a, b) => a.rasio - b.rasio,
      rasio_desc: (a, b) => b.rasio - a.rasio,
      kebutuhan_desc: (a, b) => b.kebutuhan - a.kebutuhan,
      peluang_desc: (a, b) => b.peluangPersen - a.peluangPersen,
    };
    enriched.sort(sorters[sort] ?? sorters.pendaftar_asc);

    const latest = enriched.reduce<Date | null>((acc, r) => {
      const d = r.updatedAt ? new Date(r.updatedAt) : null;
      if (!d) return acc;
      if (!acc || d > acc) return d;
      return acc;
    }, null);

    const instansiList = Array.from(new Set(rows.map((r) => r.instansi))).sort();

    return NextResponse.json({
      ok: true,
      serverTime: new Date().toISOString(),
      lastUpdated: latest?.toISOString() ?? new Date().toISOString(),
      total: enriched.length,
      instansiList,
      data: enriched,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Gagal memuat data" }, { status: 500 });
  }
}

// Tambah jurusan + formasi baru dari web (tersimpan permanen di database).
export async function POST(req: Request) {
  try {
    await setupDatabase();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const kualifikasi = String(body.kualifikasi ?? "").trim();
    const jabatan = String(body.jabatan ?? "").trim();
    const instansi = String(body.instansi ?? "").trim();
    const unitKerja = String(body.unitKerja ?? "").trim() || "-";
    const lokasi = String(body.lokasi ?? "").trim();
    const jenisFormasi = String(body.jenisFormasi ?? "Umum").trim() || "Umum";
    const kebutuhan = Math.max(1, Math.min(10000, parseInt(String(body.kebutuhan ?? "1"), 10) || 1));
    const pendaftar = Math.max(0, Math.min(1000000, parseInt(String(body.pendaftar ?? "0"), 10) || 0));
    const tahun = parseInt(String(body.tahun ?? "2024"), 10) || 2024;

    if (kualifikasi.length < 3) return NextResponse.json({ ok: false, error: "Nama jurusan minimal 3 huruf." }, { status: 400 });
    if (jabatan.length < 3) return NextResponse.json({ ok: false, error: "Nama jabatan minimal 3 huruf." }, { status: 400 });
    if (instansi.length < 3) return NextResponse.json({ ok: false, error: "Nama instansi minimal 3 huruf." }, { status: 400 });
    if (lokasi.length < 2) return NextResponse.json({ ok: false, error: "Lokasi penempatan wajib diisi." }, { status: 400 });

    const kode = `USR-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296)
      .toString(36)
      .toUpperCase()
      .padStart(2, "0")}`;
    const verifMs = Math.min(pendaftar, Math.round(pendaftar * 0.75));

    const inserted = await db
      .insert(formations)
      .values({ kode, instansi, unitKerja, jabatan, kualifikasi, jenisFormasi, kebutuhan, pendaftar, verifMs, lokasi, tahun, sumber: "Input pengguna" })
      .returning({ id: formations.id });

    return NextResponse.json({ ok: true, id: inserted[0]?.id ?? null, kode });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Gagal menyimpan. Coba lagi." }, { status: 500 });
  }
}

// Hapus formasi input pengguna (data bawaan dilindungi).
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = parseInt(searchParams.get("id") ?? "", 10);
    if (!id) return NextResponse.json({ ok: false, error: "ID tidak valid." }, { status: 400 });
    const deleted = await db
      .delete(formations)
      .where(sql`${formations.id} = ${id} and ${formations.sumber} = 'Input pengguna'`)
      .returning({ id: formations.id });
    if (deleted.length === 0) {
      return NextResponse.json({ ok: false, error: "Hanya data input pengguna yang bisa dihapus." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Gagal menghapus." }, { status: 500 });
  }
}

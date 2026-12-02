import { NextResponse } from "next/server";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { setupDatabase } from "@/db/setup";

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

import { NextResponse } from "next/server";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { setupDatabase } from "@/db/setup";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await setupDatabase();
    const rows = await db.select().from(formations);
    const totalFormasi = rows.length;
    const totalKebutuhan = rows.reduce((a, r) => a + r.kebutuhan, 0);
    const totalPendaftar = rows.reduce((a, r) => a + r.pendaftar, 0);
    const avgRasio = totalKebutuhan ? totalPendaftar / totalKebutuhan : 0;

    const byJurusan: Record<string, { formasi: number; kebutuhan: number; pendaftar: number }> = {};
    for (const r of rows) {
      byJurusan[r.kualifikasi] ??= { formasi: 0, kebutuhan: 0, pendaftar: 0 };
      byJurusan[r.kualifikasi].formasi += 1;
      byJurusan[r.kualifikasi].kebutuhan += r.kebutuhan;
      byJurusan[r.kualifikasi].pendaftar += r.pendaftar;
    }
    const perJurusan = Object.entries(byJurusan).map(([k, v]) => ({
      kualifikasi: k,
      ...v,
      rasio: v.kebutuhan ? Math.round((v.pendaftar / v.kebutuhan) * 10) / 10 : 0,
    }));

    const sorted = [...rows].sort((a, b) => a.pendaftar / a.kebutuhan - b.pendaftar / b.kebutuhan);
    const tersepi = sorted[0];
    const teramai = sorted[sorted.length - 1];
    const latest = rows.reduce<Date | null>((acc, r) => {
      const d = r.updatedAt ? new Date(r.updatedAt) : null;
      if (!d) return acc;
      return !acc || d > acc ? d : acc;
    }, null);

    // distribusi keramaian
    const dist = { Sepi: 0, Sedang: 0, Ramai: 0, "Sangat Ramai": 0 };
    for (const r of rows) {
      const ratio = r.pendaftar / Math.max(r.kebutuhan, 1);
      if (ratio <= 10) dist.Sepi++;
      else if (ratio <= 40) dist.Sedang++;
      else if (ratio <= 100) dist.Ramai++;
      else dist["Sangat Ramai"]++;
    }

    const refresh = await db.execute(sql`select count(*)::int as c, coalesce(sum(delta_total),0)::int as d from refresh_logs`);
    const rlog = refresh.rows[0] as { c: number; d: number };

    return NextResponse.json({
      ok: true,
      serverTime: new Date().toISOString(),
      lastUpdated: latest?.toISOString() ?? new Date().toISOString(),
      totalFormasi,
      totalKebutuhan,
      totalPendaftar,
      avgRasio: Math.round(avgRasio * 10) / 10,
      perJurusan,
      tersepi,
      teramai,
      distribusi: dist,
      refreshCount: rlog.c,
      refreshDelta: rlog.d,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

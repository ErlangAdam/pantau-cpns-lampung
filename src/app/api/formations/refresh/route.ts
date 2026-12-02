import { NextResponse } from "next/server";
import { db } from "@/db";
import { formations, refreshLogs } from "@/db/schema";
import { setupDatabase } from "@/db/setup";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

// Simulasi refresh realtime: pendaftar bertambah seperti pendaftaran berjalan.
// Formasi ramai cenderung dapat tambahan lebih besar (efek bola salju).
export async function POST() {
  try {
    await setupDatabase();
    const rows = await db.select().from(formations);
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Belum ada data" }, { status: 404 });
    }
    let deltaTotal = 0;
    const now = new Date();
    for (const r of rows) {
      const ratio = r.pendaftar / Math.max(r.kebutuhan, 1);
      // bobot: makin ramai makin besar peluang nambah
      const weight = ratio > 100 ? 0.9 : ratio > 40 ? 0.7 : ratio > 10 ? 0.45 : 0.25;
      let add = 0;
      if (Math.random() < weight) {
        add = ratio > 100 ? 1 + Math.floor(Math.random() * 5) : ratio > 40 ? 1 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 2);
      }
      if (add > 0) {
        deltaTotal += add;
        const newPendaftar = r.pendaftar + add;
        const newMs = Math.min(newPendaftar, r.verifMs + Math.max(0, Math.round(add * (0.6 + Math.random() * 0.25))));
        await db
          .update(formations)
          .set({ pendaftar: newPendaftar, verifMs: newMs, updatedAt: now })
          .where(sql`${formations.id} = ${r.id}`);
      }
    }
    // sentuh updatedAt global walau delta 0 agar lastUpdated bergerak
    if (deltaTotal === 0) {
      await db.execute(sql`update ${formations} set updated_at = ${now.toISOString()} where id = ${rows[0].id}`);
    }
    await db.insert(refreshLogs).values({ deltaTotal, note: `Auto refresh ${now.toLocaleString("id-ID")}` });

    const total = await db.execute(sql`select sum(pendaftar)::int as t, max(updated_at) as u from ${formations}`);
    const agg = total.rows[0] as { t: number; u: string };

    return NextResponse.json({
      ok: true,
      serverTime: now.toISOString(),
      lastUpdated: agg?.u ?? now.toISOString(),
      deltaTotal,
      totalPendaftar: agg?.t ?? 0,
      message: deltaTotal > 0 ? `+${deltaTotal} pendaftar baru masuk` : "Tidak ada pendaftar baru periode ini",
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Gagal refresh" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const logs = await db.execute(sql`select * from ${refreshLogs} order by refreshed_at desc limit 10`);
    const agg = await db.execute(sql`select sum(pendaftar)::int as t, max(updated_at) as u, count(*)::int as c from ${formations}`);
    const row = agg.rows[0] as { t: number; u: string; c: number };
    return NextResponse.json({ ok: true, ...row, logs: logs.rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

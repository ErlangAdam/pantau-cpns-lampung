import { db } from "@/db";
import { formations } from "@/db/schema";
import { SEED_FORMATIONS } from "@/db/seed-data";
import { sql } from "drizzle-orm";

// Membuat tabel otomatis bila belum ada (untuk deploy Neon tanpa terminal).
// Aman dipanggil berkali-kali karena pakai IF NOT EXISTS.
export async function setupDatabase() {
  await db.execute(sql`
    create table if not exists formations (
      id serial primary key,
      kode text not null unique,
      instansi text not null,
      unit_kerja text not null,
      jabatan text not null,
      kualifikasi text not null,
      jenis_formasi text not null default 'Umum',
      kebutuhan integer not null default 1,
      pendaftar integer not null default 0,
      verif_ms integer not null default 0,
      lokasi text not null,
      tahun integer not null default 2024,
      sumber text not null default 'Simulasi pola BKN 2024',
      updated_at timestamptz not null default now()
    )
  `);
  await db.execute(sql`
    create table if not exists refresh_logs (
      id serial primary key,
      refreshed_at timestamptz not null default now(),
      delta_total integer not null default 0,
      note text
    )
  `);

  const before = await db.execute(sql`select count(*)::int as c from formations`);
  const cBefore = Number((before.rows[0] as unknown as { c: number }).c ?? 0);
  // Upsert: baris baru (kode belum ada) ikut masuk ke database lama,
  // baris lama tidak diubah (pendaftar realtime tetap aman).
  await db.insert(formations).values(SEED_FORMATIONS).onConflictDoNothing({ target: formations.kode });
  // Bersihkan kualifikasi yang sudah dihapus dari daftar (otomatis di DB lama).
  const cleaned = await db.execute(sql`delete from formations where kualifikasi in ('S-1 Ekonomi', 'S-1 Administrasi Bisnis', 'D-III Manajemen')`);
  const after = await db.execute(sql`select count(*)::int as c from formations`);
  const cAfter = Number((after.rows[0] as unknown as { c: number }).c ?? 0);
  return { tablesReady: true, seeded: cBefore === 0, added: cAfter - cBefore, removed: cleaned.rowCount ?? 0, count: cAfter };
}

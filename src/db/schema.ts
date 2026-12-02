import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const formations = pgTable("formations", {
  id: serial("id").primaryKey(),
  kode: text("kode").notNull().unique(),
  instansi: text("instansi").notNull(),
  unitKerja: text("unit_kerja").notNull(),
  jabatan: text("jabatan").notNull(),
  kualifikasi: text("kualifikasi").notNull(),
  jenisFormasi: text("jenis_formasi").notNull().default("Umum"),
  kebutuhan: integer("kebutuhan").notNull().default(1),
  pendaftar: integer("pendaftar").notNull().default(0),
  verifMs: integer("verif_ms").notNull().default(0),
  lokasi: text("lokasi").notNull(),
  tahun: integer("tahun").notNull().default(2024),
  sumber: text("sumber").notNull().default("Simulasi pola BKN 2024"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const refreshLogs = pgTable("refresh_logs", {
  id: serial("id").primaryKey(),
  refreshedAt: timestamp("refreshed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  deltaTotal: integer("delta_total").notNull().default(0),
  note: text("note"),
});

export type Formation = typeof formations.$inferSelect;
export type NewFormation = typeof formations.$inferInsert;

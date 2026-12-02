import { db } from "@/db";
import { formations } from "@/db/schema";
import { setupDatabase } from "@/db/setup";

export const dynamic = "force-dynamic";

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const kualifikasi = searchParams.get("kualifikasi") || "";
  const format = (searchParams.get("format") || "csv").toLowerCase();

  await setupDatabase();
  let rows = await db.select().from(formations);
  if (kualifikasi && kualifikasi !== "Semua") {
    rows = rows.filter((r) => r.kualifikasi === kualifikasi);
  }
  rows.sort((a, b) => a.pendaftar / Math.max(a.kebutuhan, 1) - b.pendaftar / Math.max(b.kebutuhan, 1));

  const header = [
    "No",
    "Kode Formasi",
    "Instansi",
    "Unit Kerja",
    "Jabatan",
    "Kualifikasi Pendidikan",
    "Jenis Formasi",
    "Kebutuhan",
    "Jumlah Pendaftar (Submit)",
    "Lolos Verifikasi MS",
    "Rasio Persaingan",
    "Peluang Lolos %",
    "Tingkat Keramaian",
    "Lokasi Penempatan",
    "Tahun",
    "Terakhir Diperbarui",
  ];

  const lines = [header.map(csvCell).join(";")];
  rows.forEach((r, i) => {
    const rasio = r.pendaftar / Math.max(r.kebutuhan, 1);
    const keramaian = rasio <= 10 ? "Sepi" : rasio <= 40 ? "Sedang" : rasio <= 100 ? "Ramai" : "Sangat Ramai";
    const peluang = ((r.kebutuhan / Math.max(r.pendaftar, 1)) * 100).toFixed(1).replace(".", ",");
    lines.push(
      [
        i + 1,
        r.kode,
        r.instansi,
        r.unitKerja,
        r.jabatan,
        r.kualifikasi,
        r.jenisFormasi,
        r.kebutuhan,
        r.pendaftar,
        r.verifMs,
        `1 : ${rasio.toFixed(1).replace(".", ",")}`,
        `${peluang}%`,
        keramaian,
        r.lokasi,
        r.tahun,
        r.updatedAt ? new Date(r.updatedAt).toLocaleString("id-ID") : "",
      ]
        .map(csvCell)
        .join(";")
    );
  });

  // BOM agar rapi dibuka di Excel Indonesia
  const csv = "﻿" + lines.join("\r\n");
  const filename = `formasi-cpns-lampung-${kualifikasi ? kualifikasi.toLowerCase().replace(/[^a-z0-9]+/gi, "-") : "semua"}-${new Date().toISOString().slice(0, 10)}.${format === "tsv" ? "tsv" : "csv"}`;
  const body = format === "tsv" ? csv.replace(/;/g, "\t") : csv;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

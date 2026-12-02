import { NextResponse } from "next/server";
import { setupDatabase } from "@/db/setup";

export const dynamic = "force-dynamic";

// Buka URL ini SEKALI setelah deploy ke Vercel + Neon:
// https://ALAMAT-WEB-MU.vercel.app/api/setup
// Fungsinya: bikin tabel + isi 40 formasi otomatis (tanpa terminal).
export async function GET() {
  try {
    const result = await setupDatabase();
    return NextResponse.json({
      ok: true,
      message: result.seeded
        ? `Berhasil! Tabel dibuat + ${result.count} formasi diisi. Buka halaman utama sekarang.`
        : `Tabel sudah siap (${result.count} formasi). Buka halaman utama.`,
      ...result,
      next: "Buka / lalu /api/health untuk cek",
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal setup. Pastikan DATABASE_URL di Vercel sudah benar lalu Redeploy.",
      },
      { status: 500 }
    );
  }
}

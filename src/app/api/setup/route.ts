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
    const msg = e instanceof Error ? e.message : String(e);
    const hint = msg.includes("DATABASE_URL")
      ? "DATABASE_URL belum diisi di Vercel → Settings → Environment Variables → tambah → Redeploy."
      : msg.includes("password authentication failed") || msg.includes("28P01")
        ? "Password/username Neon salah → copy ulang connection string dari tombol Connect → update di Vercel → Redeploy."
        : msg.includes("ENOTFOUND") || msg.includes("getaddrinfo")
          ? "Host Neon salah → pastikan copy connection string lengkap (ada @ep-...neon.tech)."
          : msg.includes("timeout") || msg.includes("Connection terminated")
            ? "Koneksi ke Neon timeout → coba buka lagi 10 detik kemudian (Neon sedang bangun dari tidur)."
            : "Pastikan DATABASE_URL di Vercel sudah benar lalu Redeploy.";
    return NextResponse.json(
      {
        ok: false,
        error: hint,
        detail: msg.slice(0, 300),
      },
      { status: 500 }
    );
  }
}

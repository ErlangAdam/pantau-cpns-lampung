import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantau CPNS Lampung — Spreadsheet Formasi Realtime",
  description:
    "Spreadsheet realtime formasi CPNS se-Provinsi Lampung untuk S-1 Pendidikan Matematika, S-1 Teknik Sipil, S-1 Manajemen, dan D-III Analis Kimia. Urut dari paling sepi sampai paling ramai, auto-refresh, dan bisa diunduh ke Excel / Google Sheets.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

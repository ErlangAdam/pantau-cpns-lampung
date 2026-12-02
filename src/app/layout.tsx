import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "pantau cpns lampung — Spreadsheet Formasi Realtime",
  description:
    "Spreadsheet realtime formasi CPNS se-Provinsi Lampung untuk S-1 Pendidikan Matematika, S-1 Teknik Sipil, S-1 Manajemen, S-1 Manajemen Bisnis Syariah, dan D-III Analis Kimia. Urut dari paling sepi sampai paling ramai, auto-refresh, dan bisa diunduh ke Excel / Google Sheets.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

function ThemeInit() {
  const code = `(function(){try{var t=localStorage.getItem('pcl-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <ThemeInit />
      </head>
      <body className="bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Geist, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { PublicChatGate } from "@/components/PublicChatGate";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SổTrọ — Quản lý vận hành & thu chi nhà trọ",
  description:
    "Theo dõi phòng trống, sơ đồ tòa nhà, hợp đồng, chỉ số điện nước, hóa đơn và dòng tiền trong một không gian làm việc gọn gàng.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sotro_theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${inter.variable} ${geist.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${inter.className} antialiased min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]`}>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <PublicChatGate />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ChatWidget } from "@/components/ChatWidget";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "NhaTroSaaS — Hệ thống quản lý nhà trọ thông minh AI",
  description:
    "Nền tảng SaaS quản lý nhà trọ toàn diện: sơ đồ phòng SVG, hợp đồng, điện nước OCR, hóa đơn PDF, báo cáo Excel, dự báo augurs & trợ lý AI NL2SQL.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={`${inter.className} antialiased min-h-screen bg-slate-50 text-slate-900`}>
        <AuthProvider>
          {children}
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}

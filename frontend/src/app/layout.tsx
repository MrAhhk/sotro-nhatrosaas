import type { Metadata } from "next";
import { Geist, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { PublicChatGate } from "@/components/PublicChatGate";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sổ Nhà Trọ — Quản lý vận hành & thu chi tòa nhà",
  description:
    "Theo dõi phòng trống, sơ đồ tòa nhà, hợp đồng, chỉ số điện nước, hóa đơn và dòng tiền trong một không gian làm việc gọn gàng.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${geist.variable}`}>
      <body className={`${inter.className} antialiased min-h-screen bg-[#F6F6F4] text-[#111827]`}>
        <AuthProvider>
          {children}
          <PublicChatGate />
        </AuthProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "知乎观点光谱",
  description: "把一个争议问题下的回答，压成一张可点击的立场地图。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-[#f6f6f7] text-zinc-900 antialiased">{children}</body>
    </html>
  );
}

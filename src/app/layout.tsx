import type { Metadata, Viewport } from "next";
import SessionProvider from "@/components/Session";
import AppChrome from "@/components/AppChrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "숙박숙박 · 숙대생 방 구하기",
  description: "숙명여대 학생끼리 방을 내놓고 구하는 곳. 학교 메일 인증으로 눈송이만 연결돼요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard dynamic subset (DESIGN.md Typography) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <SessionProvider>
          <AppChrome />
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}

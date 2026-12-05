import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Write Article", description: "글을 쓰고 채널별로 다듬는 플랫폼" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="top">
          <Link href="/" className="brand">Write <span>Article</span></Link>
          <Link href="/posts/new" className="btn primary">새 글</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

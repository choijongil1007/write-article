// 공개(링크 공유) 구글 문서를 내보내기 URL 로 읽어 온다. 외부 import 없음(단독 테스트 가능).

export class ImportError extends Error {}

const MAX_BYTES = 1_000_000;

/** docs.google.com 문서 링크에서 문서 ID 추출. 그 외 호스트/형식은 null. */
export function parseDocId(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.hostname !== "docs.google.com") return null;
  const m = u.pathname.match(/^\/document\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})(?:\/|$)/);
  return m ? m[1] : null;
}

export const canonicalUrl = (id: string) => `https://docs.google.com/document/d/${id}/edit`;

function titleFromDisposition(h: string | null): string | null {
  if (!h) return null;
  const star = h.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/);
  let name: string | null = null;
  if (star) {
    try {
      name = decodeURIComponent(star[1]);
    } catch {
      /* ignore */
    }
  }
  if (!name) name = h.match(/filename\s*=\s*"([^"]+)"/)?.[1] ?? null;
  return name ? name.replace(/\.(txt|md|html?)$/i, "").trim() || null : null;
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

async function tryExport(id: string, format: string, f: Fetcher) {
  const res = await f(`https://docs.google.com/document/d/${id}/export?format=${format}`, {
    redirect: "follow",
    headers: { "User-Agent": "Mozilla/5.0 (compatible; write-article-importer)" },
  });
  if (!res.ok) return { res, text: null as string | null };
  const type = res.headers.get("content-type") ?? "";
  // 비공개 문서는 로그인 HTML 페이지로 리다이렉트된다.
  if (type.includes("text/html")) return { res, text: null };
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) throw new ImportError("문서가 너무 큽니다 (1MB 초과).");
  return { res, text: new TextDecoder("utf-8").decode(buf) };
}

export async function fetchGoogleDoc(id: string, f: Fetcher = fetch): Promise<{ title: string; content: string }> {
  // 마크다운(제목·목록 유지)을 먼저 시도하고, 지원되지 않으면 일반 텍스트로 대체한다.
  let out = await tryExport(id, "md", f);
  if (out.text === null) out = await tryExport(id, "txt", f);
  if (out.text === null) {
    throw new ImportError(
      "문서를 읽을 수 없습니다. 문서의 공유 설정을 '링크가 있는 모든 사용자 – 뷰어'로 바꿨는지 확인해 주세요.",
    );
  }
  const content = out.text.replace(/^﻿/, "").replace(/\r\n/g, "\n").trim();
  if (!content) throw new ImportError("문서 내용이 비어 있습니다.");
  const title =
    titleFromDisposition(out.res.headers.get("content-disposition")) ??
    content.split("\n").find((l) => l.trim())?.replace(/^#+\s*/, "").slice(0, 100) ??
    "(제목 없음)";
  return { title, content };
}

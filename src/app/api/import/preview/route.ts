import { getPostBySource } from "@/lib/db";
import { bad, readJson } from "@/lib/http";
import { canonicalUrl, fetchGoogleDoc, ImportError, parseDocId } from "@/lib/gdocs";

/** 링크의 구글 문서를 읽어 제목/본문만 돌려준다 (저장하지 않음). */
export async function POST(req: Request) {
  const body = await readJson(req);
  const url = typeof body?.url === "string" ? body.url : "";
  const id = parseDocId(url);
  if (!id) return bad("구글 문서(docs.google.com/document/d/…) 링크를 입력해 주세요.");
  const source = canonicalUrl(id);
  const existing = await getPostBySource(source);
  if (existing) return Response.json({ error: "이미 가져온 문서입니다.", existingId: existing.id }, { status: 409 });
  try {
    const doc = await fetchGoogleDoc(id);
    return Response.json({ ...doc, source_url: source });
  } catch (e) {
    if (e instanceof ImportError) return bad(e.message, 422);
    console.error(e);
    return bad("문서를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.", 502);
  }
}

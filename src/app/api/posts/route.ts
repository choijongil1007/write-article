import { createPost, listPosts } from "@/lib/db";
import { bad, readJson } from "@/lib/http";
import { parseDocId, canonicalUrl } from "@/lib/gdocs";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await listPosts());
}

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || typeof body.title !== "string" || typeof body.content !== "string") return bad("title, content 필요");
  let source: string | null = null;
  if (typeof body.source_url === "string") {
    const id = parseDocId(body.source_url);
    if (!id) return bad("source_url 이 올바르지 않습니다");
    source = canonicalUrl(id);
  }
  try {
    return Response.json(await createPost(body.title, body.content, source), { status: 201 });
  } catch (e) {
    if (source && String(e).includes("UNIQUE")) return bad("이미 가져온 문서입니다.", 409);
    throw e;
  }
}

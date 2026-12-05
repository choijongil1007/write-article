import { getPost, saveVariant } from "@/lib/db";
import { bad, parseId, readJson } from "@/lib/http";
import { isPlatform } from "@/lib/platforms";
import { refine, RefineError } from "@/lib/refine";

export const maxDuration = 120;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const post = id ? await getPost(id) : undefined;
  if (!post) return bad("글을 찾을 수 없습니다", 404);
  const body = await readJson(req);
  if (!body || typeof body.platform !== "string" || !isPlatform(body.platform)) return bad("platform 이 올바르지 않습니다");
  if (!post.content.trim()) return bad("본문이 비어 있습니다");
  try {
    const text = await refine({ title: post.title, content: post.content, platform: body.platform });
    return Response.json(await saveVariant(post.id, body.platform, text, post.updated_at));
  } catch (e) {
    if (e instanceof RefineError) return bad(e.message, 503);
    console.error(e);
    return bad("AI 호출에 실패했습니다. 잠시 후 다시 시도해 주세요.", 502);
  }
}

import { getPost, saveVariant } from "@/lib/db";
import { bad, parseId, readJson } from "@/lib/http";
import { isPlatform } from "@/lib/platforms";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; platform: string }> }) {
  const { id: rawId, platform } = await params;
  const id = parseId(rawId);
  const post = id ? await getPost(id) : undefined;
  if (!post || !isPlatform(platform)) return bad("대상을 찾을 수 없습니다", 404);
  const body = await readJson(req);
  if (!body || typeof body.content !== "string") return bad("content 필요");
  return Response.json(await saveVariant(post.id, platform, body.content, post.updated_at));
}

import { deletePost, getPost, getVariants, updatePost } from "@/lib/db";
import { bad, parseId, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  const post = id && (await getPost(id));
  if (!post) return bad("글을 찾을 수 없습니다", 404);
  return Response.json({ post, variants: await getVariants(post.id) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  const body = await readJson(req);
  if (!id || !body || typeof body.title !== "string" || typeof body.content !== "string") return bad("잘못된 요청");
  const post = await updatePost(id, body.title, body.content);
  return post ? Response.json(post) : bad("글을 찾을 수 없습니다", 404);
}

export async function DELETE(_: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  return id && (await deletePost(id)) ? new Response(null, { status: 204 }) : bad("글을 찾을 수 없습니다", 404);
}

import { createPost, listPosts } from "@/lib/db";
import { bad, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await listPosts());
}

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || typeof body.title !== "string" || typeof body.content !== "string") return bad("title, content 필요");
  return Response.json(await createPost(body.title, body.content), { status: 201 });
}

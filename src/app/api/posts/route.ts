import { createPost, listPosts } from "@/lib/db";
import { bad } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(listPosts());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.title !== "string" || typeof body.content !== "string") return bad("title, content 필요");
  return Response.json(createPost(body.title, body.content), { status: 201 });
}

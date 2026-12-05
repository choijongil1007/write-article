import { notFound } from "next/navigation";
import { Editor } from "@/components/Editor";
import { getPost, getVariants } from "@/lib/db";
import { parseId } from "@/lib/http";

export const dynamic = "force-dynamic";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const post = id ? await getPost(id) : undefined;
  if (!post) notFound();
  return <Editor post={post} variants={await getVariants(post.id)} />;
}

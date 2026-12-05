import Link from "next/link";
import { listPosts } from "@/lib/db";
import { PLATFORM_LABEL, isPlatform } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export default async function Home() {
  const posts = await listPosts();
  if (posts.length === 0) {
    return <p className="empty">아직 글이 없습니다. <Link href="/posts/new">첫 글을 써보세요.</Link></p>;
  }
  return (
    <ul className="list">
      {posts.map((p) => (
        <li key={p.id}>
          <Link href={`/posts/${p.id}`}>
            <strong>{p.title || "(제목 없음)"}</strong>
            <span className="meta">
              {new Date(p.updated_at).toLocaleString("ko-KR")}
              {(p.variant_platforms?.split(",") ?? []).filter(isPlatform).map((pl) => (
                <em key={pl} className="chip">{PLATFORM_LABEL[pl]}</em>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

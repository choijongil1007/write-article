import Link from "next/link";
import { listPosts } from "@/lib/db";
import { PLATFORMS, PLATFORM_LABEL, isPlatform } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export default async function Home() {
  const posts = await listPosts();
  return (
    <section>
      <div className="section-head">
        <span className="eyebrow">MY ARTICLES</span>
        <h1 className="headline">
          한 번 쓰고, 채널에 맞춰
          <br />
          <mark>다듬어서</mark> 내보냅니다.
        </h1>
        <p className="lead">홈페이지·LinkedIn·브런치, 필요한 채널만 골라 글을 다듬을 수 있습니다.</p>
      </div>

      {posts.length === 0 ? (
        <p className="empty">
          아직 글이 없습니다. <Link href="/posts/new">첫 글을 써보세요.</Link>
        </p>
      ) : (
        <ul className="grid">
          {posts.map((p) => {
            const done = new Set((p.variant_platforms?.split(",") ?? []).filter(isPlatform));
            return (
              <li key={p.id}>
                <Link href={`/posts/${p.id}`} className="card">
                  <div className="card-cover">{new Date(p.updated_at).toLocaleDateString("ko-KR")}</div>
                  <div className="card-body">
                    <div className="badges">
                      <span className="badge solid">{done.size}/{PLATFORMS.length}</span>
                      {PLATFORMS.filter((pl) => done.has(pl)).map((pl) => (
                        <span key={pl} className="badge tint">{PLATFORM_LABEL[pl]}</span>
                      ))}
                    </div>
                    <h3>{p.title || "(제목 없음)"}</h3>
                    <span className="sub">채널별 다듬기 현황</span>
                    <ul>
                      {PLATFORMS.map((pl) => (
                        <li key={pl} className={done.has(pl) ? "done" : undefined}>
                          {PLATFORM_LABEL[pl]} {done.has(pl) ? "완료" : "미작성"}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="note">
        다듬은 결과는 직접 수정할 수 있고, <b>원문이 바뀌면</b> 표시해 드립니다.
      </p>
    </section>
  );
}

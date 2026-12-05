import { getCloudflareContext } from "@opennextjs/cloudflare";
import { type Platform } from "./platforms";

export type Post = {
  id: number;
  title: string;
  content: string;
  source_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Variant = {
  id: number;
  post_id: number;
  platform: Platform;
  content: string;
  source_updated_at: string;
  updated_at: string;
};

// 스키마는 migrations/*.sql 로 관리한다 (wrangler d1 migrations apply).
const DB = () => getCloudflareContext().env.DB;
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export async function listPosts() {
  const { results } = await DB()
    .prepare(
      `SELECT p.id, p.title, p.created_at, p.updated_at,
              (SELECT group_concat(platform) FROM variants v WHERE v.post_id = p.id) AS variant_platforms
       FROM posts p ORDER BY p.updated_at DESC`,
    )
    .all<Omit<Post, "content"> & { variant_platforms: string | null }>();
  return results;
}

export async function getPost(id: number): Promise<Post | undefined> {
  return (await DB().prepare("SELECT * FROM posts WHERE id = ?").bind(id).first<Post>()) ?? undefined;
}

export async function createPost(title: string, content: string, sourceUrl: string | null = null): Promise<Post> {
  const r = await DB()
    .prepare("INSERT INTO posts (title, content, source_url) VALUES (?, ?, ?)")
    .bind(title, content, sourceUrl)
    .run();
  return (await getPost(r.meta.last_row_id))!;
}

export async function getPostBySource(url: string): Promise<Post | undefined> {
  return (await DB().prepare("SELECT * FROM posts WHERE source_url = ?").bind(url).first<Post>()) ?? undefined;
}

export async function updatePost(id: number, title: string, content: string): Promise<Post | undefined> {
  await DB()
    .prepare(`UPDATE posts SET title = ?, content = ?, updated_at = ${NOW} WHERE id = ?`)
    .bind(title, content, id)
    .run();
  return getPost(id);
}

export async function deletePost(id: number): Promise<boolean> {
  const db = DB();
  // D1 은 외래키 CASCADE 가 기본 적용되므로 variants 도 함께 삭제된다. 명시적으로도 지운다.
  const [, r] = await db.batch([
    db.prepare("DELETE FROM variants WHERE post_id = ?").bind(id),
    db.prepare("DELETE FROM posts WHERE id = ?").bind(id),
  ]);
  return r.meta.changes > 0;
}

export async function getVariants(postId: number): Promise<Variant[]> {
  const { results } = await DB().prepare("SELECT * FROM variants WHERE post_id = ?").bind(postId).all<Variant>();
  return results;
}

export async function saveVariant(
  postId: number,
  platform: Platform,
  content: string,
  sourceUpdatedAt: string,
): Promise<Variant> {
  const db = DB();
  await db
    .prepare(
      `INSERT INTO variants (post_id, platform, content, source_updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (post_id, platform) DO UPDATE SET
         content = excluded.content, source_updated_at = excluded.source_updated_at, updated_at = ${NOW}`,
    )
    .bind(postId, platform, content, sourceUpdatedAt)
    .run();
  return (await db
    .prepare("SELECT * FROM variants WHERE post_id = ? AND platform = ?")
    .bind(postId, platform)
    .first<Variant>())!;
}

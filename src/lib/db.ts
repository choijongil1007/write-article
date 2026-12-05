import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { type Platform } from "./platforms";

export type Post = {
  id: number;
  title: string;
  content: string;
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

const globalForDb = globalThis as unknown as { __db?: Database.Database };

function open(): Database.Database {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE TABLE IF NOT EXISTS variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      content TEXT NOT NULL,
      source_updated_at TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE (post_id, platform)
    );
  `);
  return db;
}

export const db = globalForDb.__db ?? (globalForDb.__db = open());

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export function listPosts(): (Omit<Post, "content"> & { variant_platforms: string | null })[] {
  return db
    .prepare(
      `SELECT p.id, p.title, p.created_at, p.updated_at,
              (SELECT group_concat(platform) FROM variants v WHERE v.post_id = p.id) AS variant_platforms
       FROM posts p ORDER BY p.updated_at DESC`,
    )
    .all() as never;
}

export function getPost(id: number): Post | undefined {
  return db.prepare("SELECT * FROM posts WHERE id = ?").get(id) as Post | undefined;
}

export function createPost(title: string, content: string): Post {
  const r = db.prepare("INSERT INTO posts (title, content) VALUES (?, ?)").run(title, content);
  return getPost(Number(r.lastInsertRowid))!;
}

export function updatePost(id: number, title: string, content: string): Post | undefined {
  db.prepare(`UPDATE posts SET title = ?, content = ?, updated_at = ${NOW} WHERE id = ?`).run(title, content, id);
  return getPost(id);
}

export function deletePost(id: number): boolean {
  return db.prepare("DELETE FROM posts WHERE id = ?").run(id).changes > 0;
}

export function getVariants(postId: number): Variant[] {
  return db.prepare("SELECT * FROM variants WHERE post_id = ?").all(postId) as Variant[];
}

export function saveVariant(postId: number, platform: Platform, content: string, sourceUpdatedAt: string): Variant {
  db.prepare(
    `INSERT INTO variants (post_id, platform, content, source_updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (post_id, platform) DO UPDATE SET
       content = excluded.content, source_updated_at = excluded.source_updated_at, updated_at = ${NOW}`,
  ).run(postId, platform, content, sourceUpdatedAt);
  return db.prepare("SELECT * FROM variants WHERE post_id = ? AND platform = ?").get(postId, platform) as Variant;
}

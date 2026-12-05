"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/platforms";
import type { Post, Variant } from "@/lib/db";

type Tab = "source" | Platform;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? `요청 실패 (${res.status})`);
  return res.status === 204 ? (undefined as T) : res.json();
}

export function Editor({ post: initial, variants: initialVariants }: { post: Post | null; variants: Variant[] }) {
  const router = useRouter();
  const [post, setPost] = useState(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [variants, setVariants] = useState<Partial<Record<Platform, Variant>>>(
    Object.fromEntries(initialVariants.map((v) => [v.platform, v])),
  );
  const [drafts, setDrafts] = useState<Partial<Record<Platform, string>>>(
    Object.fromEntries(initialVariants.map((v) => [v.platform, v.content])),
  );
  const [tab, setTab] = useState<Tab>("source");
  const [importUrl, setImportUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [existingId, setExistingId] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const dirty = !post || title !== post.title || content !== post.content;

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  }

  const onImport = () =>
    run("import", async () => {
      setExistingId(null);
      const res = await fetch("/api/import/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: importUrl }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        title?: string; content?: string; source_url?: string; error?: string; existingId?: number;
      };
      if (!res.ok) {
        if (data.existingId) setExistingId(data.existingId);
        throw new Error(data.error ?? `요청 실패 (${res.status})`);
      }
      setTitle(data.title ?? "");
      setContent(data.content ?? "");
      setSourceUrl(data.source_url ?? null);
      setTab("source");
      setMsg({ kind: "ok", text: "문서를 불러왔습니다. 내용을 확인하고 저장하세요." });
    });

  /** 저장 후 최신 Post 반환. 새 글이면 URL 을 /posts/:id 로 교체한다. */
  async function save(): Promise<Post> {
    if (post && !dirty) return post;
    const saved = post
      ? await api<Post>(`/api/posts/${post.id}`, { method: "PUT", body: JSON.stringify({ title, content }) })
      : await api<Post>("/api/posts", { method: "POST", body: JSON.stringify({ title, content, source_url: sourceUrl ?? undefined }) });
    setPost(saved);
    if (!post) window.history.replaceState(null, "", `/posts/${saved.id}`);
    return saved;
  }

  const onSave = () =>
    run("save", async () => {
      await save();
      setMsg({ kind: "ok", text: "저장했습니다." });
    });

  const onRefine = (platform: Platform) =>
    run(`refine:${platform}`, async () => {
      if (!content.trim()) throw new Error("본문을 먼저 작성해 주세요.");
      const saved = await save();
      const v = await api<Variant>(`/api/posts/${saved.id}/refine`, { method: "POST", body: JSON.stringify({ platform }) });
      setVariants((s) => ({ ...s, [platform]: v }));
      setDrafts((s) => ({ ...s, [platform]: v.content }));
      setMsg({ kind: "ok", text: `${PLATFORM_LABEL[platform]}용 글을 다듬었습니다.` });
    });

  const onSaveVariant = (platform: Platform) =>
    run(`variant:${platform}`, async () => {
      const saved = await save();
      const v = await api<Variant>(`/api/posts/${saved.id}/variants/${platform}`, {
        method: "PUT",
        body: JSON.stringify({ content: drafts[platform] ?? "" }),
      });
      setVariants((s) => ({ ...s, [platform]: v }));
      setMsg({ kind: "ok", text: "수정본을 저장했습니다." });
    });

  const onCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setMsg({ kind: "ok", text: "클립보드에 복사했습니다." });
  };

  const onDelete = () =>
    post &&
    confirm("이 글과 다듬은 결과를 모두 삭제할까요?") &&
    run("delete", async () => {
      await api(`/api/posts/${post.id}`, { method: "DELETE" });
      router.push("/");
      router.refresh();
    });

  const stale = (p: Platform) => !!post && !!variants[p] && variants[p]!.source_updated_at !== post.updated_at;

  return (
    <div className="editor">
      {!post && (
        <div className="bar">
          <input
            className="link-input"
            placeholder="구글 문서 링크를 붙여 넣으면 내용을 불러옵니다"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && importUrl.trim() && !busy && onImport()}
          />
          <button className="btn" disabled={!!busy || !importUrl.trim()} onClick={onImport}>
            {busy === "import" ? "불러오는 중…" : "불러오기"}
          </button>
          {existingId && <Link href={`/posts/${existingId}`} className="ok">기존 글 열기 →</Link>}
        </div>
      )}
      <input className="title" placeholder="제목" value={title} onChange={(e) => setTitle(e.target.value)} />

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "source"} onClick={() => setTab("source")}>원문</button>
        {PLATFORMS.map((p) => (
          <button key={p} role="tab" aria-selected={tab === p} onClick={() => setTab(p)}>
            {PLATFORM_LABEL[p]}
            {variants[p] && <span className={stale(p) ? "dot stale" : "dot"} title={stale(p) ? "원문이 바뀌었습니다" : "다듬기 완료"} />}
          </button>
        ))}
      </div>

      {tab === "source" ? (
        <textarea placeholder="여기에 글을 쓰세요…" value={content} onChange={(e) => setContent(e.target.value)} />
      ) : (
        <>
          <div className="bar">
            <button className="btn primary" disabled={!!busy} onClick={() => onRefine(tab)}>
              {busy === `refine:${tab}` ? "다듬는 중…" : variants[tab] ? "다시 다듬기" : `${PLATFORM_LABEL[tab]}용으로 다듬기`}
            </button>
            {stale(tab) && <span className="warn">원문이 수정되어 이 결과는 최신이 아닙니다.</span>}
          </div>
          <textarea
            placeholder="‘다듬기’를 누르면 결과가 여기에 표시됩니다. 직접 수정도 가능합니다."
            value={drafts[tab] ?? ""}
            onChange={(e) => setDrafts((s) => ({ ...s, [tab]: e.target.value }))}
          />
          <div className="bar">
            <button className="btn" disabled={!!busy || drafts[tab] === undefined || drafts[tab] === variants[tab]?.content} onClick={() => onSaveVariant(tab)}>수정본 저장</button>
            <button className="btn" disabled={!drafts[tab]} onClick={() => onCopy(drafts[tab]!)}>복사</button>
          </div>
        </>
      )}

      <div className="bar footer">
        <button className="btn primary" disabled={!!busy || !dirty} onClick={onSave}>{busy === "save" ? "저장 중…" : "저장"}</button>
        {post && <button className="btn danger" disabled={!!busy} onClick={onDelete}>삭제</button>}
        {dirty && post && <span className="warn">저장하지 않은 변경이 있습니다.</span>}
        {msg && <span className={msg.kind === "err" ? "err" : "ok"}>{msg.text}</span>}
      </div>
    </div>
  );
}

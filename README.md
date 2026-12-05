# Write Article

글을 쓰고 저장한 뒤, 홈페이지 / LinkedIn / 브런치용으로 다듬는 플랫폼. Next.js (TypeScript) + SQLite(better-sqlite3).

## 실행

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY 입력 (다듬기 기능에 필요)
npm run dev
```

## 구조

- `src/lib/db.ts` — SQLite 스키마/쿼리 (`data/app.db`, `DATABASE_PATH`로 변경 가능)
- `src/lib/refine.ts` — 플랫폼별 가이드 프롬프트 + Claude 호출
- `src/app/api/posts/**` — REST API (글 CRUD, `/refine`, `/variants/:platform`)
- `src/components/Editor.tsx` — 원문 / 플랫폼별 탭 에디터

## 동작

- 글(`posts`)과 플랫폼별 결과(`variants`, 글당 플랫폼 1개)를 저장합니다.
- 다듬은 결과는 직접 수정할 수 있고, 원문이 바뀌면 탭에 주황 점으로 "최신 아님"이 표시됩니다.

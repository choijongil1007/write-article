# Write Article

글을 쓰고 저장한 뒤, 홈페이지 / LinkedIn / 브런치용으로 다듬는 플랫폼.
Next.js (TypeScript) + Cloudflare Workers(OpenNext) + D1(SQLite).

## 로컬 개발

```bash
npm install
npm run db:migrate:local          # 로컬 D1(.wrangler/state) 스키마 생성
cp .dev.vars.example .dev.vars    # ANTHROPIC_API_KEY 입력
npm run dev
```

## Cloudflare 배포

```bash
npx wrangler login
npx wrangler d1 create write-article-db      # 출력된 database_id 를 wrangler.jsonc 에 입력
npm run db:migrate:remote
npx wrangler secret put ANTHROPIC_API_KEY
npm run deploy
```

> 로그인이 없으므로 배포 후 Cloudflare Zero Trust → Access 로 접근을 제한하세요.
> 바인딩을 바꾸면 `npx wrangler types --env-interface CloudflareEnv` 를 다시 실행합니다.

## 구조

- `migrations/` — D1 스키마
- `src/lib/db.ts` — D1 쿼리
- `src/lib/refine.ts` — 플랫폼별 가이드 프롬프트 + Claude 호출 (`ANTHROPIC_MODEL`로 모델 변경)
- `src/app/api/posts/**` — REST API (글 CRUD, `/refine`, `/variants/:platform`)
- `src/components/Editor.tsx` — 원문 / 플랫폼별 탭 에디터

# 프로젝트 메모

@AGENTS.md

## 배포 / 인프라 (Cloudflare)

- `main` 에 push 하면 Cloudflare 가 자동으로 빌드·배포한다.
- Cloudflare 의 Deploy command 에 `npx wrangler d1 migrations apply write-article-db --remote` 가 포함되어 있어, **D1 마이그레이션도 배포 시 자동 적용**된다. `migrations/` 에 SQL 파일을 추가하고 push 하면 된다.
- 따라서 사용자에게 `wrangler` 명령(`d1 migrations apply`, `deploy`, `tail`, `login` 등)을 **따로 실행하라고 안내하지 않는다.** 배포·마이그레이션 문제는 코드/설정(`wrangler.jsonc`, `migrations/`) 쪽에서 먼저 원인을 찾는다.
- D1 바인딩은 `DB`, 데이터베이스 이름은 `write-article-db` (`wrangler.jsonc`).
- 시크릿(`ANTHROPIC_API_KEY`)은 Cloudflare 대시보드에 등록되어 있다.

## 응답 스타일

- 사용자에게 하는 설명은 **비개발자 눈높이로, 3줄 이내**로 쓴다. 전문 용어·커밋 해시·파일 경로 나열은 피하고, 결과와 사용자가 할 일만 말한다.

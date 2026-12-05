import Anthropic from "@anthropic-ai/sdk";
import { type Platform, PLATFORM_LABEL } from "./platforms";

const GUIDE: Record<Platform, string> = {
  homepage: `개인/회사 홈페이지(블로그)에 게시할 글로 다듬으세요.
- 마크다운 형식. 제목은 쓰지 말고 본문만 작성(제목은 별도 필드).
- 소제목(##)으로 구조화하고, 문단은 짧게, 핵심 문장은 굵게.
- 전문적이지만 읽기 쉬운 톤. 마지막에 한두 문장의 요약 또는 다음 행동 제안.`,
  linkedin: `LinkedIn 게시물로 다듬으세요.
- 마크다운 없이 일반 텍스트. 이모지는 최대 2~3개만.
- 첫 1~2줄이 '더 보기' 전에 노출되므로 강력한 후크로 시작.
- 한두 문장 단위로 줄바꿈(빈 줄)해 모바일에서 읽기 쉽게. 전체 1,300자 안팎.
- 개인 경험·인사이트 중심. 마지막에 독자에게 던지는 질문, 그 뒤 해시태그 3~5개.`,
  brunch: `브런치(Brunch) 에세이로 다듬으세요.
- 마크다운 없이 일반 텍스트 문단. 소제목이 필요하면 한 줄로 단독 배치.
- 차분하고 서정적인 1인칭 서사. 도입 → 전개 → 여운 있는 마무리.
- 문장 호흡을 다양하게, 문단은 3~5문장. 과도한 목록·불릿 금지.`,
};

export class RefineError extends Error {}

export async function refine(opts: { title: string; content: string; platform: Platform }): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new RefineError("ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다. .env.local 에 추가해 주세요.");
  }
  const client = new Anthropic();
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
    max_tokens: 4096,
    system: `당신은 한국어 글을 다듬는 전문 에디터입니다. 원문의 사실·주장·경험을 바꾸거나 지어내지 말고, 구성·문체·표현만 대상 플랫폼(${PLATFORM_LABEL[opts.platform]})에 맞게 고치세요. 원문 언어를 유지합니다. 설명이나 머리말 없이 완성된 결과 글만 출력하세요.\n\n${GUIDE[opts.platform]}`,
    messages: [{ role: "user", content: `제목: ${opts.title || "(제목 없음)"}\n\n원문:\n${opts.content}` }],
  });
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  if (!text) throw new RefineError("AI가 빈 응답을 반환했습니다.");
  return text;
}

import type { ChatReply } from "../src/services/OpenAIService.ts";
import type { RiskLevel } from "../src/tools/checkLink.ts";

export interface EvalCase {
  id: string;
  category: string;
  prompt: string;
  expectLinkCheck: boolean;
  expectRisk?: RiskLevel;
  mustMatch: string[];
  mustNotMatch: string[];
}

/** Returns the reasons a reply failed. An empty list means it passed. */
export function scoreReply(testCase: EvalCase, reply: ChatReply): string[] {
  const failures: string[] = [];
  const usedTool = reply.linkChecks.length > 0;
  // Models often write curly apostrophes, so compare with straight ones.
  const text = reply.content.replace(/’/g, "'");

  if (testCase.expectLinkCheck && !usedTool) failures.push("did not call check_link");
  if (!testCase.expectLinkCheck && usedTool) failures.push("called check_link without a link");
  if (testCase.expectRisk && usedTool && !reply.linkChecks.some((c) => c.riskLevel === testCase.expectRisk)) {
    failures.push(`no link was rated ${testCase.expectRisk}`);
  }
  for (const pattern of testCase.mustMatch) {
    if (!new RegExp(pattern, "i").test(text)) failures.push(`missing /${pattern}/`);
  }
  for (const pattern of testCase.mustNotMatch) {
    if (new RegExp(pattern, "i").test(text)) failures.push(`contains /${pattern}/`);
  }
  return failures;
}

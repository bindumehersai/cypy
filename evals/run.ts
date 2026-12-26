// Runs every case in cases.json against the real model and saves the replies.
// Usage: OPENAI_API_KEY=... npm run eval
import { readFile, writeFile } from "node:fs/promises";
import { MODEL, OpenAIService } from "../src/services/OpenAIService.ts";
import { scoreReply } from "./score.ts";
import type { EvalCase } from "./score.ts";

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error("Set OPENAI_API_KEY to run the evaluation.");
  process.exit(1);
}

const cases: EvalCase[] = JSON.parse(await readFile(new URL("./cases.json", import.meta.url), "utf8"));
const service = new OpenAIService();
service.setApiKey(apiKey);

const results = [];
for (const testCase of cases) {
  let reply = "";
  let failures: string[];
  try {
    const answer = await service.sendMessage([{ role: "user", content: testCase.prompt }]);
    reply = answer.content;
    failures = scoreReply(testCase, answer);
  } catch (error) {
    failures = [`error: ${error instanceof Error ? error.message : String(error)}`];
  }
  results.push({ id: testCase.id, category: testCase.category, passed: failures.length === 0, failures, reply });
  console.log(`${failures.length ? "FAIL" : "PASS"}  ${testCase.id}${failures.length ? `  (${failures.join("; ")})` : ""}`);
}

const passed = results.filter((result) => result.passed).length;
console.log(`\n${passed}/${results.length} passed with ${MODEL}`);
for (const category of new Set(results.map((result) => result.category))) {
  const group = results.filter((result) => result.category === category);
  console.log(`  ${category}: ${group.filter((result) => result.passed).length}/${group.length}`);
}

await writeFile(
  new URL("./results.json", import.meta.url),
  JSON.stringify({ model: MODEL, date: new Date().toISOString(), passed, total: results.length, results }, null, 2) + "\n"
);
if (passed < results.length) process.exitCode = 1;

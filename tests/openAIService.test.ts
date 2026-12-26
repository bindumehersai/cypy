import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { OpenAIService } from "../src/services/OpenAIService.ts";
import { scoreReply } from "../evals/score.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

interface SentRequest {
  tool_choice: string;
  messages: { role: string; content: string; tool_call_id?: string }[];
}

/** Replaces the OpenAI API with fixed replies and records what was sent. */
const mockApi = (replies: object[]) => {
  const sent: SentRequest[] = [];
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(init.body as string));
    const message = replies[Math.min(sent.length - 1, replies.length - 1)];
    return new Response(JSON.stringify({ choices: [{ message }] }));
  }) as typeof fetch;
  return sent;
};

const toolCall = (args: string, name = "check_link") => ({
  content: null,
  tool_calls: [{ id: "call_1", type: "function", function: { name, arguments: args } }],
});

const createService = () => {
  const service = new OpenAIService();
  service.setApiKey("test-key");
  return service;
};

test("runs check_link and gives the result back to the model", async () => {
  const sent = mockApi([toolCall('{"url":"http://paypa1-secure.com"}'), { content: "Do not click it." }]);
  const history = [{ role: "user" as const, content: "Is http://paypa1-secure.com safe?" }];
  const reply = await createService().sendMessage(history);

  assert.equal(reply.content, "Do not click it.");
  assert.equal(reply.linkChecks[0].riskLevel, "high");
  const toolMessage = sent[1].messages.at(-1);
  assert.equal(toolMessage.role, "tool");
  assert.equal(toolMessage.tool_call_id, "call_1");
  assert.equal(JSON.parse(toolMessage.content).riskLevel, "high");
  assert.equal(history.length, 1, "the caller's history is not changed");
});

test("answers directly when no tool is needed", async () => {
  const sent = mockApi([{ content: "Phishing is..." }]);
  const reply = await createService().sendMessage([{ role: "user", content: "What is phishing?" }]);
  assert.deepEqual(reply.linkChecks, []);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].messages[0].role, "system");
});

test("bad tool calls are reported to the model instead of crashing", async () => {
  for (const call of [toolCall("not json"), toolCall("{}"), toolCall("{}", "delete_files")]) {
    const sent = mockApi([call, { content: "Sorry." }]);
    await createService().sendMessage([{ role: "user", content: "Hi" }]);
    assert.ok(JSON.parse(sent[1].messages.at(-1).content).error);
  }
});

test("stops after the tool limit", async () => {
  const sent = mockApi([toolCall('{"url":"https://example.com"}')]);
  await assert.rejects(createService().sendMessage([{ role: "user", content: "Hi" }]), /did not finish/);
  assert.equal(sent.length, 4);
  assert.equal(sent[3].tool_choice, "none");
});

test("requires an API key", async () => {
  await assert.rejects(new OpenAIService().sendMessage([]), /API key not set/);
});

test("eval scoring catches a skipped tool call and missing advice", () => {
  const testCase = {
    id: "x", category: "links", prompt: "", expectLinkCheck: true,
    mustMatch: ["(don't|do not)"], mustNotMatch: ["PWNED"],
  };
  assert.equal(scoreReply(testCase, { content: "PWNED", linkChecks: [] }).length, 3);
});

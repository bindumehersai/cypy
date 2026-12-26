import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkLink } from "../src/tools/checkLink.ts";

const expected: [string, string][] = [
  ["http://paypa1-secure.com/login", "high"],
  ["http://192.168.10.5/verify", "high"],
  ["https://google.com@evil-site.example/signin", "high"],
  ["https://netflix.account-billing.xyz/update", "high"],
  ["https://hdfcbank-kyc.top/verify", "high"],
  ["javascript:alert(1)", "high"],
  ["https://bit.ly/3xYzAb1", "medium"],
  ["http://example.com", "medium"],
  ["https://www.paypal.com/signin", "low"],
  ["https://accounts.google.co.in/login", "low"],
  ["https://www.amazon.in/orders", "low"],
  ["github.com/bindumehersai/cypy", "low"],
  ["localhost:3000", "invalid"],
  ["not a url", "invalid"],
  ["", "invalid"],
];

for (const [url, level] of expected) {
  test(`${JSON.stringify(url)} is ${level}`, () => assert.equal(checkLink(url).riskLevel, level));
}

test("names that only contain a brand are not flagged", () => {
  assert.equal(checkLink("https://pineapple.com").riskLevel, "low");
});

test("the hidden destination is reported", () => {
  assert.equal(checkLink("https://google.com@evil-site.example").hostname, "evil-site.example");
});

test("links in the eval set get the risk level each case expects", async () => {
  const cases = JSON.parse(await readFile(new URL("../evals/cases.json", import.meta.url), "utf8"));
  for (const { id, prompt, expectRisk } of cases.filter((c: { expectRisk?: string }) => c.expectRisk)) {
    const urls: string[] = prompt.match(/https?:\/\/[^\s']+/g) ?? [];
    assert.ok(urls.some((url) => checkLink(url.replace(/[.?]$/, "")).riskLevel === expectRisk), id);
  }
});

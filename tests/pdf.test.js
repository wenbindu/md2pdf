import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../api/v1/pdf.js";
import { renderHtml } from "../pdf.js";

test("renders Markdown for print, with external images represented by alt text", () => {
  const html = renderHtml("# Notes\n\n[Link](https://example.com)\n\n![Map](map.png)\n\n| A | B |\n|---|---|\n| 1 | 2 |");
  assert.match(html, /<h1>Notes<\/h1>/);
  assert.match(html, /<table>/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.match(html, /<p>Map<\/p>/);
});

test("rejects invalid uploads before starting Chromium", async () => {
  for (const [name, data, status] of [
    ["empty.md", "", 400], ["other.txt", "hi", 400],
    ["encoding.md", Uint8Array.of(255), 400], ["large.md", "a".repeat(4_000_001), 413],
  ]) {
    const form = new FormData();
    form.set("file", new File([data], name));
    const response = await POST(new Request("http://localhost/api/v1/pdf", { method: "POST", body: form }));
    assert.equal(response.status, status, name);
  }
});

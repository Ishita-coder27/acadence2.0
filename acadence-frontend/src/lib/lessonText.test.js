import assert from "node:assert/strict";
import test from "node:test";
import { toMarkdown } from "./lessonText.js";

test("text after a < sign is kept", () => {
  const lesson = "Repeat while low <= high.\nThen compare.\n\n<h3>Next</h3>The end";
  assert.equal(toMarkdown(lesson), "Repeat while low <= high.\nThen compare.\n\n### Next\n\nThe end");
});

test("code is never changed", () => {
  const code = "```java\nList<String> a;\nif (a < b && c > d) { <b>x</b> }\n\n\n\nend\n```";
  assert.equal(toMarkdown(`<p>Look:</p>${code}`), `Look:\n\n${code}`);
  assert.equal(toMarkdown("Use `<b>` for **bold**"), "Use `<b>` for **bold**");
  assert.equal(toMarkdown("Cut off ```js\nif (a < b) {"), "Cut off ```js\nif (a < b) {");
});

test("HTML code becomes Markdown code", () => {
  assert.equal(toMarkdown("<pre><code>if a &lt; b:\n    go()</code></pre>"), "```\nif a < b:\n    go()\n```");
  assert.equal(toMarkdown("Call <code>List&lt;T&gt;</code>"), "Call `List<T>`");
});

test("lists and emphasis are converted", () => {
  assert.equal(toMarkdown("<ul>\n<li><b>One</b></li>\n<li><em>Two</em></li>\n</ul>"), "- **One**\n- *Two*");
  assert.equal(toMarkdown("<ol><li>First</li><li>Second</li></ol>"), "1. First\n2. Second");
});

test("generic types in plain text are kept, empty lessons are fine", () => {
  assert.equal(toMarkdown("A Map<String, Integer> works"), "A Map<String, Integer> works");
  assert.equal(toMarkdown(undefined), "");
});

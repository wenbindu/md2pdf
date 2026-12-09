import assert from "node:assert/strict";
import test from "node:test";
import { emphasisEdit } from "../public/emphasis.js";

test("toggles bold or italic and preserves headings and paragraph breaks", () => {
  for (const original of ["some text", "# Title\n\nBody", "one\n- two"]) {
    for (const mark of ["**", "_"]) {
      const add = emphasisEdit(original, 0, original.length, mark);
      const remove = emphasisEdit(add.insert, add.start, add.end, mark);
      assert.equal(add.insert.slice(0, remove.from) + remove.insert + add.insert.slice(remove.to), original);
    }
  }
});

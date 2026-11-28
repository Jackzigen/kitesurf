// Copyright (c) 2026 Cloudflare, Inc.
// Licensed under the Apache 2.0 license found in the LICENSE file or at:
// https://opensource.org/licenses/Apache-2.0

import { expect, test } from "./harness";
import { setContent } from "./set-content";

test("a page script builds a table with createCaption, createTHead and createTBody", async ({
  page,
}) => {
  await setContent(
    page,
    `<table id=t><tr><td>x</td></tr></table>
    <script>
      const t = document.getElementById("t");
      t.createTFoot().insertRow().insertCell().textContent = "foot";
      t.createTHead().insertRow().insertCell().textContent = "head";
      t.createCaption().textContent = "caption";
      t.createTBody().insertRow().insertCell().textContent = "body";
    </script>`,
  );

  const result = await page.evaluate(() => {
    const t = document.getElementById("t") as HTMLTableElement;
    return {
      children: Array.from(t.children, (c) => c.localName),
      caption: t.caption?.textContent,
      tBodies: t.tBodies.length,
      sameTBodies: t.tBodies === t.tBodies,
      rows: Array.from(t.rows, (r) => [r.textContent, r.rowIndex, r.sectionRowIndex]),
    };
  });

  expect(result).toEqual({
    children: ["caption", "thead", "tbody", "tbody", "tfoot"],
    caption: "caption",
    tBodies: 2,
    sameTBodies: true,
    rows: [
      ["head", 0, 0],
      ["x", 1, 0],
      ["body", 2, 0],
      ["foot", 3, 0],
    ],
  });
});

test("the caption, tHead and tFoot setters check the new value", async ({ page }) => {
  await setContent(page, "<table id=t><tbody><tr><td>x</td></tr></tbody></table>");

  const errors = await page.evaluate(() => {
    const t = document.getElementById("t") as HTMLTableElement;
    const name = (f: () => void) => {
      try {
        f();
        return "ok";
      } catch (e) {
        return (e as Error).name;
      }
    };
    return [
      name(() => (t.caption = document.createElement("div") as never)),
      name(() => (t.tHead = document.createElement("tbody") as HTMLTableSectionElement)),
      name(() => (t.tFoot = document.createElement("thead") as HTMLTableSectionElement)),
      name(() => (t.tHead = document.createElement("thead") as HTMLTableSectionElement)),
      t.tHead?.nextElementSibling?.localName,
    ];
  });

  expect(errors).toEqual([
    "TypeError",
    "HierarchyRequestError",
    "HierarchyRequestError",
    "ok",
    "tbody",
  ]);
});

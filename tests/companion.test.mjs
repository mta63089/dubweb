import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

// Test the actual renderer geometry without importing Electron or React.
const source = await readFile(
  new URL("../src/companion-layout.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
});
const {
  normalizePosition,
  movePosition,
  companionLayout,
  avatarWidth,
  avatarHeight,
  gutter,
} = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const desktop = { width: 1500, height: 950 };

test("invalid persisted positions fall back safely, and out-of-range coordinates are clamped", () => {
  for (const value of [
    null,
    {},
    "bad",
    { x: Infinity, y: 0 },
    { x: 0, y: NaN },
  ])
    assert.deepEqual(normalizePosition(value), { x: 1, y: 1 });
  assert.deepEqual(normalizePosition({ x: -2, y: 4 }), { x: 0, y: 1 });
});
test("dragging past any edge clamps the companion to the screen", () => {
  assert.deepEqual(movePosition({ x: 0.5, y: 0.5 }, -5000, 5000, desktop), {
    x: 0,
    y: 1,
  });
  assert.deepEqual(movePosition({ x: 0.5, y: 0.5 }, 5000, -5000, desktop), {
    x: 1,
    y: 0,
  });
  assert.deepEqual(
    movePosition({ x: 0.5, y: 0.5 }, 50, 50, { width: 90, height: 90 }),
    { x: 0, y: 0 },
  );
});
test("overlay stays within desktop bounds and chooses the side with more vertical room", () => {
  for (const view of [
    desktop,
    { width: 1000, height: 680 },
    { width: 1920, height: 1080 },
  ]) {
    for (const x of [0, 0.25, 0.5, 0.75, 1])
      for (const y of [0, 0.25, 0.5, 0.75, 1]) {
        const l = companionLayout({ x, y }, view);
        assert.ok(
          l.left >= gutter &&
            l.left + avatarWidth <= view.width - gutter + 1e-8,
        );
        assert.ok(
          l.top >= gutter &&
            l.top + avatarHeight <= view.height - gutter + 1e-8,
        );
        assert.ok(
          l.panelLeft >= gutter &&
            l.panelLeft + l.panelWidth <= view.width - gutter + 1e-8,
        );
        assert.ok(l.available >= 0);
        const above = l.top - gutter - 6;
        const below = view.height - l.top - avatarHeight - gutter - 6;
        assert.ok(Math.abs(l.available - Math.max(above, below)) < 1e-8);
      }
  }
  assert.equal(companionLayout({ x: 1, y: 1 }, desktop).below, false);
  assert.equal(companionLayout({ x: 0, y: 0 }, desktop).below, true);
});

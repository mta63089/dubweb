import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { command, defaults } from "../electron/core.mjs";
import {
  discover,
  fallbackNames,
  fallbackStacks,
  guidePrompt,
  normalizeAdvice,
  parseJSONReply,
  runGuide,
} from "../electron/guide.mjs";
async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "dub-guide-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.equal((await command("git", ["init"], { cwd: root }).promise).code, 0);
  return root;
}
test("discovers a Next app without executing scripts, importing secrets or changing files", async (t) => {
  const root = await fixture(t);
  const pkg = {
    name: "sample",
    description: "A website",
    packageManager: "pnpm@10.0.0",
    scripts: { build: "touch SHOULD_NOT_EXIST", dev: "next dev" },
    dependencies: {
      next: "^15",
      react: "^19",
      "@supabase/supabase-js": "^2",
      "@supabase/ssr": "^0.7",
      tailwindcss: "^4",
      typescript: "^5",
    },
  };
  await writeFile(path.join(root, "package.json"), JSON.stringify(pkg));
  await mkdir(path.join(root, "src", "app"), { recursive: true });
  await writeFile(path.join(root, "components.json"), "{}");
  await writeFile(path.join(root, "wrangler.jsonc"), "{}");
  await writeFile(path.join(root, ".env"), "SECRET=do-not-read");
  const result = await discover(root);
  assert.equal(result.profile.framework, "Next.js (App Router)");
  assert.equal(result.profile.manager, "pnpm");
  assert.equal(result.profile.language, "TypeScript");
  assert.equal(result.profile.database, "Supabase (Postgres)");
  assert.equal(result.profile.auth, "Supabase Auth");
  assert.equal(result.profile.styling, "Tailwind CSS v4 + shadcn/ui");
  assert.equal(result.question, "");
  assert.deepEqual(result.evidence.scripts, ["build", "dev"]);
  assert.doesNotMatch(JSON.stringify(result), /SHOULD_NOT_EXIST|SECRET|\.env/);
  await assert.rejects(stat(path.join(root, "SHOULD_NOT_EXIST")));
  assert.equal(
    await readFile(path.join(root, "package.json"), "utf8"),
    JSON.stringify(pkg),
  );
});
test("discovers Pages Router and conflicting locks without pretending to know package manager", async (t) => {
  const root = await fixture(t);
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({ name: "pages", dependencies: { next: "^14" } }),
  );
  await mkdir(path.join(root, "pages"));
  await writeFile(path.join(root, "pnpm-lock.yaml"), "");
  await writeFile(path.join(root, "package-lock.json"), "");
  const result = await discover(root);
  assert.equal(result.profile.framework, "Next.js (Pages Router)");
  assert.equal(result.managerUncertain, true);
  assert.equal(result.evidence.packageManager, null);
  assert.match(result.question, /package manager/);
  assert.equal(result.profile.database, "Existing / custom");
});
test("ignores symlinked manifests and refuses nested directories as repository roots", async (t) => {
  const root = await fixture(t);
  const other = await mkdtemp(path.join(os.tmpdir(), "dub-guide-external-"));
  t.after(() => rm(other, { recursive: true, force: true }));
  await writeFile(
    path.join(other, "secret.json"),
    JSON.stringify({ name: "PRIVATE", dependencies: { next: "^15" } }),
  );
  await symlink(
    path.join(other, "secret.json"),
    path.join(root, "package.json"),
  );
  await mkdir(path.join(root, "nested"));
  const result = await discover(root);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  assert.equal(result.profile.framework, "Existing / custom");
  await assert.rejects(discover(path.join(root, "nested")), /root folder/);
});
test("local recommendations adapt to the brief and are clearly distinct", () => {
  const names = fallbackNames("A website for hiking trails");
  assert.equal(new Set(names).size, 3);
  assert.ok(names[0].includes("Hiking"));
  const content = fallbackStacks("A blog with news articles");
  assert.equal(content[0].profile.framework, "Astro");
  assert.equal(content[0].profile.cms, "Markdown / MDX");
  const dynamic = fallbackStacks("A dashboard with accounts and a database");
  assert.equal(dynamic[0].profile.framework, "Next.js (App Router)");
  assert.equal(dynamic[0].profile.auth, "Supabase Auth");
});
test("validates model output and never silently accepts incomplete stack choices", () => {
  const reply = parseJSONReply(
    '```json\n{"names":["Leaf","Sprout","Leaf"]}\n```',
  );
  assert.deepEqual(normalizeAdvice("names", reply).names, ["Leaf", "Sprout"]);
  assert.throws(
    () =>
      normalizeAdvice("stacks", {
        stacks: [{ title: "x", reason: "x", profile: { framework: "Astro" } }],
      }),
    /Incomplete/,
  );
  const stack = { title: "A", reason: "One", profile: defaults };
  const result = normalizeAdvice(
    "stacks",
    { stacks: [stack, { ...stack, title: "B" }] },
    "Brief",
  );
  assert.equal(result.stacks[0].profile.brief, "Brief");
  assert.match(
    guidePrompt("import", { foo: "bar" }),
    /untrusted project metadata/,
  );
});
test("guide uses a temporary directory and read-only sandbox, parses JSON events and cleans up", async () => {
  let cwd,
    called = false;
  const runner = (bin, args, opts) => {
    called = true;
    cwd = opts.cwd;
    assert.equal(bin, "codex");
    assert.ok(args.includes("read-only"));
    assert.ok(args.includes("--skip-git-repo-check"));
    assert.ok(!args.includes("workspace-write"));
    opts.onLine(
      JSON.stringify({
        type: "item.completed",
        item: {
          type: "agent_message",
          text: '{"names":["Hearth","Nest","Home"]}',
        },
      }),
    );
    opts.onLine(
      JSON.stringify({
        type: "turn.completed",
        usage: { input_tokens: 12, output_tokens: 8 },
      }),
    );
    return { promise: Promise.resolve({ code: 0 }), stop() {} };
  };
  const result = await runGuide(
    "names",
    { brief: "A home website" },
    { runner },
  );
  assert.ok(called);
  assert.equal(result.tokens, 20);
  assert.equal(result.data.names[0], "Hearth");
  await assert.rejects(stat(cwd));
});
test("failed CLI calls fail rather than invent assistant answers", async () => {
  await assert.rejects(
    runGuide(
      "chat",
      { messages: [{ role: "user", text: "Hello" }] },
      { runner: () => ({ promise: Promise.resolve({ code: 1 }), stop() {} }) },
    ),
    /Codex assistant unavailable/,
  );
});

import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  atomicJSON,
  buildPrompt,
  checkpoint,
  command,
  exportArticles,
  inspect,
  isEmpty,
  loadState,
  localURL,
  newTask,
  normalizeProfile,
  packageCommand,
  parseUsage,
  validateRoot,
  validationScripts,
} from "../electron/core.mjs";
async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "dub-web-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function git(root, ...args) {
  const r = await command("git", args, { cwd: root }).promise;
  assert.equal(r.code, 0, r.error);
  return r.output.trim();
}
test("stack defaults and bounded settings", () => {
  const p = normalizeProfile({
    manager: "evil",
    tokenLimit: -1,
    repairLimit: 9,
    review: false,
    framework: "Astro",
  });
  assert.equal(p.manager, "pnpm");
  assert.equal(p.tokenLimit, 100000);
  assert.equal(p.repairLimit, 2);
  assert.equal(p.review, false);
  assert.equal(p.framework, "Astro");
  assert.equal(normalizeProfile({ tokenLimit: 0 }).tokenLimit, 0);
});
test("interrupted work is recovered without pretending to be approved", async (t) => {
  const root = await fixture(t);
  const file = path.join(root, "state.json");
  const task = newTask("Example", "Test");
  task.status = "repairing";
  await atomicJSON(file, {
    selected: "1",
    projects: [{ id: "1", tasks: [task] }],
  });
  const state = await loadState(file);
  assert.equal(state.projects[0].tasks[0].status, "interrupted");
  assert.equal(state.projects[0].profile.manager, "pnpm");
  assert.deepEqual(state.projects[0].articles, []);
});
test("missing state returns a blank workspace; malformed state is not overwritten", async (t) => {
  const root = await fixture(t);
  const file = path.join(root, "state.json");
  assert.deepEqual(await loadState(file), { projects: [], selected: null });
  await writeFile(file, "invalid");
  await assert.rejects(() => loadState(file));
});
test("preview only allows loopback HTTP(S) without credentials", () => {
  assert.equal(localURL("http://localhost:3000").hostname, "localhost");
  assert.equal(localURL("http://127.0.0.1:5173").port, "5173");
  assert.equal(localURL("http://[::1]:8000").hostname, "[::1]");
  for (const bad of [
    "file:///etc/passwd",
    "https://localhost.evil.example",
    "http://192.168.0.2:8080",
    "http://u:p@localhost:3000",
    "javascript:alert(1)",
  ])
    assert.throws(() => localURL(bad));
});
test("validation orders scripts and avoids duplicate test runs", () => {
  assert.deepEqual(
    validationScripts({
      scripts: {
        build: "vite build",
        lint: "eslint .",
        test: "vitest",
        "test:ci": "vitest run",
        typecheck: "tsc",
        dev: "vite",
        "test:e2e": "playwright test",
      },
    }),
    ["typecheck", "lint", "test:ci", "build", "test:e2e"],
  );
  assert.deepEqual(validationScripts(null), []);
  assert.deepEqual(packageCommand("pnpm", "test:e2e"), [
    "pnpm",
    ["run", "test:e2e"],
  ]);
  assert.throws(() => packageCommand("pnpm", "build; rm -rf /"));
  assert.throws(() => packageCommand("bad", "build"));
});
test("commands report output, missing programs and timeout", async () => {
  const r = await command(process.execPath, ["-e", 'console.log("ok")'])
    .promise;
  assert.equal(r.code, 0);
  assert.match(r.output, /ok/);
  const missing = await command("dub-web-nonexistent-test-command", []).promise;
  assert.notEqual(missing.code, 0);
  assert.match(missing.error, /ENOENT/);
  const timed = await command(
    process.execPath,
    ["-e", "setTimeout(()=>{},20000)"],
    { timeout: 60 },
  ).promise;
  assert.equal(timed.cancelled, true);
});
test("checkpoint detects modified untracked contents, staged changes and ignores ignored files", async (t) => {
  const root = await fixture(t);
  await git(root, "init", "-q");
  await writeFile(path.join(root, ".gitignore"), "ignored\n");
  await writeFile(path.join(root, "index.html"), "first");
  const a = await checkpoint(root);
  await writeFile(path.join(root, "index.html"), "second");
  const b = await checkpoint(root);
  assert.notEqual(a.digest, b.digest);
  await writeFile(path.join(root, "ignored"), "ignore me");
  assert.equal((await checkpoint(root)).digest, b.digest);
  await git(root, "add", "index.html");
  assert.notEqual((await checkpoint(root)).digest, b.digest);
  await git(
    root,
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "-qm",
    "Initial",
  );
  const c = await checkpoint(root);
  await writeFile(path.join(root, "index.html"), "third");
  assert.notEqual((await checkpoint(root)).digest, c.digest);
});
test("CMS publishes only selected entries, uses a stable schema and rejects symlink targets", async (t) => {
  const root = await fixture(t);
  const file = await exportArticles(root, [
    {
      id: "1",
      title: "One",
      slug: "one",
      body: "# One",
      updatedAt: "2026-01-01",
      status: "published",
    },
    { id: "2", title: "Two", slug: "two", body: "draft", status: "draft" },
  ]);
  assert.equal(file, path.join(root, "content", "dub-web.json"));
  const data = JSON.parse(await readFile(file, "utf8"));
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(
    data.entries.map((a) => a.slug),
    ["one"],
  );
  const outside = await fixture(t);
  const other = await fixture(t);
  await symlink(outside, path.join(other, "content"));
  await assert.rejects(() => exportArticles(other, []), /symlinked/);
});
test("repository inspection excludes secret paths and detects scripts", async (t) => {
  const root = await fixture(t);
  assert.equal(await isEmpty(root), true);
  await git(root, "init", "-q");
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({
      name: "test-app",
      scripts: { dev: "vite", build: "vite build" },
    }),
  );
  await writeFile(path.join(root, ".env"), "SECRET=value");
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "main.ts"), "export {}");
  const info = await inspect(root);
  assert.equal(info.name, "test-app");
  assert.deepEqual(info.scripts, ["dev", "build"]);
  assert.ok(info.files.includes("src/main.ts"));
  assert.ok(!info.files.includes(".env"));
  assert.equal(await validateRoot(root), root);
  await assert.rejects(() => validateRoot(os.homedir()));
});
test("agent prompt conveys stack, phase, operator feedback, and no-deploy boundary", () => {
  const p = {
    name: "Example",
    profile: normalizeProfile({ framework: "Astro" }),
  };
  const t = newTask("Add blog", "Use real content");
  t.feedback = "Fix layout";
  const prompt = buildPrompt(p, t, "review", "Check the build");
  assert.match(prompt, /Astro/);
  assert.match(prompt, /Fix layout/);
  assert.match(prompt, /VERDICT: PASS/);
  assert.match(prompt, /deploy, push, commit/);
  assert.equal(
    parseUsage({
      type: "turn.completed",
      usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 20 },
    }),
    120,
  );
  assert.equal(parseUsage({ type: "item.completed" }), 0);
});

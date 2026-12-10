# dub-web

A local-first, AI-assisted website development workbench in the dub suite. Build and iterate on actual websites with Codex, inspect local previews, run verification and repairs, and explicitly approve changes.

**Current release:** 0.3.0 · [Changelog](CHANGELOG.md)

## Getting started

Requirements: Linux desktop (developed for the Ubuntu workflow), Node.js 22+, pnpm, Git, and an installed and authenticated Codex CLI. Other OS support has not been tested. The app invokes programs from its inherited PATH; launch from the same shell that can run `codex login status`.

```bash
pnpm install
pnpm test
pnpm desktop:check
pnpm lint
pnpm build
pnpm desktop
```

For day-to-day app development, `pnpm desktop:dev` rebuilds the renderer and launches Electron. It is not a hot-reload command. The desktop window requires Electron; `pnpm dev` is browser-only and does not grant local project access. On pnpm releases which restrict install scripts, approve the Electron and esbuild build scripts if required (`pnpm approve-builds`), then install again. The repository includes a pnpm configuration allowing these two scripts.

## Your first workspace

- Choose **New website** or **Existing repository**. New projects go through four screens: describe the idea, select or enter a name, choose one of the recommended stacks, and select an empty folder. You can expand fine-tuning on the stack screen, or change individual preferences in Project settings later.
- Tangle asks Codex for name and stack suggestions using the local login. If Codex is unavailable or you skip its request, the wizard uses clearly labeled local suggestions. Name suggestions are not trademark or domain checks.
- For an import, choose the root of an existing trusted Git repository. dub-web inspects root package metadata, lockfiles, common config filenames and router folders without executing scripts or modifying the project. Codex interprets this evidence and can ask one additional question; unknown tooling is marked existing/custom rather than overwritten. If the package manager cannot be determined, select it before importing. An import starts with an empty backlog; a new workspace gets an initial build directive. Stack preferences guide Codex; they are not hard-coded framework installers or migrations.
- Run the queue. It checks Codex login and Git, invokes Codex in workspace-write mode, detects validation scripts from the root `package.json`, runs them, and optionally requests an independent read-only review. A failed verification or review triggers bounded repair attempts. A successful result waits for operator approval before another directive is allowed to run in that working tree.
- If Codex cannot install dependencies inside its sandbox, use **Install deps** yourself in the Overview/Repository panel, then requeue the failed/interrupted task. Codex uses your current local account configuration, not an embedded API key. Service limits and permissions still apply.
- Start your website's `dev` script from Live preview; set the actual loopback address/port printed in the activity panel. Open the separate sandboxed preview window in desktop, tablet, or mobile size; capture a screenshot when it has loaded. The app does not infer the port or provision remote hosting.
- Inspect each directive's evidence and approve, request changes, or reject. Approval checks a working-tree fingerprint. It is **not** a Git commit, backup, or deployment. Rejection does not revert files; inspect and clean up the working tree manually before continuing. Commit your changes in Git normally when ready.

## What is included

| Area | Working implementation |
| --- | --- |
| Project management | Multiple saved projects, new or imported Git workspaces, per-project stack preferences and brief |
| Framework preferences | Next.js App Router, React/Vite, Astro, SvelteKit, Nuxt, Vue/Vite, Remix/React Router, plain HTML/CSS/JS, custom |
| Tools | TypeScript/JavaScript, Tailwind/shadcn, CSS modules, Radix, MUI, DaisyUI, database/auth/hosting/CMS preferences, pnpm/npm/yarn/bun |
| Agent loop | Local Codex CLI JSON events, persisted backlog, progress, bounded automatic repair, soft reported token limit, stop, explicit requeue, optional independent review |
| Verification | Detect `typecheck`, `lint`, `test:ci` or `test`, `build`, and `test:e2e`; require a build script. Missing optional checks are not treated as passed. |
| Approval | Evidence and feedback, explicit decisions, SHA-256 fingerprint of tracked diffs, staged changes and untracked file contents; changed candidate cannot be approved |
| Repository | Git status, detected scripts, filtered file path index, dependency installation, manual checks, open folder |
| Preview | One managed dev process, sandboxed separate preview window, selectable viewport, manual screenshots stored outside the project |
| Content studio | Local draft/published Markdown entries, unique slugs, explicit JSON export, optional agent directive to integrate content into the website |
| Guided creation | Animated four-step wizard, contextual Codex name and stack suggestions, local fallback, optional manual fine-tuning |
| Repository discovery | Read-only package/config detection, AI interpretation of bounded metadata, one question if needed |
| Companion | Floating animated Tangle ghost, draggable position, contextual phase/status tips, dismissible bubble and on-demand project-aware Codex chat |
| Branding | Coral web-ghost mascot SVG and PNG, matching window/taskbar icon, warm off-white workspace with lavender accents |

## Meet Tangle

Tangle is the visual face of the development workflow. Its status messages reflect the selected project's current phase, pending reviews and failures. Click the floating ghost to open or close a small chat panel, or drag it to another part of the workspace. Its position is remembered on this device. With keyboard focus on the ghost, use arrow keys to move it, Home to restore the bottom-right corner, or Enter/Space to toggle chat. The reset-position button in chat also restores the default. Routine tips disappear after ten seconds, while pending approval or failure tips remain until dismissed. Its expressions follow actual development and assistant activity; reduced-motion preferences disable animation. The conversation is scoped to the selected project and is retained while that companion instance is mounted, not across app restarts or project switches.

Chat is advisory, not a continuation of the active development CLI thread. It receives a bounded project profile, recent task reports/feedback, and the recent conversation; it does not receive the complete repository, raw activity log or environment files. Recommendations and chat use separate read-only Codex calls in a temporary directory, with a 90-second timeout; a single advisory call can be active at a time. They may use account quota independently of the development-run soft limit. Successful project chat usage is added to the project's reported token total. To make actual changes, use the development queue. Imported repository discovery is intentionally limited to root metadata and common layout signals; complex monorepos and non-Node projects may need clarification or adapters. Project metadata and chat context are sent through your Codex account, so avoid putting secrets in briefs, task reports or chat.

## Content studio

The studio works without a hosted CMS. Draft and publish entries locally, then click **Export published** to produce `content/dub-web.json`. Export overwrites the previous export (only published entries are exported). Your website must explicitly read this schema; clicking Publish is not a deployment. The **Queue content integration** button asks Codex to implement an article listing/detail renderer with appropriate Markdown sanitation and tests. The selected CMS preference (Payload, Sanity, Strapi, etc.) is a stack preference only; external CMS provisioning and credential management are not implemented.

## Safety and limitations

- Import trusted repositories only. The app's package-script, install and dev-process runners execute as your local account. Codex uses its own sandbox and never-ask approval mode; no dangerous full-access flag is passed. The preview is isolated from privileged IPC and only top-level same-origin loopback navigation is permitted; it is not a complete network sandbox, and your website may fetch external resources. Do not import arbitrary repositories or execute unknown project scripts.
- No automatic commits, pushes, deployments, rollbacks, or database provisioning. Create a Git commit or other backup before significant changes. Approval fingerprints exclude ignored files and do not preserve restorable snapshots. Submodule contents and generated ignored files are not covered as full independent snapshots.
- A run pauses on its first approved-candidate, failure or interruption; review and resolve it before continuing. The soft token cap is checked after a Codex turn and may be exceeded during that turn. Reported usage depends on the CLI JSON events; it is not a billing calculator. Restarting dub-web marks active tasks interrupted. Requeueing starts a fresh Codex invocation with saved feedback, not a resumed CLI thread.
- Supported automatic verification is for root Node/package.json projects. Non-Node backends, monorepos, remote CMS systems, deployment providers, image/asset generation, Playwright visual regression, Lighthouse, and automatic screenshot analysis need adapters or additional implementation. There is no shared hash-based prompt/cache reuse yet.
- State, bounded activity logs, task evidence and captures persist under Electron's local `userData` path. Logs may contain output produced by your scripts or agent, so avoid printing credentials. There is no cloud sync or production CMS authentication.

## Repository layout

```text
assets/           Editable SVG mascot and PNG application icon
electron/         Privileged process, IPC preload, reusable controller helpers
src/              React + TypeScript renderer and Tailwind v4 theme
tests/            Dependency-free Node tests for controller helpers
```

### Release validation

The release was generated in an environment without npm registry access, Electron, or an authenticated local Codex CLI. The 17 controller and guide tests, three companion geometry tests, Electron source syntax checks, and TypeScript syntax transpilation passed. Full dependency installation, TypeScript typechecking, ESLint, Vite build, GUI and live Codex integration must be verified locally. The patch does not alter dependencies or the existing lockfile.

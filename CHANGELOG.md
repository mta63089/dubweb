# Changelog

## 0.2.0 — Guided studio and Tangle

- Replaced the crowded creation dialog with an animated idea → name → stack → folder flow, optional stack fine-tuning and explicit local fallbacks when AI is unavailable or skipped.
- Added read-only repository discovery based on package manifests, lockfiles and common configuration/layout hints; existing repositories skip the new-project wizard. Unknown services stay existing/custom, with clarification when needed.
- Added Tangle, a new lavender spider mascot, contextual task/status tips, dismissible bubble and collapsible project-aware advisory chat. Chat uses a separate read-only Codex call, not the active development thread.
- Reworked the workspace with warm off-white surfaces, lavender accents, lighter navigation and a collapsed-by-default activity log. Added keyboard navigation and reduced-motion support to the wizard.
- Retained existing persisted projects, task execution, verification, approval, previews and content studio. Added seven guide/discovery tests. Full GUI and authenticated Codex integration remain unverified.

## 0.1.0 — Initial dub-web workbench

- Created a separate Electron/React/TypeScript/Vite desktop application with a Tailwind CSS v4 theme and original dub-suite spider branding.
- Added persistent project selection, new/import workspace flows, stack profiles, project briefs, directives, activity logs and token reporting.
- Added local Codex CLI development, verification, bounded repair and independent read-only review, with human approval and working-tree fingerprint checks. Interrupted/failed tasks may be requeued; no automatic commits or rollbacks.
- Added root package-script detection, Git inspection, filtered repository paths, dependency installation and manual verification.
- Added development server control, separate sandboxed loopback preview, three viewport sizes and manual screenshot capture.
- Added opt-in content studio integration, Markdown drafts and publication status, and explicit JSON export.
- Added 10 dependency-free tests and launch/setup documentation. Full desktop build and live integration remain unverified because package downloads and Codex are unavailable in the generation environment.

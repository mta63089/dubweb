import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleAlert,
  Code2,
  FileCode2,
  FolderOpen,
  GitBranch,
  Globe2,
  Layers3,
  LayoutDashboard,
  ListTodo,
  Menu,
  Monitor,
  PanelRight,
  Play,
  Plus,
  RefreshCw,
  ScanEye,
  Settings2,
  Smartphone,
  Square,
  Tablet,
  Terminal,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import logo from "../assets/spider.svg";
import { Companion, ProjectWizard } from "./guide";
import type {
  Article,
  Capture,
  DubAPI,
  Inspection,
  Profile,
  Project,
  State,
  Task,
} from "./types";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "queue", label: "Development queue", icon: ListTodo },
  { id: "preview", label: "Live preview", icon: Monitor },
  { id: "files", label: "Repository", icon: GitBranch },
  { id: "cms", label: "Content studio", icon: BookOpen },
  { id: "settings", label: "Project settings", icon: Settings2 },
] as const;
type Section = (typeof sections)[number]["id"];
const descriptions: Record<Section, string> = {
  overview: "Your website, development workflow, and quality at a glance.",
  queue: "Direct the agent, review validated changes, and manage the backlog.",
  preview:
    "Run your local website and inspect desktop, tablet, and mobile layouts.",
  files: "Inspect the selected Git workspace and available project scripts.",
  cms: "Manage project-local editorial content and export published entries.",
  settings: "Configure the stack and boundaries that guide every iteration.",
};
const fields: { key: keyof Profile; label: string; options: string[] }[] = [
  {
    key: "framework",
    label: "Framework",
    options: [
      "Next.js (App Router)",
      "React + Vite",
      "Astro",
      "SvelteKit",
      "Nuxt",
      "Vue + Vite",
      "Remix / React Router",
      "Plain HTML / CSS / JS",
      "Existing / custom",
    ],
  },
  { key: "language", label: "Language", options: ["TypeScript", "JavaScript"] },
  {
    key: "styling",
    label: "UI / styling",
    options: [
      "Tailwind CSS v4 + shadcn/ui",
      "Tailwind CSS v4",
      "CSS Modules",
      "Vanilla CSS",
      "Radix UI",
      "Material UI",
      "DaisyUI",
      "Existing / custom",
    ],
  },
  {
    key: "database",
    label: "Database",
    options: [
      "None",
      "Supabase (Postgres)",
      "PostgreSQL",
      "SQLite",
      "Cloudflare D1",
      "MongoDB",
      "MySQL",
      "Firebase",
      "Existing / custom",
    ],
  },
  {
    key: "auth",
    label: "Authentication",
    options: [
      "None",
      "Supabase Auth",
      "Auth.js",
      "Better Auth",
      "Clerk",
      "Firebase Auth",
      "Existing / custom",
    ],
  },
  {
    key: "hosting",
    label: "Deployment target",
    options: [
      "Cloudflare Workers",
      "Cloudflare Pages",
      "Self-hosted Docker",
      "Netlify",
      "Vercel",
      "GitHub Pages",
      "AWS",
      "None / undecided",
    ],
  },
  {
    key: "cms",
    label: "Content integration",
    options: [
      "None",
      "dub-web local content",
      "Markdown / MDX",
      "Payload CMS",
      "Sanity",
      "Strapi",
      "Directus",
      "WordPress headless",
      "Existing / custom",
    ],
  },
  {
    key: "manager",
    label: "Package manager",
    options: ["pnpm", "npm", "yarn", "bun"],
  },
];
const labels: Record<string, string> = {
  queued: "Queued",
  building: "Building",
  checking: "Checking",
  repairing: "Repairing",
  reviewing: "AI review",
  approval: "Needs approval",
  approved: "Approved",
  failed: "Failed",
  interrupted: "Paused",
  rejected: "Rejected",
};
const emptyArticle = {
  title: "",
  slug: "",
  body: "",
  status: "draft" as const,
};
function Button({
  children,
  onClick,
  disabled = false,
  variant = "default",
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "default" | "primary" | "ghost" | "danger";
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn ${variant} ${className}`}
    >
      {children}
    </button>
  );
}
function Badge({ status }: { status: string }) {
  return (
    <span className={`status ${status}`}>
      <i />
      {labels[status] ?? status}
    </span>
  );
}
function Panel({
  title,
  detail,
  children,
  action,
}: {
  title: string;
  detail?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className='panel'>
      <div className='panel-head'>
        <div>
          <h2>{title}</h2>
          {detail && <p>{detail}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
function Empty({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className='empty'>
      {icon}
      <div>{children}</div>
    </div>
  );
}
function ProfileForm({
  profile,
  setProfile,
  advanced = true,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
  advanced?: boolean;
}) {
  return (
    <>
      <div className='field-grid'>
        {fields.map((f) => (
          <label key={f.key}>
            {f.label}
            <select
              value={String(profile[f.key])}
              onChange={(e) =>
                setProfile({ ...profile, [f.key]: e.target.value })
              }
            >
              {[...new Set([...f.options, String(profile[f.key])])].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <label>
        Project brief
        <textarea
          rows={5}
          value={profile.brief}
          onChange={(e) => setProfile({ ...profile, brief: e.target.value })}
          placeholder='Purpose, audience, features, visual direction, requirements, constraints...'
        />
      </label>
      {advanced && (
        <div className='field-grid'>
          <label>
            Soft token limit per run (0 = unlimited)
            <input
              type='number'
              min={0}
              max={10000000}
              value={profile.tokenLimit}
              onChange={(e) =>
                setProfile({ ...profile, tokenLimit: Number(e.target.value) })
              }
            />
          </label>
          <label>
            Automatic repair attempts
            <input
              type='number'
              min={0}
              max={5}
              value={profile.repairLimit}
              onChange={(e) =>
                setProfile({ ...profile, repairLimit: Number(e.target.value) })
              }
            />
          </label>
          <label className='checkbox'>
            <input
              type='checkbox'
              checked={profile.review}
              onChange={(e) =>
                setProfile({ ...profile, review: e.target.checked })
              }
            />
            Require independent read-only AI review
          </label>
        </div>
      )}
    </>
  );
}
type Runner = (fn: () => Promise<unknown>) => Promise<void>;
function App() {
  const api = window.dub;
  const [state, setState] = useState<State>({
    projects: [],
    selected: null,
    busy: null,
    dev: null,
  });
  const [section, setSection] = useState<Section>("overview");
  const [create, setCreate] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [logsOpen, setLogsOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  const invoke: Runner = useCallback(async (fn) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => {
    if (!api) return;
    const unsub = api.subscribe(setState);
    void api
      .state()
      .then(setState)
      .catch((e) => setError(String(e)));
    return unsub;
  }, [api]);
  const p = state.projects.find((x) => x.id === state.selected);
  const busy = Boolean(state.busy);
  const pending = p?.tasks.filter((t) => t.status === "approval").length ?? 0;
  const blocked = Boolean(
    p?.tasks.some((t) =>
      ["approval", "failed", "interrupted"].includes(t.status),
    ),
  );
  const queued = p?.tasks.filter((t) => t.status === "queued").length ?? 0;
  if (!api)
    return (
      <div className='fatal'>
        <h1>
          dubweb<span>.</span>
        </h1>
        <p>
          Open the Electron application with <code>pnpm desktop:dev</code>.
          Browser-only mode does not have local project access.
        </p>
      </div>
    );
  return (
    <div className={`app-shell ${navOpen ? "" : "nav-closed"}`}>
      <aside className='sidebar' inert={create}>
        <div className='brand'>
          <div
            className='brand-icon'
            style={{ backgroundImage: `url(${logo})` }}
          />
          <span>
            dubweb<b>.</b>
          </span>
          <span className='suite-tag'>STUDIO</span>
        </div>
        <div className='workspace'>
          <div className='eyebrow'>WORKSPACES</div>
          <div className='project-switch'>
            <div className='project-symbol'>
              <Globe2 size={17} />
            </div>
            <select
              aria-label='Select project'
              value={p?.id ?? ""}
              onChange={(e) => {
                void invoke(() => api.select(e.target.value));
                setSection("overview");
              }}
            >
              <option value='' disabled>
                No project selected
              </option>
              {state.projects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>
          <Button
            className='new-project'
            onClick={() => setCreate(true)}
            disabled={busy}
          >
            <Plus size={16} /> New workspace
          </Button>
        </div>
        <div className='eyebrow nav-label'>DEVELOPMENT</div>
        <nav>
          {sections.map((s) => (
            <button
              key={s.id}
              disabled={!p}
              className={`nav-button ${section === s.id ? "selected" : ""}`}
              onClick={() => setSection(s.id)}
            >
              <s.icon size={18} />
              <span>{s.label}</span>
              {s.id === "queue" && pending > 0 && <em>{pending}</em>}
            </button>
          ))}
        </nav>
        <div className='sidebar-foot'>
          <span className='small-dot' /> Local workspace{" "}
          <span className='version'>v0.3.0</span>
        </div>
      </aside>
      <main className='main' inert={create}>
        <header className='topbar'>
          <div className='crumb'>
            <Button variant='ghost' onClick={() => setNavOpen((v) => !v)}>
              <Menu size={18} />
            </Button>
            <span>Workspace</span>
            <span>/</span>
            <strong>{p?.name ?? "Welcome"}</strong>
          </div>
          <div className='inline'>
            <span className={`engine-status ${busy ? "running" : ""}`}>
              <i />
              {state.busy?.phase ?? "Engine idle"}
            </span>
            <Button variant='ghost' onClick={() => setLogsOpen((v) => !v)}>
              <PanelRight size={18} />
            </Button>
            {busy ? (
              <Button
                variant='danger'
                onClick={() => void invoke(() => api.stop())}
                disabled={state.busy?.stopping}
              >
                <Square size={13} /> Stop
              </Button>
            ) : (
              <Button
                variant='primary'
                disabled={!p || !queued || blocked}
                onClick={() => void invoke(() => api.run(false))}
              >
                <Play size={15} /> Run queue
              </Button>
            )}
          </div>
        </header>
        {error && (
          <div role='alert' className='banner error'>
            <CircleAlert size={18} />
            <span>{error}</span>
            <button aria-label='Dismiss error' onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}
        {notice && (
          <div role='status' className='banner success'>
            <Check size={18} />
            <span>{notice}</span>
            <button aria-label='Dismiss notice' onClick={() => setNotice("")}>
              <X size={17} />
            </button>
          </div>
        )}
        <div className='work-area'>
          <div className='page'>
            {!p ? (
              <div className='welcome'>
                <div
                  className='welcome-logo'
                  style={{ backgroundImage: `url(${logo})` }}
                />
                <div className='eyebrow'>YOUR WEBSITE, YOUR WAY</div>
                <h1>
                  Every website starts
                  <br />
                  with an <span>idea.</span>
                </h1>
                <p>
                  Tell Tangle what you want to make, or bring an existing
                  repository. We’ll take it from there, one decision at a time.
                </p>
                <Button variant='primary' onClick={() => setCreate(true)}>
                  <Plus size={17} /> Start building <ArrowRight size={17} />
                </Button>
                <div className='welcome-features'>
                  <span>
                    <Code2 size={16} /> Real source code
                  </span>
                  <span>
                    <CheckCircle2 size={16} /> Verified changes
                  </span>
                  <span>
                    <GitBranch size={16} /> Local Git
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className='page-title'>
                  <div>
                    <div className='eyebrow'>
                      {p.name.toUpperCase()} / STUDIO
                    </div>
                    <h1>{sections.find((s) => s.id === section)?.label}</h1>
                    <p>{descriptions[section]}</p>
                  </div>
                  <Button onClick={() => void invoke(() => api.openFolder())}>
                    <FolderOpen size={16} /> Open folder
                  </Button>
                </div>
                <div key={`${p.id}:${section}`} className='page-body'>
                  {section === "overview" && (
                    <Overview
                      p={p}
                      setSection={setSection}
                      api={api}
                      invoke={invoke}
                      busy={busy}
                    />
                  )}{" "}
                  {section === "queue" && (
                    <Queue p={p} api={api} invoke={invoke} busy={busy} />
                  )}{" "}
                  {section === "preview" && (
                    <Preview
                      p={p}
                      api={api}
                      invoke={invoke}
                      dev={state.dev?.projectId === p.id}
                    />
                  )}{" "}
                  {section === "files" && (
                    <Files api={api} invoke={invoke} p={p} busy={busy} />
                  )}{" "}
                  {section === "cms" && (
                    <CMS
                      p={p}
                      api={api}
                      invoke={invoke}
                      notify={setNotice}
                      busy={busy}
                    />
                  )}{" "}
                  {section === "settings" && (
                    <Settings
                      p={p}
                      api={api}
                      invoke={invoke}
                      notify={setNotice}
                      busy={busy}
                    />
                  )}
                </div>
              </>
            )}
          </div>
          {logsOpen && p && (
            <Logs p={p} busy={busy} close={() => setLogsOpen(false)} />
          )}
        </div>
      </main>
      {!create && (
        <Companion
          key={p?.id ?? "welcome"}
          api={api}
          project={p}
          section={section}
          busy={state.busy}
          onQueue={() => setSection("queue")}
        />
      )}{" "}
      {create && (
        <ProjectWizard
          api={api}
          onClose={() => setCreate(false)}
          onDone={() => {
            setCreate(false);
            setSection("overview");
          }}
        />
      )}
    </div>
  );
}
function Overview({
  p,
  setSection,
  api,
  invoke,
  busy,
}: {
  p: Project;
  setSection: (s: Section) => void;
  api: DubAPI;
  invoke: Runner;
  busy: boolean;
}) {
  const approved = p.tasks.filter((t) => t.status === "approved").length;
  const waiting = p.tasks.filter((t) => t.status === "approval").length;
  const latest = [...p.tasks].reverse().find((t) => t.checks.length > 0);
  return (
    <>
      <div className='hero'>
        <div>
          <div className='eyebrow'>
            <span className='small-dot' /> LOCAL-FIRST DEVELOPMENT
          </div>
          <h2>{p.name}</h2>
          <p>
            {p.profile.brief ||
              "Your workspace is ready. Add a feature or start the initial build."}
          </p>
          <div className='inline'>
            <Button variant='primary' onClick={() => setSection("queue")}>
              <Plus size={15} /> Add directive
            </Button>
            <Button onClick={() => setSection("preview")}>
              <Monitor size={15} /> Open preview
            </Button>
          </div>
        </div>
        <div className='hero-mark'>
          <Globe2 size={116} strokeWidth={0.65} />
          <div className='orbit' />
        </div>
      </div>
      <div className='stat-grid'>
        {[
          { label: "Approved", value: approved, icon: CheckCircle2 },
          { label: "Awaiting review", value: waiting, icon: ScanEye },
          {
            label: "Queued",
            value: p.tasks.filter((t) => t.status === "queued").length,
            icon: ListTodo,
          },
          {
            label: "Reported tokens",
            value: p.tokens.toLocaleString(),
            icon: Activity,
          },
        ].map((s) => (
          <div className='stat' key={s.label}>
            <s.icon size={19} />
            <div className='stat-value'>{s.value}</div>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <div className='two-col'>
        <Panel
          title='Stack blueprint'
          detail='Preferences supplied to the coding agent'
          action={
            <Button variant='ghost' onClick={() => setSection("settings")}>
              <Settings2 size={16} />
            </Button>
          }
        >
          <div className='stack-list'>
            {fields.map((f) => (
              <div key={f.key}>
                <span>{f.label}</span>
                <strong>{String(p.profile[f.key])}</strong>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title='Verification' detail='Latest task evidence'>
          <div className='stack-list'>
            {latest ? (
              latest.checks.map((c) => (
                <div key={c.name}>
                  <span>{c.name}</span>
                  <span className={c.passed ? "pass" : "fail"}>
                    {c.passed ? "Passed" : "Failed"}
                  </span>
                </div>
              ))
            ) : (
              <Empty icon={<CheckCircle2 size={27} />}>
                No checks have run yet.
              </Empty>
            )}
          </div>
          <div className='panel-actions'>
            <Button
              disabled={busy}
              onClick={() => void invoke(() => api.install())}
            >
              <ArrowDownToLine size={15} /> Install deps
            </Button>
            <Button
              disabled={busy}
              onClick={() => void invoke(() => api.checks())}
            >
              <Check size={15} /> Run checks
            </Button>
          </div>
        </Panel>
      </div>
      <Panel
        title='Recent directives'
        action={
          <Button variant='ghost' onClick={() => setSection("queue")}>
            View queue <ArrowRight size={15} />
          </Button>
        }
      >
        {p.tasks.length ? (
          <div className='task-list'>
            {p.tasks
              .slice(-5)
              .reverse()
              .map((t) => (
                <div className='task-summary' key={t.id}>
                  <div>
                    <strong>{t.title}</strong>
                    <p>{t.description || "No additional instructions"}</p>
                  </div>
                  <Badge status={t.status} />
                </div>
              ))}
          </div>
        ) : (
          <Empty icon={<ListTodo size={28} />}>
            Add your first development directive.
          </Empty>
        )}
      </Panel>
    </>
  );
}
function Queue({
  p,
  api,
  invoke,
  busy,
}: {
  p: Project;
  api: DubAPI;
  invoke: Runner;
  busy: boolean;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const tasks = p.tasks.filter(
    (t) =>
      filter === "all" ||
      (filter === "open"
        ? !["approved", "rejected"].includes(t.status)
        : t.status === filter),
  );
  const selected = p.tasks.find((t) => t.id === expanded);
  const pending = p.tasks.some((t) =>
    ["approval", "failed", "interrupted"].includes(t.status),
  );
  return (
    <>
      <Panel
        title='New directive'
        detail='Add a feature, fix, redesign, or engineering task.'
      >
        <form
          className='form'
          onSubmit={(e) => {
            e.preventDefault();
            void invoke(async () => {
              await api.task(title, description);
              setTitle("");
              setDescription("");
            });
          }}
        >
          <label>
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder='Add a responsive product catalog'
            />
          </label>
          <label>
            Acceptance criteria and instructions
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder='Describe the expected result, constraints, and how it should be tested.'
            />
          </label>
          <div className='form-actions'>
            <Button type='submit' variant='primary' disabled={!title.trim()}>
              <Plus size={16} /> Add to queue
            </Button>
          </div>
        </form>
      </Panel>
      <Panel
        title='Development queue'
        detail='Each validated change waits for approval. Failed and paused tasks must be resolved or requeued before continuing.'
        action={
          <Button
            disabled={
              busy || pending || !p.tasks.some((t) => t.status === "queued")
            }
            onClick={() => void invoke(() => api.run(true))}
          >
            <Play size={15} /> Run next
          </Button>
        }
      >
        <div className='filters'>
          {[
            ["all", "All"],
            ["open", "Open"],
            ["approval", "Approval"],
            ["approved", "Approved"],
            ["failed", "Failed"],
          ].map(([k, label]) => (
            <button
              key={k}
              className={filter === k ? "active" : ""}
              onClick={() => setFilter(k)}
            >
              {label}
            </button>
          ))}
        </div>
        {tasks.length ? (
          tasks.map((t) => (
            <button
              key={t.id}
              className={`task-row ${expanded === t.id ? "active" : ""}`}
              onClick={() => {
                setExpanded(t.id);
                setFeedback(t.feedback);
              }}
            >
              <div className='task-icon'>
                {t.status === "approved" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <Circle size={16} />
                )}
              </div>
              <div className='task-text'>
                <strong>{t.title}</strong>
                <span>{t.description || "No description"}</span>
              </div>
              <Badge status={t.status} />
              <ChevronDown size={16} />
            </button>
          ))
        ) : (
          <Empty icon={<ListTodo size={26} />}>
            No directives in this view.
          </Empty>
        )}
      </Panel>
      {selected && (
        <Panel
          title={selected.title}
          detail={`${selected.attempts} agent attempts · ${selected.tokens.toLocaleString()} reported tokens`}
          action={
            <Button variant='ghost' onClick={() => setExpanded(null)}>
              <X size={17} />
            </Button>
          }
        >
          <TaskDetails t={selected} />
          <div className='form'>
            <label>
              Operator feedback
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={3}
                placeholder='Explain what needs to change.'
              />
            </label>
            <div className='inline wrap'>
              {selected.status === "approval" && (
                <>
                  <Button
                    variant='primary'
                    disabled={busy}
                    onClick={() =>
                      void invoke(() => api.decision(selected.id, "approve"))
                    }
                  >
                    <Check size={16} /> Approve
                  </Button>
                </>
              )}
              {["approval", "failed", "interrupted"].includes(
                selected.status,
              ) && (
                <Button
                  variant='danger'
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Reject this directive? Its working-tree changes are NOT reverted. Inspect and clean up the repository manually before continuing.",
                      )
                    )
                      void invoke(() =>
                        api.decision(selected.id, "reject", feedback),
                      );
                  }}
                >
                  Reject
                </Button>
              )}
              {["approval", "failed", "interrupted", "rejected"].includes(
                selected.status,
              ) && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void invoke(() =>
                      api.decision(selected.id, "retry", feedback),
                    )
                  }
                >
                  <RefreshCw size={15} />{" "}
                  {selected.status === "approval"
                    ? "Request changes"
                    : "Requeue / resume"}
                </Button>
              )}
              {selected.status === "queued" && (
                <Button
                  variant='danger'
                  disabled={busy}
                  onClick={() =>
                    void invoke(async () => {
                      await api.decision(selected.id, "delete");
                      setExpanded(null);
                    })
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </Panel>
      )}
    </>
  );
}
function TaskDetails({ t }: { t: Task }) {
  return (
    <div className='task-detail'>
      <Badge status={t.status} />
      <p>{t.description}</p>
      {t.checkpoint && (
        <div className='mono muted break'>
          Checkpoint fingerprint: {t.checkpoint}
        </div>
      )}
      {t.checks.map((c) => (
        <details key={c.name}>
          <summary>
            {c.name} — {c.passed ? "Passed" : "Failed"}
          </summary>
          <pre>{c.output || "(no output)"}</pre>
        </details>
      ))}
      {t.report && (
        <details open>
          <summary>Agent / review reports</summary>
          <pre>{t.report}</pre>
        </details>
      )}
      {t.feedback && (
        <details>
          <summary>Last feedback / failure</summary>
          <pre>{t.feedback}</pre>
        </details>
      )}
    </div>
  );
}
function Preview({
  p,
  api,
  invoke,
  dev,
}: {
  p: Project;
  api: DubAPI;
  invoke: Runner;
  dev: boolean;
}) {
  const [url, setUrl] = useState(p.previewURL);
  const [script, setScript] = useState("dev");
  const [size, setSize] = useState(0);
  const [capture, setCapture] = useState<Capture | null>(null);
  const sizes = [
    { label: "Desktop", w: 1366, h: 800, icon: Monitor },
    { label: "Tablet", w: 768, h: 1024, icon: Tablet },
    { label: "Mobile", w: 390, h: 844, icon: Smartphone },
  ];
  useEffect(() => {
    let alive = true;
    void api
      .captureRead()
      .then((c) => {
        if (alive) setCapture(c);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [api]);
  return (
    <>
      <Panel
        title='Local development server'
        detail="Run the repository's existing scripts. Only loopback preview URLs are accepted."
      >
        <div className='form'>
          <div className='field-grid'>
            <label>
              Development script
              <input
                value={script}
                onChange={(e) => setScript(e.target.value)}
              />
            </label>
            <label>
              Preview URL
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder='http://localhost:3000'
              />
            </label>
          </div>
          <div className='inline wrap'>
            {dev ? (
              <Button
                variant='danger'
                onClick={() => void invoke(() => api.stopDev())}
              >
                <Square size={14} /> Stop server
              </Button>
            ) : (
              <Button
                variant='primary'
                onClick={() => void invoke(() => api.dev(script, url))}
              >
                <Play size={15} /> Start server
              </Button>
            )}
            <Button
              onClick={() =>
                void invoke(() =>
                  api.preview(url, sizes[size].w, sizes[size].h),
                )
              }
            >
              <Monitor size={16} /> Open preview window
            </Button>
            <Button
              onClick={() =>
                void invoke(async () => setCapture(await api.capture()))
              }
            >
              <Camera size={16} /> Capture screenshot
            </Button>
          </div>
        </div>
      </Panel>
      <Panel
        title='Responsive preview'
        detail='Screenshots are stored outside your website repository.'
        action={
          <div className='device-switch'>
            {sizes.map((s, i) => (
              <button
                title={s.label}
                aria-label={s.label}
                key={s.label}
                className={i === size ? "active" : ""}
                onClick={() => setSize(i)}
              >
                <s.icon size={18} />
              </button>
            ))}
          </div>
        }
      >
        <div className='preview-area'>
          {capture ? (
            <>
              <div
                className='screenshot'
                role='img'
                aria-label='Last captured website screenshot'
                style={{ backgroundImage: `url(${capture.data})` }}
              />
              <span className='muted mono break'>{capture.file}</span>
            </>
          ) : (
            <Empty icon={<Monitor size={35} />}>
              Open the live preview, then capture a screenshot to inspect it
              here.
            </Empty>
          )}
        </div>
      </Panel>
    </>
  );
}
function Files({
  api,
  invoke,
  p,
  busy,
}: {
  api: DubAPI;
  invoke: Runner;
  p: Project;
  busy: boolean;
}) {
  const [info, setInfo] = useState<Inspection | null>(null);
  const [search, setSearch] = useState("");
  const refresh = useCallback(
    () => invoke(async () => setInfo(await api.inspect())),
    [api, invoke],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <>
      <Panel
        title='Repository'
        detail={p.root}
        action={
          <Button onClick={() => void refresh()}>
            <RefreshCw size={15} /> Refresh
          </Button>
        }
      >
        <div className='form'>
          <div className='inline wrap'>
            <Button
              disabled={busy}
              onClick={() => void invoke(() => api.install())}
            >
              <ArrowDownToLine size={15} /> Install dependencies
            </Button>
            <Button
              disabled={busy}
              onClick={() => void invoke(() => api.checks())}
            >
              <Check size={15} /> Verify project
            </Button>
          </div>
          <h3>Working tree</h3>
          <pre>{info?.git || "Clean working tree"}</pre>
          <h3>Available package scripts</h3>
          <div className='chips'>
            {info?.scripts.map((s) => <span key={s}>{s}</span>) ?? "Loading…"}
          </div>
        </div>
      </Panel>
      <Panel
        title='File index'
        detail='Git-tracked and non-ignored paths, excluding environment files (up to 1,500).'
      >
        <div className='form'>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder='Filter paths…'
          />
          <div className='file-list'>
            {info?.files
              .filter((f) => f.toLowerCase().includes(search.toLowerCase()))
              .map((f) => (
                <div key={f}>
                  <FileCode2 size={15} />
                  {f}
                </div>
              ))}
          </div>
        </div>
      </Panel>
    </>
  );
}
function CMS({
  p,
  api,
  invoke,
  notify,
  busy,
}: {
  p: Project;
  api: DubAPI;
  invoke: Runner;
  notify: (s: string) => void;
  busy: boolean;
}) {
  const [draft, setDraft] = useState<Partial<Article>>(emptyArticle);
  return (
    <>
      <div className='notice'>
        <Layers3 size={18} />
        <span>
          Optional content workspace. Published entries can be exported to{" "}
          <code>content/dub-web.json</code>. Your site's renderer must
          explicitly consume this file; publishing here does not deploy your
          site.
        </span>
      </div>
      <div className='two-col cms-grid'>
        <Panel
          title='Entries'
          detail={`${p.articles.length} total · ${p.articles.filter((a) => a.status === "published").length} published`}
          action={
            <Button onClick={() => setDraft({ ...emptyArticle })}>
              <Plus size={15} /> New
            </Button>
          }
        >
          {p.articles.length ? (
            p.articles.map((a) => (
              <button
                key={a.id}
                className={`article-row ${draft.id === a.id ? "active" : ""}`}
                onClick={() => setDraft(a)}
              >
                <div>
                  <strong>{a.title}</strong>
                  <span>/{a.slug}</span>
                </div>
                <span className='chip'>{a.status}</span>
              </button>
            ))
          ) : (
            <Empty icon={<BookOpen size={28} />}>No entries yet.</Empty>
          )}
          <div className='panel-actions'>
            <Button
              disabled={busy}
              onClick={() =>
                void invoke(async () =>
                  notify(`Exported to ${await api.export()}`),
                )
              }
            >
              <ArrowDownToLine size={15} /> Export published
            </Button>
          </div>
        </Panel>
        <Panel
          title={draft.id ? "Edit entry" : "New entry"}
          detail='Markdown content · stored locally'
        >
          <form
            className='form'
            onSubmit={(e) => {
              e.preventDefault();
              void invoke(async () => {
                const id = await api.article(draft);
                setDraft({ ...draft, id });
                notify("Entry saved.");
              });
            }}
          >
            <label>
              Title
              <input
                value={draft.title ?? ""}
                required
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    title: e.target.value,
                    slug: draft.id
                      ? draft.slug
                      : e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, ""),
                  })
                }
              />
            </label>
            <label>
              Slug
              <input
                value={draft.slug ?? ""}
                required
                pattern='[a-z0-9]+(-[a-z0-9]+)*'
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              />
            </label>
            <label>
              Status
              <select
                value={draft.status ?? "draft"}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as Article["status"],
                  })
                }
              >
                <option value='draft'>Draft</option>
                <option value='published'>Published</option>
              </select>
            </label>
            <label>
              Body (Markdown)
              <textarea
                rows={14}
                value={draft.body ?? ""}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              />
            </label>
            <div className='inline wrap'>
              <Button type='submit' variant='primary'>
                <Check size={15} /> Save entry
              </Button>
              {draft.id && (
                <Button
                  variant='danger'
                  onClick={() => {
                    const id = draft.id;
                    if (id && window.confirm("Delete this content entry?"))
                      void invoke(async () => {
                        await api.deleteArticle(id);
                        setDraft({ ...emptyArticle });
                      });
                  }}
                >
                  Delete
                </Button>
              )}
            </div>
          </form>
        </Panel>
      </div>
      <Panel
        title='Connect content to your website'
        detail='Create an agent directive to implement the chosen integration.'
      >
        <div className='form'>
          <p className='muted'>
            The agent will use the selected framework and content schema, rather
            than injecting a CMS into every project.
          </p>
          <Button
            onClick={() =>
              void invoke(async () => {
                await api.task(
                  "Integrate content studio",
                  "Read published entries from content/dub-web.json (schemaVersion 1, entries with id, title, slug, body in Markdown, updatedAt). Implement accessible article listing and detail pages with safe Markdown rendering, SEO metadata, and tests. If the file is absent, provide an empty state. Do not deploy.",
                );
                notify("Content integration directive added to queue.");
              })
            }
          >
            <Plus size={15} /> Queue content integration
          </Button>
        </div>
      </Panel>
    </>
  );
}
function Settings({
  p,
  api,
  invoke,
  notify,
  busy,
}: {
  p: Project;
  api: DubAPI;
  invoke: Runner;
  notify: (s: string) => void;
  busy: boolean;
}) {
  const [profile, setProfile] = useState(p.profile);
  return (
    <Panel
      title='Stack and agent preferences'
      detail='Stack selections guide the agent; imported applications are not automatically migrated.'
    >
      <form
        className='form'
        onSubmit={(e) => {
          e.preventDefault();
          void invoke(async () => {
            await api.profile(profile);
            notify("Project settings saved.");
          });
        }}
      >
        <ProfileForm profile={profile} setProfile={setProfile} />
        <div className='notice'>
          <CircleAlert size={17} />
          <span>
            Token budgets are checked after agent turns; a long turn may exceed
            the limit. Local verification runs trusted project scripts. No
            automatic Git commits or deployments.
          </span>
        </div>
        <div className='form-actions'>
          <Button type='submit' variant='primary' disabled={busy}>
            <Check size={16} /> Save preferences
          </Button>
        </div>
      </form>
    </Panel>
  );
}
function Logs({
  p,
  busy,
  close,
}: {
  p: Project;
  busy: boolean;
  close: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const bottom = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(true);
  useEffect(() => {
    if (follow) bottom.current?.scrollIntoView({ block: "end" });
  }, [p.logs, follow]);
  return (
    <aside className='logs'>
      <div className='logs-head'>
        <div className='inline'>
          <Terminal size={17} />
          <strong>Activity</strong>
          <span className='small-dot' />
        </div>
        <Button variant='ghost' onClick={close}>
          <X size={16} />
        </Button>
      </div>
      <div className='logs-filter'>
        <select
          aria-label='Filter logs'
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value='all'>All activity</option>
          {[
            "system",
            "preflight",
            "development",
            "check",
            "repair",
            "review",
            "dev",
            "install",
            "cms",
            "error",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <label className='checkbox'>
          <input
            type='checkbox'
            checked={follow}
            onChange={(e) => setFollow(e.target.checked)}
          />{" "}
          Follow
        </label>
      </div>
      <div className='log-scroll'>
        {p.logs
          .filter((l) => filter === "all" || l.kind === filter)
          .map((l, i) => (
            <div className={`log-entry ${l.kind}`} key={`${l.at}-${i}`}>
              <div>
                <time>{new Date(l.at).toLocaleTimeString()}</time>
                <span>{l.kind}</span>
              </div>
              <pre>{l.message}</pre>
            </div>
          ))}
        {!p.logs.length && (
          <Empty icon={<Terminal size={24} />}>
            Activity will appear here.
          </Empty>
        )}
        <div ref={bottom} />
      </div>
      <div className='logs-foot'>
        <Activity size={14} />
        {busy ? "Engine running" : "Engine idle"}
      </div>
    </aside>
  );
}
export default App;

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  FolderOpen,
  LoaderCircle,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Mascot } from "./mascot";
import type { Discovery, DubAPI, Profile, StackChoice } from "./types";
import { defaultProfile } from "./types";
export { Companion } from "./companion";
function Waiting({ text }: { text: string }) {
  return (
    <div className='guide-wait' role='status'>
      <LoaderCircle size={17} className='spin' />
      {text}
    </div>
  );
}
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const basics = (p: Profile) =>
  [
    p.framework,
    p.styling,
    p.database,
    p.auth,
    p.hosting,
    p.cms,
    p.manager,
  ].filter((x) => x !== "None");
const emptyStacks: StackChoice[] = [
  {
    title: "Full-stack application",
    reason: "React and server-side functionality for dynamic websites.",
    profile: { ...defaultProfile },
  },
  {
    title: "Content-first website",
    reason: "Lightweight pages with minimal client JavaScript.",
    profile: {
      ...defaultProfile,
      framework: "Astro",
      styling: "Tailwind CSS v4",
      hosting: "Cloudflare Pages",
    },
  },
  {
    title: "Interactive frontend",
    reason: "Fast, flexible client-side React development.",
    profile: {
      ...defaultProfile,
      framework: "React + Vite",
      hosting: "Cloudflare Pages",
    },
  },
];
type Step =
  | "start"
  | "brief"
  | "name"
  | "stack"
  | "folder"
  | "import-folder"
  | "import-review";
export function ProjectWizard({
  api,
  onClose,
  onDone,
}: {
  api: DubAPI;
  onClose: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState<Step>("start"),
    [direction, setDirection] = useState(1),
    [brief, setBrief] = useState(""),
    [name, setName] = useState(""),
    [names, setNames] = useState<string[]>([]),
    [stacks, setStacks] = useState<StackChoice[]>([]),
    [choice, setChoice] = useState(0),
    [root, setRoot] = useState(""),
    [scan, setScan] = useState<Discovery | null>(null),
    [summary, setSummary] = useState(""),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [importBrief, setImportBrief] = useState(""),
    [manager, setManager] = useState("npm"),
    [pending, setPending] = useState(false),
    [working, setWorking] = useState(false),
    [error, setError] = useState(""),
    [source, setSource] = useState(""),
    [custom, setCustom] = useState(false),
    [profile, setProfile] = useState<Profile>(defaultProfile);
  const request = useRef(0),
    heading = useRef<HTMLHeadingElement>(null),
    modal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  function go(s: Step, dir = 1) {
    setDirection(dir);
    setStep(s);
    setError("");
  }
  async function recommend(kind: "names" | "stacks") {
    const id = ++request.current;
    setPending(true);
    setSource("");
    setError("");
    try {
      const r = await api.guide({ kind, brief, name });
      if (id !== request.current) return;
      setSource(
        r.source === "ai"
          ? "Suggested by Tangle"
          : "Local suggestions · AI unavailable",
      );
      if (kind === "names") setNames(r.names ?? []);
      else {
        setStacks(r.stacks ?? []);
        setChoice(0);
        setCustom(false);
        setProfile(r.stacks?.[0]?.profile ?? defaultProfile);
      }
    } catch (e) {
      if (id === request.current) {
        setSource("Manual selection · AI unavailable");
        setError(errorText(e));
        if (kind === "stacks") {
          setStacks(emptyStacks);
          setProfile(emptyStacks[0].profile);
        }
      }
    } finally {
      if (id === request.current) setPending(false);
    }
  }
  function back() {
    if (pending || working) return;
    if (step === "brief" || step === "import-folder") go("start", -1);
    else if (step === "name") go("brief", -1);
    else if (step === "stack") go("name", -1);
    else if (step === "folder") go("stack", -1);
    else if (step === "import-review") go("import-folder", -1);
  }
  async function chooseFolder() {
    try {
      const value = await api.choose();
      if (value) setRoot(value);
    } catch (e) {
      setError(errorText(e));
    }
  }
  async function inspectFolder() {
    setWorking(true);
    setError("");
    try {
      const result = await api.discover(root);
      setScan(result);
      setName(result.name);
      setManager(result.profile.manager);
      setQuestion(result.managerUncertain ? "" : result.question);
      setAnswer("");
      setSummary(result.summary);
      setImportBrief("");
      setSource("Local repository scan");
      go("import-review");
      setWorking(false);
      setPending(true);
      const id = ++request.current;
      try {
        const r = await api.guide({ kind: "import", root: result.root });
        if (id !== request.current) return;
        if (r.source === "ai") {
          setSource("Repository scan + Tangle");
          setSummary(r.summary || result.summary);
          setImportBrief(r.brief || "");
          if (!result.managerUncertain)
            setQuestion(result.question || r.question || "");
        }
      } catch {
        /* Keep actual discovery evidence. */
      } finally {
        if (id === request.current) setPending(false);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }
  async function create(mode: "new" | "import") {
    setWorking(true);
    setError("");
    try {
      const imported = scan
        ? {
            ...scan.profile,
            manager,
            framework:
              scan.profile.framework === "Existing / custom" &&
              answer.trim() &&
              question === scan.question
                ? answer.trim().slice(0, 150)
                : scan.profile.framework,
            brief: [
              importBrief,
              answer.trim() ? `${question}\n${answer.trim()}` : "",
            ]
              .filter(Boolean)
              .join("\n\n"),
          }
        : defaultProfile;
      await api.add({
        root: mode === "import" && scan ? scan.root : root,
        name,
        mode,
        profile: mode === "new" ? { ...profile, brief } : imported,
      });
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }
  function close() {
    if (working) return;
    if (pending) {
      request.current++;
      void api
        .guideStop(
          step === "name" ? "names" : step === "stack" ? "stacks" : "import",
        )
        .catch(() => {});
    }
    onClose();
  }
  const steps: Step[] = ["brief", "name", "stack", "folder"];
  const current = steps.indexOf(step);
  const tip = {
    start:
      "I’m Tangle. Tell me what you want to build, or show me a project you already have.",
    brief:
      "Describe the experience, not the technology. I’ll help with the technical choices.",
    name: "Pick a suggestion, adapt it, or type your own.",
    stack:
      "These are complete starting points. You can tune the individual tools later.",
    folder:
      "I’ll register this folder and queue the first build. Nothing runs until you start it.",
    "import-folder":
      "I’ll inspect the existing setup before asking you anything.",
    "import-review":
      "I’ll preserve your existing architecture. No scaffolding or dependency changes during import.",
  }[step];
  const title = {
    start: "What are we building?",
    brief: "Tell me about your idea.",
    name: "What should we call it?",
    stack: "Choose a starting point.",
    folder: "Where should it live?",
    "import-folder": "Find your repository.",
    "import-review": "Here’s what I found.",
  }[step];
  return (
    <div
      className='wizard-overlay'
      role='dialog'
      aria-modal='true'
      aria-labelledby='wizard-title'
    >
      <div
        className='wizard-shell'
        ref={modal}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
          if (e.key === "Tab") {
            const elements = Array.from(
              modal.current?.querySelectorAll<HTMLElement>(
                "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)",
              ) ?? [],
            ).filter((el) => el.getClientRects().length);
            const first = elements[0],
              last = elements.at(-1);
            if (
              e.shiftKey &&
              (document.activeElement === first ||
                document.activeElement === heading.current)
            ) {
              e.preventDefault();
              last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first?.focus();
            }
          }
        }}
      >
        <header className='wizard-header'>
          <div className='wizard-brand'>
            <Mascot />
            <span>
              dubweb<span>.</span>
            </span>
          </div>
          <div
            className='wizard-progress'
            aria-label={current >= 0 ? `Step ${current + 1} of 4` : undefined}
          >
            {current >= 0 &&
              steps.map((s, i) => (
                <span key={s} className={i <= current ? "filled" : ""} />
              ))}
          </div>
          <button
            className='icon-button'
            aria-label='Close setup'
            disabled={working}
            onClick={close}
          >
            <X size={21} />
          </button>
        </header>
        <div className='wizard-content'>
          <aside className='wizard-companion'>
            <div className='companion-orbit'>
              <Mascot
                animated
                mood={pending || working ? "thinking" : "chat"}
              />
            </div>
            <div className='wizard-bubble'>
              <span className='guide-name'>
                Tangle <span> / your web companion</span>
              </span>
              <p>{tip}</p>
            </div>
            <div className='wizard-note'>
              Your repository stays in your local workspace.
            </div>
          </aside>
          <div className='wizard-main'>
            <div
              className={`wizard-frame ${direction < 0 ? "backward" : ""}`}
              key={step}
            >
              <div className='wizard-kicker'>
                {current >= 0
                  ? `STEP ${current + 1} / 04`
                  : step.startsWith("import")
                    ? "IMPORT WORKSPACE"
                    : "LET’S GET STARTED"}
              </div>
              <h1 id='wizard-title' tabIndex={-1} ref={heading}>
                {title}
              </h1>
              {step === "start" && (
                <>
                  <p className='wizard-description'>
                    Start with an idea or pick up where you left off.
                  </p>
                  <div className='start-options'>
                    <button
                      className='start-option'
                      onClick={() => {
                        setRoot("");
                        go("brief");
                      }}
                    >
                      <span className='start-symbol'>
                        <Plus size={24} />
                      </span>
                      <span>
                        <strong>New website</strong>
                        <small>Turn an idea into a working project.</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                    <button
                      className='start-option'
                      onClick={() => {
                        setRoot("");
                        go("import-folder");
                      }}
                    >
                      <span className='start-symbol'>
                        <FolderOpen size={24} />
                      </span>
                      <span>
                        <strong>Existing repository</strong>
                        <small>Discover your stack automatically.</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              )}
              {step === "brief" && (
                <>
                  <p className='wizard-description'>
                    Who is it for, what should it do, and how should it feel?
                  </p>
                  <label className='wizard-label'>
                    Your idea
                    <textarea
                      rows={7}
                      value={brief}
                      maxLength={4000}
                      onChange={(e) => setBrief(e.target.value)}
                      placeholder='A website for discovering local music events, with a clean editorial feel and an easy way to save favorites…'
                    />
                  </label>
                  <div className='wizard-hint'>
                    A few sentences are enough. You can refine the idea later.
                  </div>
                </>
              )}
              {step === "name" && (
                <>
                  <p className='wizard-description'>
                    Choose a name that feels right. It’s not permanent.
                  </p>
                  <label className='wizard-label'>
                    Project name
                    <input
                      value={name}
                      maxLength={100}
                      onChange={(e) => setName(e.target.value)}
                      placeholder='Your project name'
                    />
                  </label>
                  {pending ? (
                    <Waiting text='Tangle is brainstorming names…' />
                  ) : (
                    <>
                      <div className='suggestion-heading'>
                        <Sparkles size={15} />
                        {source || "Name ideas"}
                        <button onClick={() => void recommend("names")}>
                          Try again
                        </button>
                      </div>
                      <div className='name-options'>
                        {names.map((n) => (
                          <button
                            className={name === n ? "chosen" : ""}
                            key={n}
                            onClick={() => setName(n)}
                          >
                            {n}
                            {name === n && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
              {step === "stack" && (
                <>
                  <p className='wizard-description'>
                    Choose a complete stack based on the idea you described.
                  </p>
                  {pending ? (
                    <Waiting text='Tangle is comparing suitable tools…' />
                  ) : (
                    <>
                      <div className='suggestion-heading'>
                        <Sparkles size={15} />
                        {source || "Starter stacks"}
                        <button onClick={() => void recommend("stacks")}>
                          Refresh
                        </button>
                      </div>
                      <div className='stack-options'>
                        {stacks.map((s, i) => (
                          <button
                            key={`${s.title}-${i}`}
                            className={`stack-option ${choice === i ? "chosen" : ""}`}
                            onClick={() => {
                              setChoice(i);
                              setCustom(false);
                              setProfile(s.profile);
                            }}
                          >
                            <div className='stack-option-top'>
                              <strong>{s.title}</strong>
                              {choice === i ? (
                                <Check size={18} />
                              ) : (
                                <span className='radio-ring' />
                              )}
                            </div>
                            <p>{s.reason}</p>
                            <div className='stack-tags'>
                              {basics(s.profile).map((x, j) => (
                                <span key={`${j}-${x}`}>{x}</span>
                              ))}
                            </div>
                          </button>
                        ))}
                      </div>
                      <button
                        className='text-action'
                        onClick={() => setCustom((v) => !v)}
                      >
                        <ChevronDown size={15} />{" "}
                        {custom
                          ? "Hide custom tools"
                          : "Fine-tune selected stack"}
                      </button>
                      {custom && (
                        <div className='custom-grid'>
                          {(
                            [
                              "framework",
                              "language",
                              "styling",
                              "database",
                              "auth",
                              "hosting",
                              "cms",
                              "manager",
                            ] as const
                          ).map((k) => (
                            <label key={k}>
                              {k}
                              {k === "manager" ? (
                                <select
                                  value={profile.manager}
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      manager: e.target.value,
                                    })
                                  }
                                >
                                  {["pnpm", "npm", "yarn", "bun"].map((m) => (
                                    <option key={m}>{m}</option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  value={profile[k]}
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      [k]: e.target.value,
                                    })
                                  }
                                />
                              )}
                            </label>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
              {(step === "folder" || step === "import-folder") && (
                <>
                  <p className='wizard-description'>
                    {step === "folder"
                      ? "Select a dedicated empty directory for your new website."
                      : "Select the root directory of a trusted local Git repository."}
                  </p>
                  <label className='wizard-label'>
                    Local folder
                    <div className='folder-field'>
                      <input
                        value={root}
                        onChange={(e) => setRoot(e.target.value)}
                        placeholder='/home/you/projects/…'
                      />
                      <button
                        className='wizard-secondary'
                        onClick={() => void chooseFolder()}
                      >
                        <FolderOpen size={17} /> Browse
                      </button>
                    </div>
                  </label>
                  {step === "folder" ? (
                    <div className='wizard-summary'>
                      <strong>{name}</strong>
                      <span>
                        {profile.framework} · {profile.manager}
                      </span>
                      <p>{brief}</p>
                    </div>
                  ) : (
                    <div className='wizard-hint'>
                      Import is read-only. Running development commands later
                      executes trusted repository code locally.
                    </div>
                  )}
                </>
              )}
              {step === "import-review" && scan && (
                <>
                  <p className='wizard-description'>{summary}</p>
                  <div className='detected'>
                    {[
                      ["Repository", scan.name],
                      ["Framework", scan.profile.framework],
                      ["Language", scan.profile.language],
                      ["Styling", scan.profile.styling],
                      ["Database", scan.profile.database],
                      ["Authentication", scan.profile.auth],
                      ["Hosting", scan.profile.hosting],
                      ["CMS", scan.profile.cms],
                      [
                        "Package manager",
                        scan.managerUncertain ? "Not confirmed" : manager,
                      ],
                      [
                        "Scripts",
                        scan.evidence.scripts.join(", ") || "None detected",
                      ],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <span>{k}</span>
                        <strong>{v}</strong>
                      </div>
                    ))}
                  </div>
                  {pending ? (
                    <Waiting text='Tangle is interpreting the repository metadata…' />
                  ) : (
                    <div className='wizard-hint'>
                      {source} · Unknown services are preserved as
                      existing/custom, not assumed absent.
                    </div>
                  )}
                  {scan.managerUncertain && (
                    <label className='wizard-label'>
                      Which package manager should I use?
                      <select
                        value={manager}
                        onChange={(e) => setManager(e.target.value)}
                      >
                        {["npm", "pnpm", "yarn", "bun"].map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {question && !scan.managerUncertain && (
                    <label className='wizard-label'>
                      {question}
                      <textarea
                        rows={2}
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder='Optional context, if you know it'
                      />
                    </label>
                  )}
                </>
              )}
              {error && (
                <div className='wizard-error' role='alert'>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
        <footer className='wizard-footer'>
          <button
            className='wizard-back'
            onClick={back}
            disabled={step === "start" || pending || working}
          >
            <ArrowLeft size={17} /> Back
          </button>
          <span className='wizard-footer-note'>
            {pending ? (
              <button
                className='skip-ai'
                onClick={() =>
                  void api
                    .guideStop(
                      step === "name"
                        ? "names"
                        : step === "stack"
                          ? "stacks"
                          : "import",
                    )
                    .catch(() => {})
                }
              >
                Skip AI · use local suggestions
              </button>
            ) : step === "start" ? (
              "Your project. Your tools."
            ) : (
              ""
            )}
          </span>
          {step !== "start" && (
            <button
              className='wizard-primary'
              disabled={
                pending ||
                working ||
                (step === "brief" && !brief.trim()) ||
                (step === "name" && !name.trim()) ||
                (step === "stack" && !stacks.length) ||
                (step === "folder" && !root.trim()) ||
                (step === "import-folder" && !root.trim())
              }
              onClick={() => {
                if (step === "brief") {
                  setNames([]);
                  go("name");
                  void recommend("names");
                } else if (step === "name") {
                  setStacks([]);
                  go("stack");
                  void recommend("stacks");
                } else if (step === "stack") go("folder");
                else if (step === "folder") void create("new");
                else if (step === "import-folder") void inspectFolder();
                else if (step === "import-review") void create("import");
              }}
            >
              {working ? (
                <>
                  <LoaderCircle size={16} className='spin' /> Working…
                </>
              ) : (
                <>
                  {step === "folder"
                    ? "Create workspace"
                    : step === "import-folder"
                      ? "Scan repository"
                      : step === "import-review"
                        ? "Open workspace"
                        : "Continue"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

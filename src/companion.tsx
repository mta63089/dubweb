import { ArrowRight, LoaderCircle, LocateFixed, Send, X } from "lucide-react";
import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import type { GhostMood } from "./mascot";
import { Mascot } from "./mascot";
import type { DubAPI, GuideMessage, Project, State } from "./types";

import type { Position, Viewport } from "./companion-layout";
import {
  avatarHeight,
  avatarWidth,
  companionLayout,
  defaultPosition,
  movePosition,
  normalizePosition,
} from "./companion-layout";

const storageKey = "dubweb.companion.position.v1";
function viewport(): Viewport {
  return { width: window.innerWidth, height: window.innerHeight };
}
function readPosition(): Position {
  try {
    return normalizePosition(
      JSON.parse(localStorage.getItem(storageKey) || "null"),
    );
  } catch {
    return defaultPosition;
  }
}
function savePosition(position: Position) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(position));
  } catch {
    /* Keep in-memory position. */
  }
}

type Drag = {
  pointer: number;
  startX: number;
  startY: number;
  origin: Position;
  next: Position;
  moved: boolean;
};

export function Companion({
  api,
  project,
  section,
  busy,
  onQueue,
}: {
  api: DubAPI;
  project?: Project;
  section: string;
  busy: State["busy"];
  onQueue: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState("");
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(readPosition);
  const [view, setView] = useState(viewport);
  const [dragging, setDragging] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const avatar = useRef<HTMLButtonElement>(null);
  const chatInput = useRef<HTMLInputElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const phase = busy?.projectId === project?.id ? busy?.phase : undefined;
  const waiting = project?.tasks.find((t) => t.status === "approval");
  const failed = project?.tasks.find((t) =>
    ["failed", "interrupted"].includes(t.status),
  );
  const tip = phase
    ? ((
        {
          development: "I’m working on the current directive.",
          verification: "I’m running your project checks.",
          review: "I’m reviewing the changes before approval.",
          repair: "A check didn’t pass. I’m trying to fix it.",
          preflight: "I’m checking that the workspace is ready.",
        } as Record<string, string>
      )[phase] ?? `I’m working through ${phase}.`)
    : waiting
      ? "The changes are ready for your review."
      : failed
        ? "A task needs attention. Ask me about the failure."
        : !project
          ? "I can help you get a new website started."
          : ((
              {
                overview: "Ask me what to work on next.",
                queue:
                  "Describe the outcome you want. The queue handles implementation.",
                preview:
                  "Try different viewport sizes before approving a layout.",
                files: "I can explain the detected tools and scripts.",
                cms: "Content can be managed here without changing site code.",
                settings: "Your stack preferences guide each development run.",
              } as Record<string, string>
            )[section] ?? "Ask me about this workspace.");
  const tipKey = `${project?.id ?? "none"}:${section}:${phase ?? ""}:${waiting?.id ?? ""}:${failed?.id ?? ""}`;
  const mood: GhostMood =
    asking || phase === "preflight" || phase === "review"
      ? "thinking"
      : phase === "repair"
        ? "concerned"
        : phase
          ? "working"
          : waiting
            ? "success"
            : failed || error
              ? "concerned"
              : open
                ? "chat"
                : "idle";
  const important = !phase && Boolean(waiting || failed);
  const showTip = !open && !dragging && dismissed !== tipKey;
  const { left, top, below, alignRight, panelWidth, panelLeft, available } =
    companionLayout(position, view);

  useEffect(() => {
    const update = () => setView(viewport());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  useEffect(() => {
    if (open) chatInput.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [open, messages, asking]);
  useEffect(() => {
    if (!showTip || important) return;
    const timer = window.setTimeout(() => setDismissed(tipKey), 10000);
    return () => window.clearTimeout(timer);
  }, [showTip, important, tipKey]);

  function resetPosition() {
    setPosition(defaultPosition);
    savePosition(defaultPosition);
  }
  function pointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    suppressClick.current = false;
    drag.current = {
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: position,
      next: position,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (!current.moved && Math.hypot(dx, dy) < 5) return;
    if (!current.moved) {
      current.moved = true;
      setDragging(true);
    }
    current.next = movePosition(current.origin, dx, dy, view);
    setPosition(current.next);
  }
  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    suppressClick.current = current.moved;
    setDragging(false);
    if (current.moved) savePosition(current.next);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail !== 0 && suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    suppressClick.current = false;
    if (open) {
      setOpen(false);
      setDismissed(tipKey);
    } else setOpen(true);
  }
  function closeChat() {
    setOpen(false);
    setDismissed(tipKey);
    avatar.current?.focus();
  }
  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Home") {
      event.preventDefault();
      resetPosition();
      return;
    }
    const delta = (
      {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      } as Record<string, number[]>
    )[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = movePosition(position, delta[0] * 28, delta[1] * 28, view);
    setPosition(next);
    savePosition(next);
  }
  async function ask(text: string) {
    if (!text.trim() || asking) return;
    const next: GuideMessage[] = [
      ...messages,
      { role: "user", text: text.trim() },
    ];
    setMessages(next);
    setDraft("");
    setAsking(true);
    setError("");
    try {
      const result = await api.guide({
        kind: "chat",
        projectId: project?.id,
        section,
        messages: next,
      });
      setMessages([
        ...next,
        { role: "assistant", text: result.answer || "No answer returned." },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAsking(false);
    }
  }
  return (
    <div
      className='ghost-overlay'
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          closeChat();
        }
      }}
    >
      {!dragging && (open || showTip) && (
        <div
          className={`ghost-panel-anchor ${below ? "below" : "above"}`}
          style={{
            left: panelLeft,
            width: panelWidth,
            top: below ? top + avatarHeight + 6 : undefined,
            bottom: below ? undefined : view.height - top + 6,
            maxHeight: Math.max(120, available),
          }}
        >
          {open ? (
            <section
              className='companion-chat'
              aria-label='Chat with Tangle'
              style={{ maxHeight: Math.max(120, Math.min(530, available)) }}
            >
              <header>
                <Mascot mood={mood} />
                <div>
                  <strong>Tangle</strong>
                  <small>
                    {asking
                      ? "Thinking…"
                      : phase
                        ? `Working · ${phase}`
                        : "Your web companion"}
                  </small>
                </div>
                <button
                  className='icon-button'
                  title='Reset position'
                  aria-label='Reset assistant position'
                  onClick={resetPosition}
                >
                  <LocateFixed size={16} />
                </button>
                <button
                  className='icon-button'
                  aria-label='Minimize assistant'
                  onClick={closeChat}
                >
                  <X size={19} />
                </button>
              </header>
              <div className='chat-content'>
                <div className='chat-message assistant'>{tip}</div>
                {messages.map((message, i) => (
                  <div className={`chat-message ${message.role}`} key={i}>
                    {message.text}
                  </div>
                ))}
                {asking && (
                  <div className='guide-wait' role='status'>
                    <LoaderCircle className='spin' size={16} /> Thinking…
                  </div>
                )}
                {error && (
                  <div className='wizard-error' role='alert'>
                    {error}
                  </div>
                )}
                {!messages.length && (
                  <div className='chat-starters'>
                    {["What should I do next?", "Explain my current stack"].map(
                      (q) => (
                        <button
                          disabled={asking}
                          key={q}
                          onClick={() => void ask(q)}
                        >
                          {q}
                        </button>
                      ),
                    )}
                  </div>
                )}
                <div ref={bottom} />
              </div>
              <form
                className='chat-input'
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(draft);
                }}
              >
                <input
                  ref={chatInput}
                  aria-label='Ask Tangle'
                  placeholder='Ask me about this project…'
                  value={draft}
                  maxLength={2500}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  aria-label='Send question'
                  disabled={asking || !draft.trim()}
                >
                  <Send size={17} />
                </button>
              </form>
              {project && (
                <button
                  className='chat-queue'
                  onClick={() => {
                    onQueue();
                    closeChat();
                  }}
                >
                  Open development queue <ArrowRight size={13} />
                </button>
              )}
            </section>
          ) : (
            <div
              className={`companion-tip ghost-tip ${important ? "important" : ""}`}
              style={{ alignSelf: alignRight ? "flex-end" : "flex-start" }}
            >
              <div>
                <strong>
                  {waiting && important
                    ? "Ready for review"
                    : failed && important
                      ? "Needs attention"
                      : "Tangle"}
                </strong>
                <button className='tip-text' onClick={() => setOpen(true)}>
                  {tip}
                </button>
              </div>
              <button
                className='icon-button'
                aria-label='Dismiss tip'
                onClick={() => setDismissed(tipKey)}
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      )}
      <button
        ref={avatar}
        className={`ghost-floater ${dragging ? "is-dragging" : ""}`}
        style={{ left, top, width: avatarWidth, height: avatarHeight }}
        title='Tangle · click to chat, drag to move'
        aria-label={open ? "Minimize Tangle" : "Chat with Tangle"}
        aria-expanded={open}
        aria-keyshortcuts='ArrowUp ArrowDown ArrowLeft ArrowRight Home'
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onClick={toggle}
        onKeyDown={moveWithKeyboard}
      >
        <span className='ghost-shadow' />
        <span className='ghost-thread' />
        <Mascot animated mood={mood} />
        <span className='ghost-name'>Tangle</span>
      </button>
    </div>
  );
}

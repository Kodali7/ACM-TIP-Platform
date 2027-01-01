import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleX,
  CodeXml,
  Download,
  LockKeyhole,
  Play,
  Plus,
  Upload,
} from "lucide-react";
import { db } from "./data";
import { Empty, Pill, useTip } from "./shared";
import { runPython, type Result } from "./python";
import {
  advance,
  checks,
  caseProgram,
  newAttempt,
  saveAttempt,
  type Attempt,
} from "./milestones";
import {
  type LibraryItem,
  type Project,
} from "../supabase/functions/_shared/projects.ts";
import { Author, downloadProject } from "./project-author";
import "./projects.css";
const Editor = lazy(() => import("./editor"));

export function Projects() {
  const { s, me, staff, dir, send } = useTip();
  const [edit, setEdit] = useState<LibraryItem | "new" | "import">();
  const [open, setOpen] = useState<string>();
  const items = (s.projects ?? []).filter((q) => staff || q.published);
  const active = items.find((q) => q.id === open);
  if (staff && edit)
    return (
      <Author
        item={typeof edit === "object" ? edit : undefined}
        importing={edit === "import"}
        close={() => setEdit(undefined)}
      />
    );
  if (active)
    return (
      <Practice
        key={attemptKey(me.id, active)}
        item={active}
        close={() => setOpen(undefined)}
      />
    );
  return (
    <>
      <div className="row spread wrap">
        <div>
          <h1>Milestone practice</h1>
          <p>
            {staff
              ? "Build Python projects. Review starter code and tests before publishing."
              : "Build one feature at a time. Pass every test to unlock the next milestone."}
          </p>
        </div>
        {staff && (
          <div className="row wrap">
            <button className="secondary" onClick={() => setEdit("import")}>
              <Upload size={17} />
              Import project
            </button>
            <button className="primary" onClick={() => setEdit("new")}>
              <Plus size={17} />
              New project
            </button>
          </div>
        )}
      </div>
      {items.length === 0 && (
        <Empty>
          {staff
            ? "Create a project or import an example to get started."
            : "No projects have been published yet."}
        </Empty>
      )}
      {items.map((item) => (
        <ProjectCard
          key={attemptKey(me.id, item)}
          item={item}
          start={() => setOpen(item.id)}
        >
          {staff && (
            <>
              <button
                className="secondary"
                onClick={() => downloadProject(item.project)}
              >
                <Download size={16} />
                Export
              </button>
              {!item.published && (
                <button className="secondary" onClick={() => setEdit(item)}>
                  Edit draft
                </button>
              )}
              {dir && (
                <button
                  className="secondary"
                  onClick={async () => {
                    if (!item.published) {
                      setEdit(item);
                      return;
                    }
                    if (
                      confirm(
                        "Hide this project from participants and return it to drafts?",
                      )
                    )
                      await send(
                        {
                          type: "projectVisibility",
                          id: item.id,
                          project: item.project,
                          term: s.term,
                          published: false,
                        },
                        "Project unpublished.",
                      );
                  }}
                >
                  {item.published ? "Unpublish" : "Review & publish"}
                </button>
              )}
            </>
          )}
        </ProjectCard>
      ))}
      {me.role === "Participant" && (
        <small>
          Optional practice · Progress is saved for your account in this browser
          only. It does not affect your grade.
        </small>
      )}
    </>
  );
}

function attemptKey(user: string, item: LibraryItem) {
  return (
    "milestone:" + user + ":" + item.id + ":" + (item.revision ?? "initial")
  );
}
function ProjectCard({
  item,
  start,
  children,
}: {
  item: LibraryItem;
  start: () => void;
  children: React.ReactNode;
}) {
  const { staff, me } = useTip();
  const key = attemptKey(me.id, item);
  const [saved, setSaved] = useState<Attempt>();
  useEffect(() => {
    let mounted = true;
    db(key)
      .then((v) => {
        if (mounted) setSaved(v);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [key]);
  const { project: p } = item;
  const at = saved?.snapshots.length ?? 0,
    done = at === p.stages.length;
  return (
    <section className="card stack projectCard">
      <div className="row spread wrap">
        <div className="row">
          <CodeXml size={18} />
          <span className="eyebrow">Python · {p.stages.length} milestones</span>
        </div>
        {staff ? (
          <Pill label={item.published ? "Published" : "Draft"} />
        ) : (
          <Pill
            label={done ? "Complete" : at + " / " + p.stages.length + " passed"}
          />
        )}
      </div>
      <div>
        <h2>{p.title}</h2>
        <p>{p.summary}</p>
      </div>
      <div className="row wrap stageTrail">
        {p.stages.map((q, i) => (
          <span
            key={i}
            className={i < at ? "passed" : i === at ? "active" : ""}
          >
            {i < at ? (
              <Check size={15} />
            ) : i > at ? (
              <LockKeyhole size={13} />
            ) : (
              <ChevronRight size={15} />
            )}
            {q.title}
          </span>
        ))}
      </div>
      <div className="row wrap">
        {children}
        <button className="primary" onClick={start}>
          {staff
            ? "Preview"
            : done
              ? "Review project"
              : saved
                ? "Resume project"
                : "Start project"}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}

function Practice({ item, close }: { item: LibraryItem; close: () => void }) {
  const { me } = useTip();
  const storage = attemptKey(me.id, item);
  const [saved, setSaved] = useState<Attempt>();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    db(storage)
      .then((a) => {
        if (alive) setSaved(a ?? newAttempt(item.project));
      })
      .catch(() =>
        setError("Browser storage unavailable. Enable site storage and retry."),
      );
    return () => {
      alive = false;
    };
  }, [storage]);
  if (!saved)
    return (
      <>
        <button className="link" onClick={close}>
          Back to projects
        </button>
        {error || "Loading project…"}
      </>
    );
  return (
    <Workbench
      initial={saved}
      storage={storage}
      p={item.project}
      close={close}
    />
  );
}

function Workbench({
  initial,
  storage,
  p,
  close,
}: {
  initial: Attempt;
  storage: string;
  p: Project;
  close: () => void;
}) {
  const [attempt, setAttempt] = useState(initial);
  const [index, select] = useState(
    Math.min(initial.snapshots.length, p.stages.length - 1),
  );
  const [result, report] = useState<Result>();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    panel.current?.querySelector("article")?.scrollTo(0, 0);
    panel.current?.querySelector(".code")?.scrollTo(0, 0);
  }, [index]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [justPassed, celebrate] = useState(false);
  const chain = useRef(Promise.resolve());
  const conflict = useRef(false);
  const at = attempt.snapshots.length,
    complete = at === p.stages.length;
  const stage = p.stages[index],
    read = index < at;
  const code = read ? attempt.snapshots[index] : attempt.draft;
  const tests = checks(p, index);
  function persist(next: Attempt) {
    setPending(true);
    const job = chain.current
      .then(async () => {
        if (conflict.current) return;
        await db(storage, (previous?: Attempt) => saveAttempt(previous, next));
      })
      .catch((e) => {
        conflict.current = true;
        setError(e.message || "Saving failed. Copy your work before leaving.");
      });
    chain.current = job;
    job.then(() => {
      if (job === chain.current) setPending(false);
    });
    return job;
  }
  function change(value: string) {
    if (read || busy || value === attempt.draft) return;
    report(undefined);
    const next = { ...attempt, draft: value, revision: attempt.revision + 1 };
    setAttempt(next);
    persist(next);
  }
  function go(i: number) {
    if (busy || i > at || i >= p.stages.length) return;
    select(i);
    report(undefined);
    celebrate(false);
  }
  async function run() {
    if (read || busy || conflict.current) return;
    setBusy(true);
    report(undefined);
    setError("");
    try {
      const r = await runPython(caseProgram(code, tests), [], true);
      report(r);
      if (!r.ok)
        requestAnimationFrame(() =>
          panel.current
            ?.querySelector(".console")
            ?.scrollIntoView({ block: "nearest" }),
        );
      if (r.ok && r.results) {
        const next = advance(p, attempt, code, r.results);
        await persist(next);
        if (!conflict.current) {
          setAttempt(next);
          celebrate(true);
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="lab">
      <div className="lessonTop">
        <button className="link" disabled={busy} onClick={close}>
          <ArrowLeft size={17} />
          Projects
        </button>
        <strong className="grow">{p.title}</strong>
        <Pill
          label={
            complete ? "Complete" : at + " / " + p.stages.length + " passed"
          }
        />
      </div>
      <div className="labGrid" ref={panel}>
        <article>
          <div className="eyebrow">
            Milestone {index + 1} of {p.stages.length}
          </div>
          <h1>{stage.title}</h1>
          <p className="labText">{stage.instructions}</p>
          <div className="stageList">
            {p.stages.map((s, i) => (
              <button
                key={i}
                className="row"
                aria-current={i === index ? "step" : undefined}
                disabled={i > at || busy}
                onClick={() => go(i)}
              >
                {i < at ? (
                  <CheckCircle2 size={18} color="#13805d" />
                ) : i > at ? (
                  <LockKeyhole size={16} />
                ) : (
                  <span>{i + 1}</span>
                )}
                {s.title}
              </button>
            ))}
          </div>
          <h2>Test cases</h2>
          <small>Earlier checks run again at every milestone.</small>
          {tests.map((t, i) => {
            const r = result?.results?.[i];
            return (
              <details
                key={index + "-" + i}
                className="labCase"
                open={r ? !r.pass : t.stage === index}
              >
                <summary>
                  {r ? (
                    r.pass ? (
                      <CheckCircle2 size={16} color="#13805d" />
                    ) : (
                      <CircleX size={16} color="#bd3244" />
                    )
                  ) : null}
                  M{t.stage + 1} · Case {i + 1}{" "}
                  {r ? (r.pass ? " · Passed" : " · Failed") : ""}
                </summary>
                <code>
                  {t.fn}({t.args.map((arg) => JSON.stringify(arg)).join(", ")})
                </code>
                <code>Expected {JSON.stringify(t.expected)}</code>
                {r && (
                  <code className={r.pass ? "" : "danger"}>
                    Received {r.actual}
                  </code>
                )}
              </details>
            );
          })}
        </article>
        <section className="code">
          <div className="codeHeader row spread">
            <b>main.py</b>
            <span>
              {read
                ? "Passed snapshot"
                : pending
                  ? "Saving…"
                  : conflict.current
                    ? "Unsaved"
                    : attempt.revision
                      ? "Saved locally"
                      : "Starter code"}{" "}
              · Python 3
            </span>
          </div>
          <Suspense fallback={<p>Opening editor…</p>}>
            <Editor
              key={index}
              value={code}
              locked={busy || read}
              change={change}
            />
          </Suspense>
          <div className="console" aria-live="polite">
            <div className="row">
              <b>Test results</b>
              <span>
                {busy
                  ? "Checking…"
                  : result?.results
                    ? result.passed + " / " + tests.length + " passed"
                    : read
                      ? "Passed"
                      : ""}
              </span>
            </div>
            {error && <pre role="alert">{error}</pre>}
            {result?.out && <pre>{result.out}</pre>}
            {result?.error ? (
              <pre>{result.error}</pre>
            ) : read ? (
              <pre>
                {complete && index === at - 1
                  ? "Project complete. You passed every milestone."
                  : justPassed
                    ? "Milestone passed. Your code is ready for the next stage."
                    : "This is your saved solution for this milestone."}
              </pre>
            ) : (
              !busy && (
                <pre>
                  {result?.results
                    ? result.results
                        .map((r, i) =>
                          r.pass
                            ? ""
                            : `Case ${i + 1} · Expected ${JSON.stringify(tests[i].expected)}, received ${r.actual}`,
                        )
                        .filter(Boolean)
                        .join("\n")
                    : "Run tests to check your code. Passing every case saves your solution and unlocks the next milestone."}
                </pre>
              )
            )}
          </div>
        </section>
      </div>
      <footer className="actions wrap">
        <small className="grow">Practice only · Saved in this browser</small>
        {!read && (
          <button
            className="secondary"
            disabled={
              busy ||
              conflict.current ||
              code === (attempt.snapshots.at(-1) ?? p.starter)
            }
            onClick={() => {
              if (
                confirm(
                  "Replace your current edits with the starting code for this milestone?",
                )
              )
                change(attempt.snapshots.at(-1) ?? p.starter);
            }}
          >
            Reset code
          </button>
        )}
        {read ? (
          index + 1 === p.stages.length ? (
            <button className="primary" onClick={close}>
              Finish project <Check size={16} />
            </button>
          ) : (
            <button className="primary" onClick={() => go(index + 1)}>
              Next milestone <ArrowRight size={16} />
            </button>
          )
        ) : (
          <button
            className="primary"
            disabled={busy || conflict.current || !code.trim()}
            onClick={run}
          >
            <Play size={16} />
            {busy ? "Running…" : "Run tests"}
          </button>
        )}
      </footer>
    </div>
  );
}

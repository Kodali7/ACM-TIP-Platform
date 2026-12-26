import { useEffect, useState, useRef, lazy, Suspense } from "react";
import {
  CalendarDays,
  MapPin,
  Clock3,
  LockKeyhole,
  Play,
  Upload,
  Lightbulb,
  ChevronLeft,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import {
  useTip,
  Pill,
  fmt,
  wk,
  Empty,
  Graph,
  Steps,
  Shots,
  WeekSelect,
} from "./shared";
import {
  demo,
  progress,
  latest,
  key,
  done,
  stats,
  attachment,
  db,
  remote,
} from "./data";
import { runPython, type Result } from "./python";
const Editor = lazy(() => import("./editor"));
export function Student() {
  const { s, w, me, page, active, go } = useTip(),
    alum = me.role === "Alumni";
  if (!w)
    return (
      <Empty>
        {alum
          ? "You have no fully completed lessons to revisit."
          : "No coursework has been published yet."}
      </Empty>
    );
  if (page === "Lesson") return <Lesson />;
  const count = progress(s, w.id, me.id)?.at || 0,
    complete = done(s, w, me.id),
    now = Date.now();
  if (page === "Coursework" || page === "Archive")
    return (
      <>
        <h1>{page}</h1>
        <p>
          {alum
            ? "Read-only copies of the lessons you completed."
            : "Open a published topic or review your previous work."}
        </p>
        {active.map((v) => (
          <div className="card row spread wrap" key={v.id}>
            <div>
              <span className="eyebrow">
                {wk(v.num)} · {v.term} · v{v.version}
              </span>
              <h2>{v.title}</h2>
              <p>{v.summary}</p>
            </div>
            <div className="row">
              <Pill
                label={
                  done(s, v, me.id)
                    ? "Complete"
                    : (progress(s, v.id, me.id)?.at || 0) +
                      " / " +
                      v.steps.length
                }
              />
              <button
                className="secondary"
                onClick={() => go(alum ? "Lesson" : "This week", v.id, 0)}
              >
                {alum ? "Review" : "Open week"}
              </button>
            </div>
          </div>
        ))}
      </>
    );
  if (page === "Attendance") {
    const r = stats(s, me.id, active);
    return (
      <>
        <h1>My attendance</h1>
        <div className="card">
          <h2>
            {r.pres} of {r.marked} workshops attended
          </h2>
          <p>
            Officers record attendance in person. Excused and unmarked sessions
            are excluded.
          </p>
          {active.map((v) => (
            <div className="line row spread" key={v.id}>
              <b>
                {wk(v.num)} · {v.title}
              </b>
              <span>{fmt(v.workshop, false)}</span>
              <Pill label={s.attendance[key(v.id, me.id)] || "Unmarked"} />
            </div>
          ))}
        </div>
      </>
    );
  }
  if (page === "Practice")
    return (
      <>
        <h1>Practice</h1>
        <p>
          Work through these problems with your officer. Each opens on LeetCode.
        </p>
        {active.every((v) => v.practice > now) && (
          <Empty>No practice links released yet.</Empty>
        )}
        {active
          .filter((v) => v.practice <= now)
          .map((v) => (
            <div key={v.id} className="card">
              <h2>
                {wk(v.num)} · {v.title}
              </h2>
              {v.problems.map((a, i) => (
                <div className="line row wrap" key={i}>
                  <b className="grow">{a.title}</b>
                  <Pill label={a.level} />
                  <a
                    className="secondary"
                    href={a.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open LeetCode
                  </a>
                </div>
              ))}
              {v.slides && (
                <a
                  className="link"
                  href={v.slides}
                  target="_blank"
                  rel="noreferrer"
                >
                  Workshop slides
                </a>
              )}
              {v.solutions && v.solutionAt <= now && (
                <a
                  className="link"
                  href={v.solutions}
                  target="_blank"
                  rel="noreferrer"
                >
                  View solutions
                </a>
              )}
            </div>
          ))}
      </>
    );
  if (page === "Homework")
    return (
      <>
        <div className="row spread wrap">
          <h1>Homework</h1>
          <WeekSelect />
        </div>
        {!complete || w.homework > now ? (
          <div className="card stack">
            <LockKeyhole />
            <h2>
              {!complete
                ? "Finish pre-work to unlock homework"
                : "Homework opens " + fmt(w.homework) + " CT"}
            </h2>
            {!complete && (
              <button
                className="primary fit"
                onClick={() => go("Lesson", w.id, count)}
              >
                Continue pre-work
              </button>
            )}
          </div>
        ) : (
          <Homework key={w.id} />
        )}
      </>
    );
  const owner = s.people.find((p) => p.id === me.group);
  return (
    <>
      <div className="hero">
        <div className="relative z-1">
          <span className="eyebrow">{wk(w.num)} &nbsp; / &nbsp; Python</span>
          <h1>{w.title}</h1>
          <p>{w.summary}</p>
          <button
            className="primary"
            onClick={() => go(complete ? "Homework" : "Lesson", w.id, count)}
          >
            {complete ? (
              <ClipboardList size={18} />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            {complete
              ? "View homework"
              : count
                ? "Resume lesson"
                : "Start lesson"}
          </button>
        </div>
        <Graph />
      </div>
      <div className="split">
        <Steps week={w} />
        <div className="stack">
          <section className="card">
            <h2>Live workshop</h2>
            <div className="detail">
              <CalendarDays />
              {fmt(w.workshop)} CT
            </div>
            <div className="detail">
              <MapPin />
              {w.room || "Room to be announced"}
            </div>
            <div className="detail">
              <GraduationIcon />
              {owner?.name || "Officer to be assigned"}
            </div>
            {w.practice <= now && (
              <button className="link mt" onClick={() => go("Practice", w.id)}>
                View practice problems
              </button>
            )}
          </section>
          <section className="card">
            <div className="row spread">
              <h2>Homework</h2>
              <Pill
                label={
                  !complete || w.homework > now
                    ? "Locked"
                    : w.problems.every((_, i) => latest(s, w.id, me.id, i))
                      ? "Submitted"
                      : "Open"
                }
              />
            </div>
            <div className="detail">
              <Clock3 />
              Due {fmt(w.due)} CT
            </div>
            <p>
              {!complete
                ? "Complete all " +
                  w.steps.length +
                  " pre-work steps to unlock this assignment."
                : w.homework > now
                  ? "Opens " + fmt(w.homework) + " CT"
                  : w.problems.length +
                    " LeetCode problems · Screenshots or PDFs and explanations"}
            </p>
            {complete && (
              <button
                className="secondary full mt"
                onClick={() => go("Homework", w.id)}
              >
                View homework
              </button>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
function GraduationIcon() {
  return <BookOpen />;
}
function Lesson() {
  const { me, w, step: i, s, send, go, toast } = useTip();
  const p = progress(s, w.id, me.id),
    at = p?.at || 0,
    read = i < at,
    alum = me.role === "Alumni",
    a = w.steps[i];
  const [code, setCode] = useState(p?.code[i] ?? a?.code ?? ""),
    [feedback, setFeedback] = useState(""),
    [answer, choose] = useState(a?.options?.indexOf(p?.answers[i] || "") ?? -1),
    [busy, wait] = useState(false),
    [hint, hints] = useState(false),
    [r, setR] = useState<Result>(),
    [saved, mark] = useState(true),
    [passed, setPass] = useState(false);
  const last = useRef(code);
  useEffect(() => {
    if (!p && !alum && i === 0) send({ type: "start", w: w.id });
  }, []);
  useEffect(() => {
    if (read || last.current === code) return;
    mark(false);
    const timer = setTimeout(async () => {
      if (await send({ type: "save", i, w: w.id, code })) {
        last.current = code;
        mark(true);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [code, read]);
  if (!a || i > at || (alum && !read))
    return (
      <button className="secondary" onClick={() => go("This week")}>
        Return to coursework
      </button>
    );
  const isPy = a.type === "Python",
    quiz = a.type === "Quiz",
    final = i === w.steps.length - 1;
  async function run(submit = false) {
    wait(true);
    try {
      if (isPy) {
        if (!demo) {
          if (!submit) {
            setR(await remote({ type: "run", code, w: w.id, i }));
            return;
          }
        } else {
          const result = await runPython(
            code,
            submit ? a.tests! : a.tests!.slice(0, 1),
          );
          setR(result);
          if (!submit || !result.ok) return;
        }
      }
      if (
        submit &&
        (await send({
          type: "pass",
          i,
          w: w.id,
          code,
          answer,
          passed: true,
          onResult: setR,
          onError: quiz ? setFeedback : undefined,
        }))
      ) {
        mark(true);
        setPass(true);
      }
    } catch (e: any) {
      toast(e.message);
    } finally {
      wait(false);
    }
  }
  const back = () => go(alum ? "Archive" : "This week", w.id);
  return (
    <div className="lessonPage">
      <header className="top">
        <button
          className="link"
          onClick={async () => {
            if (isPy && !read && !saved)
              await send({ type: "save", i, w: w.id, code });
            back();
          }}
        >
          <ChevronLeft size={18} />
          {w.title}
        </button>
        <div className="grow" />
        <span className="muted small">
          {read ? "Completed" : saved ? "Saved" : "Saving…"}
        </span>
      </header>
      <div className="lessonTop">
        <b>Pre-work</b>
        <span>
          Step {i + 1} of {w.steps.length}
        </span>
        <div className="bar">
          {w.steps.map((_, j) => (
            <span
              key={j}
              className={j < at ? "complete" : i === j ? "on" : ""}
            />
          ))}
        </div>
      </div>
      <div className={isPy ? "workspace" : "study"}>
        <article>
          <div className="eyebrow">
            {isPy ? "Python activity" : quiz ? "Quick quiz" : "Reading"}
          </div>
          <h1>{a.title}</h1>
          <p className="prose">{a.body}</p>
          {quiz &&
            a.options?.map((x, j) => (
              <button
                disabled={read || busy}
                key={j}
                className={"answer " + (answer === j ? "chosen" : "")}
                onClick={() => {
                  setFeedback("");
                  choose(j);
                }}
              >
                {String.fromCharCode(65 + j)}. &nbsp;{x}
              </button>
            ))}
          {quiz && !read && feedback && (
            <p role="alert" className="notice">
              {feedback}
            </p>
          )}
          {a.hint && !read && (
            <>
              <button className="link mt" onClick={() => hints(!hint)}>
                <Lightbulb size={17} />
                {hint ? "Hide" : "Show"} hint
              </button>
              {hint && <p>{a.hint}</p>}
            </>
          )}
          {read && (
            <div className="success" role="status">
              <CheckCircle2 />
              {passed ? "Nice work! " : ""}
              {final
                ? "Pre-work complete"
                : quiz
                  ? "Correct answer"
                  : "Step complete"}
            </div>
          )}
        </article>
        {isPy && (
          <section className="code">
            <div className="row spread codeHeader">
              <b>main.py</b>
              <span>Python 3</span>
              {!read && (
                <button
                  onClick={() => {
                    setCode(a.code!);
                    setR(undefined);
                  }}
                  className="icon"
                  aria-label="Reset starter code"
                >
                  <RotateCcw size={17} />
                </button>
              )}
            </div>
            <Suspense fallback={<p>Opening editor…</p>}>
              <Editor
                value={code}
                locked={read || busy}
                change={(v) => {
                  setCode(v);
                  setR(undefined);
                }}
              />
            </Suspense>
            <div className="console">
              <div className="row spread">
                <b>Test results</b>
                <span>
                  {busy
                    ? "Running…"
                    : r?.ok
                      ? r.passed + " checks passed"
                      : r?.error
                        ? "Try again"
                        : ""}
                </span>
              </div>
              <pre>
                {r?.out || r?.error ? "" : "Run your code to see the output."}
                {r?.out}
                {r?.error}
              </pre>
              <small>Example check</small>
              <pre>{a.tests?.[0]}</pre>
            </div>
          </section>
        )}
      </div>
      <footer className="actions">
        {i > 0 && (
          <button
            className="secondary"
            onClick={() => go("Lesson", w.id, i - 1)}
          >
            Previous
          </button>
        )}
        <div className="grow" />
        {isPy && !read && (
          <button className="secondary" disabled={busy} onClick={() => run()}>
            Run code
          </button>
        )}
        {read ? (
          <button
            className="primary"
            onClick={() => (final ? back() : go("Lesson", w.id, i + 1))}
          >
            {final ? "Finish" : "Next"}
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy || (quiz && answer < 0)}
            onClick={() => run(true)}
          >
            {busy
              ? "Checking…"
              : isPy
                ? "Submit"
                : quiz
                  ? "Check answer"
                  : "Mark complete"}
          </button>
        )}
      </footer>
    </div>
  );
}
function Homework() {
  const { s, me, w } = useTip(),
    [n, pick] = useState(0);
  return (
    <>
      <p>Due {fmt(w.due)} CT · Late work is accepted and labeled.</p>
      <div className="split reverse">
        <div className="stack">
          {w.problems.map((a, i) => {
            const e = latest(s, w.id, me.id, i);
            return (
              <button
                className={"card hw " + (n === i ? "chosen" : "")}
                key={i}
                onClick={() => pick(i)}
              >
                <b>{a.title}</b>
                <Pill
                  label={
                    e?.state ||
                    (Date.now() > w.due ? "Missing" : "Not submitted")
                  }
                />
              </button>
            );
          })}
        </div>
        <Submission key={n} n={n} />
      </div>
    </>
  );
}
function Submission({ n }: { n: number }) {
  const { s, me, w, send, toast } = useTip(),
    hist = s.entries.filter(
      (e) => e.w === w.id && e.uid === me.id && e.p === n,
    ),
    e = hist[0],
    a = w.problems[n],
    k = "draft:" + me.id + ":" + w.id + ":" + w.version + ":" + n;
  const [form, set] = useState({
      shot: "",
      why: e?.why || "",
      time: e?.time || "",
      space: e?.space || "",
    }),
    [edit, start] = useState(!e || e.state === "Needs revision"),
    [busy, wait] = useState(false);
  useEffect(() => {
    db(k).then((f) => {
      if (f) set(f);
    });
  }, [k]);
  const picker = useRef<HTMLInputElement>(null);
  async function upload(files: FileList) {
    if (busy) return;
    if (files.length !== 1) return toast("Choose one screenshot or PDF.");
    wait(true);
    try {
      patch({ shot: await attachment(files[0]) });
    } catch (error: any) {
      toast(error.message);
    } finally {
      wait(false);
    }
  }
  function patch(x: Partial<typeof form>) {
    set((v) => {
      const f = { ...v, ...x };
      db(k, f).catch(() => toast("Unable to save local draft"));
      return f;
    });
  }
  return (
    <section className="card stack">
      <div className="row spread wrap">
        <h2>{a.title}</h2>
        <a href={a.url} target="_blank" rel="noreferrer" className="link">
          Open LeetCode
        </a>
      </div>
      {e && (
        <>
          <div className="row wrap">
            <Pill label={e.state} />
            {e.late && <Pill label="Late" />}
            <span className="muted small">
              {fmt(e.at)} CT · v{hist.length}
            </span>
          </div>
          {e.note && (
            <p className="notice">
              {e.by} · {e.note}
            </p>
          )}
          {!edit && e.state !== "Approved" && (
            <button className="secondary" onClick={() => start(true)}>
              Replace submission
            </button>
          )}
        </>
      )}
      {edit && (
        <form
          className="stack"
          onSubmit={async (ev) => {
            ev.preventDefault();
            wait(true);
            if (
              await send(
                { type: "submit", w: w.id, p: n, ...form },
                "Homework submitted",
              )
            ) {
              start(false);
              set({ ...form, shot: "" });
              await db(k, null);
            }
            wait(false);
          }}
        >
          <input
            hidden
            type="file"
            ref={picker}
            accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
            onChange={(ev) => {
              const files = ev.currentTarget.files;
              if (files?.length) upload(files);
              ev.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            className="drop"
            disabled={busy}
            onClick={() => picker.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files);
            }}
          >
            <Upload />
            {form.shot ? "Replace attachment" : "Upload an accepted result"}
            <small>PNG, JPEG, WebP or PDF · Up to 12 MB</small>
          </button>
          {form.shot && (
            <>
              <Shots src={form.shot} />
              <button
                type="button"
                className="link danger fit"
                disabled={busy}
                onClick={() => patch({ shot: "" })}
              >
                Remove attachment
              </button>
            </>
          )}
          <label>
            Explain your approach
            <textarea
              required
              rows={5}
              value={form.why}
              onChange={(ev) => patch({ why: ev.target.value })}
              placeholder="What did you do and why did it work?"
            />
          </label>
          <div className="row wrap">
            {(["time", "space"] as const).map((f) => (
              <label className="grow" key={f}>
                {f === "time" ? "Time" : "Space"} complexity
                <input
                  required
                  value={form[f]}
                  onChange={(ev) => patch({ [f]: ev.target.value })}
                  placeholder="O(n)"
                />
              </label>
            ))}
          </div>
          <small>Draft saved on this device</small>
          <button
            className="primary"
            disabled={
              busy ||
              !form.shot ||
              !form.why.trim() ||
              !form.time.trim() ||
              !form.space.trim()
            }
          >
            Submit {e ? "revision" : "homework"}
          </button>
        </form>
      )}
      {hist.map((v, j) => (
        <details key={v.id}>
          <summary>
            Version {hist.length - j} · {fmt(v.at)} · {v.state}
          </summary>
          <Shots src={v.shot} />
          <p>{v.why}</p>
          <p>
            Time {v.time} · Space {v.space}
          </p>
          {v.note && (
            <p>
              {v.by} · {v.note}
            </p>
          )}
        </details>
      ))}
    </section>
  );
}

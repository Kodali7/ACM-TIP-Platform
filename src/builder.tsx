import { useState } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  CalendarClock,
} from "lucide-react";
import { useTip, fmt, wk, Pill, Empty } from "./shared";
import { template, uid, type Week, type Step, live } from "./data";
const stamp = (n: number) => {
  if (!n) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Chicago",
  }).formatToParts(n);
  const f = (t: string) => parts.find((a) => a.type === t)?.value;
  return (
    f("year") +
    "-" +
    f("month") +
    "-" +
    f("day") +
    "T" +
    f("hour") +
    ":" +
    f("minute")
  );
};
function central(t: string) {
  if (!t) return 0;
  for (const zone of ["-05:00", "-06:00"]) {
    const n = Date.parse(t + zone);
    if (stamp(n) === t) return n;
  }
  return 0;
}
export function Builder() {
  const { s, dir, send } = useTip(),
    [draftWeek, set] = useState<Week>(),
    [tab, change] = useState("Pre-work"),
    [idx, pick] = useState(0);
  const all = [...s.drafts, ...s.weeks.slice().reverse()],
    weeks = all
      .filter((v, i) => all.findIndex((x) => x.id === v.id) === i)
      .sort((a, b) => b.num - a.num);
  function start(v: Week) {
    set(structuredClone(v));
    pick(0);
    change("Pre-work");
  }
  function next() {
    const t = template(s.term, Math.max(0, ...weeks.map((w) => w.num)) + 1);
    return {
      ...t,
      title: "",
      id: uid(),
      summary: "",
      steps: [],
      problems: [],
      room: "",
      release: 0,
      practice: 0,
      homework: 0,
      workshop: 0,
      due: 0,
      solutionAt: 0,
    };
  }
  const v = draftWeek;
  if (!v)
    return (
      <>
        <div className="row spread wrap">
          <h1>Coursework</h1>
          <button className="primary" onClick={() => start(next())}>
            <Plus size={18} />
            New week
          </button>
        </div>
        <p>
          {dir
            ? "Publish now or schedule a release. Editing creates a new version for participants who have not started."
            : "Draft changes for the director to review and publish."}
        </p>
        {weeks.map((q) => {
          const draft = s.drafts.includes(q),
            published = live(s).find((x) => x.id === q.id);
          return (
            <section key={q.id} className="card stack">
              <div className="row spread wrap">
                <span className="eyebrow">
                  {wk(q.num)} · {s.term}
                </span>
                <div className="row">
                  {published && <Pill label={"Live v" + published.version} />}
                  {draft ? (
                    <Pill label="Draft" />
                  ) : q.release > Date.now() ? (
                    <Pill label="Scheduled" />
                  ) : (
                    <Pill label="Published" />
                  )}
                </div>
              </div>
              <h2>{q.title || "Untitled week"}</h2>
              <p>
                {q.steps.length} steps · {q.problems.length} problems ·{" "}
                {draft ? "Draft" : fmt(q.release) + " CT"}
              </p>
              <div className="row wrap">
                <button className="secondary" onClick={() => start(q)}>
                  Edit {draft ? "draft" : "week"}
                </button>
                <button
                  className="link"
                  onClick={() =>
                    start({
                      ...q,
                      ...next(),
                      title: q.title + " copy",
                      summary: q.summary,
                      steps: structuredClone(q.steps),
                      problems: structuredClone(q.problems),
                      slides: q.slides,
                      solutions: q.solutions,
                    })
                  }
                >
                  Duplicate
                </button>
                {dir && !draft && (
                  <button
                    className="link danger"
                    onClick={() =>
                      confirm(
                        "Remove this week from active coursework and return it to drafts?",
                      ) &&
                      send({ type: "unpublish", w: q.id }, "Moved to drafts")
                    }
                  >
                    Unpublish
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </>
    );
  const patch = (x: Partial<Week>) => set({ ...v, ...x }),
    step = v.steps[idx],
    edit = (x: Partial<Step>) =>
      patch({ steps: v.steps.map((a, i) => (idx === i ? { ...a, ...x } : a)) });
  function add(type: Step["type"]) {
    if (!v) return;
    const a: Step = {
      type,
      title: "",
      body: "",
      hint: "",
      ...(type === "Quiz"
        ? { options: ["", "", ""], correct: 0 }
        : type === "Python"
          ? { code: "def solve(x):\n    pass", tests: ["assert solve(2) == 4"] }
          : {}),
    };
    patch({ steps: [...v.steps, a] });
    pick(v.steps.length);
  }
  function move(to: number) {
    if (!v) return;
    const list = [...v.steps];
    list.splice(to, 0, ...list.splice(idx, 1));
    patch({ steps: list });
    pick(to);
  }
  async function save(publish: boolean, now = false) {
    if (!v) return;
    const week = { ...v, release: now ? Date.now() - 1000 : v.release };
    if (
      await send(
        { type: publish ? "publish" : "draft", week },
        publish ? "Release saved" : "Draft saved",
      )
    )
      set(undefined);
  }
  return (
    <>
      <div className="row spread wrap">
        <h1>{v.title || "New week"}</h1>
        <div className="row">
          <button
            className="link"
            onClick={() =>
              confirm("Leave the editor without saving changes?") &&
              set(undefined)
            }
          >
            Cancel
          </button>
          <button className="secondary" onClick={() => save(false)}>
            Save draft
          </button>
          {dir && (
            <button className="primary" onClick={() => change("Release")}>
              Release settings
            </button>
          )}
        </div>
      </div>
      <section className="card stack">
        <div className="fields">
          <label>
            Week
            <input
              type="number"
              min="1"
              value={v.num}
              onChange={(e) => patch({ num: +e.target.value })}
            />
          </label>
          <label>
            Topic title
            <input
              value={v.title}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </label>
        </div>
        <label>
          Learning goal
          <input
            value={v.summary}
            onChange={(e) => patch({ summary: e.target.value })}
          />
        </label>
      </section>
      <div className="segments tabs">
        {["Pre-work", "Homework", "Release"].map((t) => (
          <button
            key={t}
            className={t === tab ? "active" : ""}
            onClick={() => change(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Pre-work" && (
        <div className="split reverse">
          <section className="card stack">
            <h2>Steps</h2>
            {v.steps.map((a, i) => (
              <button
                key={i}
                className={"stepPick " + (idx === i ? "chosen" : "")}
                onClick={() => pick(i)}
              >
                {i + 1}. {a.title || a.type}
              </button>
            ))}
            <b>Add a step</b>
            {(["Read", "Quiz", "Python"] as const).map((t) => (
              <button key={t} className="secondary" onClick={() => add(t)}>
                <Plus size={14} />
                {t}
              </button>
            ))}
          </section>
          {step ? (
            <section className="card stack">
              <div className="row">
                <h2 className="grow">{step.type}</h2>
                <button
                  className="icon"
                  disabled={idx === 0}
                  aria-label="Move up"
                  onClick={() => move(idx - 1)}
                >
                  <ChevronUp />
                </button>
                <button
                  className="icon"
                  aria-label="Move down"
                  disabled={idx === v.steps.length - 1}
                  onClick={() => move(idx + 1)}
                >
                  <ChevronDown />
                </button>
                <button
                  className="icon danger"
                  aria-label="Delete step"
                  onClick={() => {
                    patch({ steps: v.steps.filter((_, i) => idx !== i) });
                    pick(0);
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>
              <label>
                Step title
                <input
                  value={step.title}
                  onChange={(e) => edit({ title: e.target.value })}
                />
              </label>
              <label>
                Instructions
                <textarea
                  rows={5}
                  value={step.body}
                  onChange={(e) => edit({ body: e.target.value })}
                />
              </label>
              {step.type === "Quiz" && (
                <>
                  <b>Choose the correct answer</b>
                  {step.options!.map((o, j) => (
                    <div className="row" key={j}>
                      <input
                        type="radio"
                        aria-label={"Correct choice " + (j + 1)}
                        checked={step.correct === j}
                        onChange={() => edit({ correct: j })}
                      />
                      <input
                        value={o}
                        aria-label={"Choice " + (j + 1)}
                        onChange={(e) =>
                          edit({
                            options: step.options!.map((o, k) =>
                              j === k ? e.target.value : o,
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                </>
              )}
              {step.type === "Python" && (
                <>
                  <label>
                    Starter code
                    <textarea
                      className="mono"
                      rows={7}
                      value={step.code}
                      onChange={(e) => edit({ code: e.target.value })}
                    />
                  </label>
                  <label>
                    Python checks · One per line, example first
                    <textarea
                      className="mono"
                      rows={5}
                      value={step.tests!.join("\n")}
                      onChange={(e) =>
                        edit({ tests: e.target.value.split("\n") })
                      }
                    />
                  </label>
                </>
              )}
              {step.type !== "Read" && (
                <label>
                  Hint
                  <input
                    value={step.hint || ""}
                    onChange={(e) => edit({ hint: e.target.value })}
                  />
                </label>
              )}
            </section>
          ) : (
            <Empty>Add a reading, quiz or Python activity.</Empty>
          )}
        </div>
      )}
      {tab === "Homework" && (
        <>
          <p>
            Each problem requires a screenshot, explanation, time complexity and
            space complexity.
          </p>
          {v.problems.map((a, i) => (
            <div className="card stack" key={i}>
              <div className="row spread">
                <h2>Problem {i + 1}</h2>
                <button
                  className="icon danger"
                  aria-label="Delete problem"
                  onClick={() =>
                    patch({ problems: v.problems.filter((_, j) => i !== j) })
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {(["title", "url", "level"] as const).map((k) => (
                <label key={k}>
                  {k === "url"
                    ? "LeetCode URL"
                    : k === "title"
                      ? "Problem title"
                      : "Difficulty"}
                  <input
                    value={a[k]}
                    onChange={(e) =>
                      patch({
                        problems: v.problems.map((q, j) =>
                          i === j ? { ...a, [k]: e.target.value } : q,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
          <button
            className="secondary fit"
            onClick={() =>
              patch({
                problems: [
                  ...v.problems,
                  { title: "", url: "", level: "Easy" },
                ],
              })
            }
          >
            <Plus size={16} />
            Add problem
          </button>
        </>
      )}
      {tab === "Release" && (
        <section className="card stack">
          <h2>Workshop & releases</h2>
          <p>
            All times are Dallas local time. Pre-work gates homework. Practice
            links open separately for the live session.
          </p>
          <label>
            Location
            <input
              value={v.room}
              onChange={(e) => patch({ room: e.target.value })}
            />
          </label>
          <div className="fields">
            {(
              [
                ["release", "Publish pre-work"],
                ["workshop", "Workshop starts"],
                ["practice", "Practice & slides"],
                ["homework", "Open homework"],
                ["due", "Homework due"],
                ["solutionAt", "Release solutions"],
              ] as const
            ).map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  type="datetime-local"
                  value={stamp(v[k])}
                  onChange={(e) => patch({ [k]: central(e.target.value) })}
                />
              </label>
            ))}
          </div>
          <label>
            Slides link (optional)
            <input
              value={v.slides}
              onChange={(e) => patch({ slides: e.target.value })}
            />
          </label>
          <label>
            Solution link (optional)
            <input
              value={v.solutions}
              onChange={(e) => patch({ solutions: e.target.value })}
            />
          </label>
          {dir ? (
            <div className="row wrap">
              <button className="secondary" onClick={() => save(true, true)}>
                Publish pre-work now
              </button>
              <button className="primary" onClick={() => save(true)}>
                <CalendarClock size={17} />
                Save releases
              </button>
            </div>
          ) : (
            <p>
              Only a director can publish. Save your proposed schedule as a
              draft.
            </p>
          )}
        </section>
      )}
    </>
  );
}

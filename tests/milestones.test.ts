import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPyodide } from "pyodide";
import { seed, apply, person, repairDemo } from "../src/data.ts";
import { view } from "../supabase/functions/_shared/view.ts";
import { parseProject } from "../supabase/functions/_shared/projects.ts";
import {
  advance,
  checks,
  caseProgram,
  newAttempt,
  saveAttempt,
} from "../src/milestones.ts";
import history from "../src/browser-history.json";
import queue from "../src/workshop-queue.json";

test("Questions round-trip as data and reject invalid stages, function names and cases", () => {
  assert.deepEqual(
    parseProject({ ...history, id: "override", published: true }),
    history,
  );
  assert.throws(() => parseProject({ ...history, stages: [] }), /2–8/);
  for (const patch of [
    { cases: [] },
    { cases: [{ args: [] }] },
    { cases: [{ args: "x", expected: 1 }] },
    { fn: "fn()" },
  ]) {
    assert.throws(
      () =>
        parseProject({
          ...history,
          stages: [history.stages[0], { ...history.stages[1], ...patch }],
        }),
      /Milestone 2/,
    );
  }
});
test("Officers import drafts, directors publish reviewed versions, hidden projects stay private", () => {
  const s = seed();
  s.projects = undefined;
  const visible = (id = "p0") => view(s, person(s, id)).projects;
  const draft = {
    type: "projectDraft",
    project: history,
    term: s.term,
    published: true,
  };
  assert.throws(() => apply(s, "p0", draft));
  apply(s, "o0", draft);
  assert.equal(visible()?.length, 0);
  const id = visible("o0")![0].id;
  const publish = { ...draft, id, type: "projectVisibility" };
  assert.throws(() => apply(s, "o0", publish));
  apply(s, "o0", { ...draft, id, project: queue, previous: history });
  assert.ok(visible("o0")![0].revision);
  assert.throws(() => apply(s, "director", publish), /changed/);
  apply(s, "director", { ...publish, project: queue });
  assert.deepEqual(visible()![0].project, queue);
  assert.equal(visible("alum")?.length, 0);
  assert.throws(() => apply(s, "o0", { ...draft, id, previous: queue }));
  apply(s, "director", { ...publish, project: queue, published: false });
  assert.equal(visible()?.length, 0);
  apply(s, "director", { ...publish, project: queue });
  apply(s, "director", { type: "term", term: "Next semester" });
  assert.equal(visible("o0")![0].published, false);
  assert.notEqual(visible("o0")![0].id, id);
  assert.throws(() => apply(s, "director", draft));
});
test("Demo repair preserves existing projects and older attempts cannot overwrite newer ones", () => {
  const s = seed();
  delete s.projects;
  repairDemo(s);
  const projects = structuredClone(s.projects);
  repairDemo(s);
  assert.deepEqual(s.projects, projects);
  const a = { ...newAttempt(history), revision: 1 };
  assert.equal(saveAttempt(undefined, a), a);
  assert.throws(() => saveAttempt(a, a), /Another tab/);
  assert.throws(() => advance(history, a, "code", []));
  assert.throws(() =>
    advance(history, a, "code", [{ pass: true, actual: "ok" }]),
  );
});
test("Real Pyodide: both sample projects, failures, cumulative cases, saved snapshots and final gate", async () => {
  const py = await loadPyodide();
  const back = `def navigate(events):
    current = "home"
    past, future = [], []
    for e in events:
        if e == "back":
            if past:
                future.append(current)
                current = past.pop()
        elif e == "forward":
            if future:
                past.append(current)
                current = future.pop()
        else:
            past.append(current)
            current = e
            future.clear()
    return current`;
  const help = `def waiting(events):
    q = []
    for e in events:
        if e == "next":
            if q: q.pop(0)
        elif e.startswith("-"):
            if e[1:] in q: q.remove(e[1:])
        elif e not in q: q.append(e)
    return q`;
  for (const [p, code] of [
    [history, back],
    [queue, help],
  ] as const) {
    let a = newAttempt(p);
    const run = (source: string, i: number) =>
      JSON.parse(py.runPython(caseProgram(source, checks(p, i))));
    assert.throws(() => advance(p, a, p.starter, run(p.starter, 0)));
    assert.throws(() => run("def oops(", 0), /SyntaxError/);
    for (const i of [0, 1, 2]) {
      if (i === 1) {
        const regression = run(
          code
            .replace("return current", "return 'broken'")
            .replace("return q", "return []"),
          i,
        );
        assert.equal(regression[0].pass, false);
        assert.throws(() => advance(p, a, code, regression));
      }
      const source = code + "\n# milestone " + i;
      a = advance(p, a, source, run(source, i));
      assert.equal(a.snapshots.length, i + 1);
      assert.equal(a.draft, source);
      assert.equal(a.snapshots[0], code + "\n# milestone 0");
    }
    assert.throws(() => advance(p, a, code, run(code, 2)));
  }
});

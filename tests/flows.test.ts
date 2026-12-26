import { test } from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  apply,
  sign,
  progress,
  person,
  live,
  weekFor,
  latest,
  key,
  stats,
  done,
} from "../src/data.ts";
import { view } from "../supabase/functions/_shared/view.ts";
test("Officers can cover all 40 participants while keeping groups of 10", () => {
  const s = seed();
  assert.equal(
    s.people.filter((p) => p.role === "Participant" && p.status === "Active")
      .length,
    40,
  );
  const scoped = view(s, person(s, "o0"));
  assert.equal(
    scoped.people.filter((p) => p.role === "Participant").length,
    40,
  );
  assert.equal(scoped.people.filter((p) => p.group === "o0").length, 10);
  assert.equal(scoped.people.filter((p) => p.role === "Officer").length, 4);
  assert(
    !scoped.people.find((p) => p.status === "Pending" || p.role === "Alumni"),
  );
  assert(scoped.progress.some((p) => p.uid === "p10"));
  const e = latest(scoped, "stack", "p10", 0)!;
  assert(e.shot);
  apply(s, "o0", {
    type: "review",
    entry: e.id,
    state: "Approved",
    note: "Covered",
  });
  assert.equal(latest(s, "stack", "p10", 0)?.state, "Approved");
  apply(s, "o0", {
    type: "attendance",
    uid: "p10",
    w: "stack",
    mark: "Present",
  });
  assert.equal(s.attendance[key("stack", "p10")], "Present");
  assert.throws(() =>
    apply(s, "p0", {
      type: "attendance",
      uid: "p10",
      w: "stack",
      mark: "Present",
    }),
  );
  assert.throws(() =>
    apply(s, "o0", { type: "role", uid: "p10", role: "Officer" }),
  );
  apply(s, "o0", {
    type: "attendance",
    uid: "p0",
    w: "stack",
    mark: "Present",
  });
  assert.equal(s.attendance[key("stack", "p0")], "Present");
  assert.equal(stats(s, "p0").marked, 3);
  apply(s, "o0", {
    type: "attendance",
    uid: "p0",
    w: "stack",
    mark: "Excused",
  });
  assert.equal(stats(s, "p0").marked, 2);
});
test("Invited account is automatic, unmatched email waits for a director", () => {
  const s = seed();
  apply(s, "o0", { type: "invite", emails: ["Invite@Example.COM"] });
  assert.equal(sign(s, "invite@example.com", "Invited").status, "Active");
  const p = sign(s, "nonmember@example.com", "Request");
  assert.equal(view(s, p).people.length, 1);
  assert.throws(() =>
    apply(s, "o0", { type: "decision", uid: p.id, allow: true }),
  );
  assert.throws(() => apply(s, "o0", { type: "invite", emails: [p.email] }));
  apply(s, "director", {
    type: "decision",
    uid: p.id,
    allow: true,
    group: "o1",
  });
  assert.equal(p.status, "Active");
  assert.equal(p.group, "o1");
  assert.throws(() =>
    apply(s, p.id, { type: "role", uid: p.id, role: "Director" }),
  );
});
test("Officer drafts cannot publish. A future release takes effect only after its time.", () => {
  const s = seed(),
    now = Date.now(),
    v = {
      ...live(s)[0],
      title: "Future",
      id: "future",
      release: now + 1000,
      practice: now + 2000,
      homework: now + 3000,
    };
  apply(s, "o0", { type: "draft", week: v });
  assert.throws(() => apply(s, "o0", { type: "publish", week: v }));
  apply(s, "director", { type: "publish", week: v });
  assert(!live(s, now).some((w) => w.id === v.id));
  assert(live(s, now + 1100).some((w) => w.id === v.id));
  assert.equal(view(s, person(s, "p0"), now).drafts.length, 0);
});
test("Required sequential lessons gate homework and retain completed versions", () => {
  const s = seed(),
    w = live(s)[0],
    u = "p0";
  const sub = {
    type: "submit",
    w: w.id,
    p: 0,
    shot: "sample",
    why: "Stack",
    time: "O(n)",
    space: "O(n)",
  };
  assert.throws(() => apply(s, u, sub));
  assert.throws(() => apply(s, u, { type: "pass", w: w.id, i: 5, answer: 1 }));
  assert.throws(() =>
    apply(s, u, { type: "pass", w: w.id, i: 2, passed: false }),
  );
  for (const i of [2, 3, 4])
    apply(s, u, { type: "pass", w: w.id, i, code: "test", passed: true });
  assert.throws(() => apply(s, u, { type: "pass", w: w.id, i: 5, answer: 0 }));
  apply(s, u, { type: "pass", w: w.id, i: 5, answer: 1 });
  assert(done(s, w, u));
  assert.throws(() => apply(s, u, { ...sub, shot: "" }));
  apply(s, u, sub, w.due + 1);
  const e = latest(s, w.id, u, 0)!;
  assert(e.late);
  assert.throws(() =>
    apply(s, "p1", {
      type: "review",
      entry: e.id,
      state: "Approved",
      note: "",
    }),
  );
  apply(s, "o0", {
    type: "review",
    entry: e.id,
    state: "Needs revision",
    note: "Explain why",
  });
  apply(s, u, sub, w.due + 2);
  assert.equal(s.entries.filter((x) => x.w === w.id && x.uid === u).length, 2);
  assert.throws(() =>
    apply(s, "o0", {
      type: "review",
      entry: e.id,
      state: "Approved",
      note: "",
    }),
  );
  apply(s, "director", {
    type: "publish",
    week: { ...w, title: "New version" },
  });
  assert.equal(weekFor(s, live(s)[0], u).title, "Stacks");
  apply(s, "director", { type: "role", role: "Alumni", uid: u });
  const historical = view(s, person(s, u));
  assert.equal(historical.weeks.length, 0);
  assert.equal(
    historical.progress.find((p) => p.id === "stack")?.week.title,
    "Stacks",
  );
  assert.throws(() => apply(s, u, sub));
});
test("Cohort handoff keeps only fully completed read-only lessons", () => {
  const s = seed();
  apply(s, "director", { type: "term", term: "Next" });
  const a = view(s, person(s, "p0"));
  assert.equal(a.progress.length, 2);
  assert(!a.progress.some((p) => p.id === "stack"));
  assert(!a.progress.some((p) => p.week.problems.length));
  assert(s.drafts.every((d) => !d.release && d.term === "Next"));
});
test("No upcoming test answers leak in the connected participant view", () => {
  const s = seed(),
    v = view(s, person(s, "p0"));
  const w = live(v)[0];
  assert.equal(w.steps[2].tests?.length, 1);
  assert.equal(w.steps[3].body, "");
  assert.equal(progress(v, w.id, "p0")?.week.steps[5].correct, undefined);
  assert(!v.people.find((p) => p.id === "p1"));
});

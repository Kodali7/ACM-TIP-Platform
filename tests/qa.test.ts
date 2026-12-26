import { test } from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  seed,
  live,
  person,
  progress,
  repairDemo,
  valid,
  weekFor,
} from "../src/data.ts";
import { view } from "../supabase/functions/_shared/view.ts";
import { dueReminders } from "../supabase/functions/_shared/reminders.ts";
import { saveChange } from "../supabase/functions/_shared/changes.ts";
import {
  decodeAttachment,
  validateFile,
  maxFileBytes,
} from "../supabase/functions/_shared/attachments.ts";

test("Validation explains thresholds and semester names separately from permissions", () => {
  const s = seed();
  for (const [good, risk] of [
    [50, 90],
    [80, 80],
  ])
    assert.throws(
      () => apply(s, "director", { type: "limits", good, risk }),
      /at-risk threshold must be below/,
    );
  assert.throws(
    () => apply(s, "director", { type: "limits", good: 101, risk: 30 }),
    /whole percentages/,
  );
  assert.deepEqual(s.limits, [80, 60]);
  assert.throws(
    () => apply(s, "o0", { type: "limits", good: 50, risk: 90 }),
    /account/,
  );
  assert.throws(
    () => apply(s, "director", { type: "term", term: " " + s.term }),
    /new semester name/,
  );
  apply(s, "director", { type: "limits", good: 75, risk: 45 });
  assert.deepEqual(s.limits, [75, 45]);
});

test("Republishing repaired demo Arrays keeps completed v1 through rollover", () => {
  const s = seed();
  s.weeks.forEach(valid);
  const arrays = s.weeks.find((w) => w.id === "arrays")!;
  const original = arrays.summary;
  const day = 86400000;
  for (const v of [...s.weeks, ...s.progress.map((p) => p.week)]) {
    if (v.id === "intro" || v.id === "arrays") v.practice = live(s)[0].practice;
  }
  s.drafts.push({ ...arrays, summary: "Edited lesson" });
  repairDemo(s);
  s.weeks.forEach(valid);
  s.progress.forEach((p) => valid(p.week));
  assert.equal(s.drafts[0].practice, arrays.release + day);
  assert.throws(
    () =>
      apply(s, "director", {
        type: "publish",
        publishNow: true,
        week: { ...arrays, practice: arrays.homework + 1 },
      }),
    /dates/,
  );
  apply(s, "director", {
    type: "publish",
    week: s.drafts[0],
    publishNow: true,
  });
  const v2 = live(s).find((w) => w.id === "arrays")!;
  assert.equal(v2.version, 2);
  assert.equal(v2.release, arrays.release);
  assert.equal(weekFor(s, v2, "p5").summary, "Edited lesson");
  assert.equal(weekFor(s, v2, "p0").summary, original);
  apply(s, "director", { type: "term", term: "New cohort" });
  const draft = s.drafts.find((d) => d.num === 2)!;
  assert.equal(draft.summary, "Edited lesson");
  assert.notEqual(draft.id, arrays.id);
  apply(s, "director", {
    type: "publish",
    week: { ...arrays, id: draft.id, term: s.term, summary: "Next cohort" },
  });
  for (const id of ["p0", "alum"]) {
    const archived = view(s, person(s, id));
    assert.equal(person(s, id).role, "Alumni");
    assert.equal(progress(archived, "arrays", id)?.week.summary, original);
    assert.equal(progress(archived, "arrays", id)?.week.version, 1);
    assert.equal(
      archived.weeks.length + archived.entries.length + archived.drafts.length,
      0,
    );
    assert.throws(() => apply(s, id, { type: "save", w: draft.id, i: 0 }));
  }
});

test("One reminder per assignment in the 24-hour minute for missing first submissions only", () => {
  const s = seed(),
    w = live(s)[0],
    p = person(s, "p1");
  const now = Math.floor((w.due - 86400000) / 60000) * 60000;
  assert.deepEqual(dueReminders(s, now), []);
  p.reminders = true;
  const first = dueReminders(s, now);
  assert.equal(first.length, 1);
  assert.equal(first[0].email, p.email);
  assert.deepEqual(dueReminders(s, now + 59999), first);
  assert.deepEqual(dueReminders(s, now - 1), []);
  assert.deepEqual(dueReminders(s, now + 60000), []);
  apply(
    s,
    p.id,
    {
      type: "submit",
      w: w.id,
      p: 1,
      shot: "sample",
      why: "why",
      time: "O(n)",
      space: "O(n)",
    },
    now,
  );
  assert.deepEqual(dueReminders(s, now), []);
  apply(
    s,
    "o1",
    {
      type: "review",
      entry: s.entries[0].id,
      state: "Needs revision",
      note: "Explain complexity.",
    },
    now,
  );
  assert.deepEqual(dueReminders(s, now), []);
  s.entries.shift();
  progress(s, w.id, p.id)!.week.due += 60000;
  assert.deepEqual(dueReminders(s, now), []);
  assert.equal(dueReminders(s, now + 60000).length, 1);
  p.role = "Alumni";
  assert.deepEqual(dueReminders(s, now + 60000), []);
});

test("PDF and compressed image signatures, spoofed uploads, truncation and size boundaries", () => {
  const pdf = Buffer.from("%PDF-1.7\n%%EOF\n");
  const uri = (mime: string, b: Buffer) =>
    "data:" + mime + ";base64," + b.toString("base64");
  assert.equal(decodeAttachment(uri("application/pdf", pdf)).extension, "pdf");
  const webp = Buffer.from(
    "UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",
    "base64",
  );
  assert.equal(decodeAttachment(uri("image/webp", webp)).extension, "webp");
  assert.throws(() => decodeAttachment(uri("application/pdf", webp)));
  assert.throws(() => decodeAttachment(uri("image/webp", pdf)));
  assert.throws(() =>
    decodeAttachment(uri("application/pdf", pdf.subarray(0, 9))),
  );
  assert.throws(() => decodeAttachment("data:text/csv;base64,YQ=="));
  assert.throws(() => validateFile(pdf, "image/jpeg"));
  assert.throws(
    () => validateFile(new Uint8Array(maxFileBytes + 1), "application/pdf"),
    /12 MB/,
  );
});

test("40 concurrent workshop changes survive stale reads and run preparation only once per user", async () => {
  let saved = { s: seed(), revision: 0 },
    prepares = 0;
  saved.s.progress = saved.s.progress.filter((p) => p.id !== "stack");
  const read = async () => structuredClone(saved);
  const snapshots = await Promise.all(Array.from({ length: 40 }, () => read()));
  await Promise.all(
    snapshots.map(async (initial, i) => {
      const identify = (s: typeof saved.s) => person(s, "p" + i);
      return saveChange(
        initial,
        identify(initial.s),
        { type: "pass", w: "stack", i: 0 },
        read,
        identify,
        async (next) => {
          if (next.revision !== saved.revision) return false;
          saved = { s: next.s, revision: next.revision + 1 };
          return true;
        },
        async () => {
          prepares++;
        },
      );
    }),
  );
  assert.equal(prepares, 40);
  assert.equal(saved.revision, 40);
  for (let i = 0; i < 40; i++)
    assert.equal(progress(saved.s, "stack", "p" + i)?.at, 1);
});

test("Conflicting attendance edits never overwrite another officer's change during retry", async () => {
  const initial = { s: seed(), revision: 0 },
    other = structuredClone(initial);
  const identify = (s: typeof initial.s) => person(s, "o0");
  const action = { type: "attendance", w: "stack", uid: "p2", mark: "Absent" };
  apply(other.s, "o1", { ...action, mark: "Present" });
  let commits = 0;
  await assert.rejects(
    saveChange(
      initial,
      identify(initial.s),
      action,
      async () => other,
      identify,
      async () => {
        commits++;
        return false;
      },
    ),
    /record changed/,
  );
  assert.equal(commits, 1);
});

import { parseProject, type LibraryItem } from "./projects.ts";
export type Role = "Participant" | "Officer" | "Director" | "Alumni";
export type Person = {
  id: string;
  name: string;
  email: string;
  role: Role;
  group: string;
  status: "Invited" | "Pending" | "Active" | "Declined";
  reminders?: boolean;
};
export type Step = {
  title: string;
  type: "Read" | "Quiz" | "Python";
  body: string;
  options?: string[];
  correct?: number;
  code?: string;
  tests?: string[];
  hint?: string;
};
export type Problem = { title: string; url: string; level: string };
export type Week = {
  id: string;
  version: number;
  num: number;
  title: string;
  summary: string;
  room: string;
  workshop: number;
  release: number;
  practice: number;
  homework: number;
  due: number;
  steps: Step[];
  problems: Problem[];
  slides: string;
  solutions: string;
  solutionAt: number;
  term: string;
};
export type Entry = {
  uid: string;
  w: string;
  p: number;
  shot: string;
  why: string;
  time: string;
  space: string;
  at: number;
  state: "Submitted" | "Approved" | "Needs revision";
  note: string;
  by?: string;
  id: string;
  late: boolean;
};
export type Progress = {
  uid: string;
  id: string;
  at: number;
  code: Record<number, string>;
  week: Week;
  answers: Record<number, string>;
};
export type Mark = "Present" | "Absent" | "Excused" | "Unmarked";
export type State = {
  projects?: LibraryItem[];
  people: Person[];
  weeks: Week[];
  drafts: Week[];
  progress: Progress[];
  entries: Entry[];
  attendance: Record<string, Mark>;
  term: string;
  limits: [number, number];
};
export type Action = { type: string; [key: string]: any };
export const uid = () => crypto.randomUUID();
export function empty(term = "Spring 2027"): State {
  return {
    term,
    people: [],
    weeks: [],
    drafts: [],
    progress: [],
    entries: [],
    attendance: {},
    limits: [80, 60],
  };
}
export const key = (w: string, u: string) => w + "|" + u;
export const progress = (s: State, id: string, u: string) =>
  s.progress.find((p) => p.uid === u && p.id === id);
export const latest = (s: State, w: string, u: string, p: number) =>
  s.entries.find((e) => e.w === w && e.uid === u && e.p === p);
export const live = (s: State, now = Date.now()) =>
  s.weeks
    .filter(
      (w) =>
        w.release <= now &&
        !s.weeks.some(
          (v) => v.id === w.id && v.version > w.version && v.release <= now,
        ),
    )
    .sort((a, b) => b.num - a.num);
export function weekFor(s: State, w: Week, u: string) {
  return progress(s, w.id, u)?.week || w;
}
export const done = (s: State, w: Week, u: string) =>
  (progress(s, w.id, u)?.at ?? 0) >= weekFor(s, w, u).steps.length;
export function stats(s: State, u: string, weeks = live(s)) {
  let pres = 0,
    marked = 0,
    n = 0,
    total = 0,
    hw = 0,
    passed = 0;
  for (const v of weeks) {
    const w = weekFor(s, v, u),
      m = s.attendance[key(w.id, u)];
    if (m === "Present") pres++;
    if (m === "Present" || m === "Absent") marked++;
    n += progress(s, w.id, u)?.at || 0;
    total += w.steps.length;
    if (w.homework <= Date.now()) {
      hw += w.problems.length;
      passed += w.problems.filter(
        (_, i) => latest(s, w.id, u, i)?.state === "Approved",
      ).length;
    }
  }
  const frac = (a: number, b: number) => (b ? Math.round((a * 100) / b) : null);
  const values = [frac(pres, marked), frac(n, total), frac(passed, hw)];
  const score = Math.round(
    values.reduce<number>((a, b) => a + (b ?? 0), 0) /
      Math.max(1, values.filter((a) => a !== null).length),
  );
  return {
    pres,
    marked,
    n,
    total,
    hw,
    passed,
    values,
    score,
    standing:
      !marked && !total && !hw
        ? "No data"
        : score >= s.limits[0]
          ? "On track"
          : score >= s.limits[1]
            ? "At risk"
            : "Critical",
  };
}
function check(
  ok: unknown,
  msg = "This action is not available for your account.",
): asserts ok {
  if (!ok) throw Error(msg);
}
export function person(s: State, id: string) {
  const p = s.people.find((u) => u.id === id);
  check(p, "Sign in again.");
  return p;
}
export function sign(s: State, email: string, name: string, first = false) {
  email = email.trim().toLowerCase();
  check(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    "Enter a valid email address.",
  );
  let p = s.people.find((u) => u.email === email);
  if (!p) {
    p = {
      id: uid(),
      email,
      name: name.trim() || email.split("@")[0],
      group: "",
      role: first ? "Director" : "Participant",
      status: first ? "Active" : "Pending",
    };
    s.people.push(p);
  }
  if (p.status === "Invited") {
    p.status = "Active";
    if (name) p.name = name;
  }
  return p;
}
export function valid(w: Week) {
  check(
    w.title.trim() && w.num > 0 && w.term.trim(),
    "Enter a week number, term and title.",
  );
  check(
    [w.release, w.practice, w.workshop, w.homework, w.due, w.solutionAt].every(
      (x) => Number.isFinite(x) && x > 0,
    ) &&
      w.due > w.homework &&
      w.release <= w.homework &&
      w.release <= w.practice &&
      w.practice <= w.homework &&
      w.solutionAt >= w.due,
    "Check your dates. Release pre-work, then practice, then homework. Solutions must follow the deadline.",
  );
  check(
    w.steps.length &&
      w.steps.every(
        (a) =>
          a.title.trim() &&
          a.body.trim() &&
          ["Quiz", "Python", "Read"].includes(a.type) &&
          (a.type !== "Python" ||
            (a.code?.trim() &&
              a.tests?.length &&
              a.tests.every((x) => x.trim()))) &&
          (a.type !== "Quiz" ||
            (a.options &&
              a.options.length > 1 &&
              a.options.every((o) => o.trim()) &&
              a.options[a.correct ?? -1])),
      ),
    "Complete the activity titles, instructions, choices and Python checks.",
  );
  check(
    w.problems.length &&
      w.problems.every(
        (a) =>
          a.title.trim() &&
          /^https:\/\/(www\.)?leetcode\.com\/problems\/[\w-]+/.test(a.url),
      ),
    "Add at least one titled LeetCode problem with an https://leetcode.com/problems/ link.",
  );
  check(
    [w.slides, w.solutions].every((u) => !u || /^https:\/\//.test(u)),
    "Use HTTPS resource links.",
  );
}
export function canSee(me: Person, p: Person) {
  return (
    me.id === p.id ||
    me.role === "Director" ||
    (me.role === "Officer" &&
      me.status === "Active" &&
      p.status === "Active" &&
      (p.role === "Participant" || p.role === "Officer"))
  );
}
export function apply(s: State, id: string, a: Action, now = Date.now()) {
  const me = person(s, id);
  check(me.status === "Active");
  const dir = me.role === "Director",
    staff = dir || me.role === "Officer";
  const wk = live(s, now).find((w) => w.id === a.w),
    w = wk && weekFor(s, wk, id);
  const member = () => {
    const p = person(s, a.uid);
    check(canSee(me, p));
    return p;
  };
  if (a.type === "projectDraft" || a.type === "projectVisibility") {
    check(staff && a.term === s.term);
    const projects = (s.projects ??= []);
    const item = projects.find((p) => p.id === a.id);
    if (a.type === "projectVisibility") {
      check(dir && item && typeof a.published === "boolean");
      check(
        JSON.stringify(parseProject(item.project)) ===
          JSON.stringify(parseProject(a.project)),
        "The project changed. Refresh and review it again.",
      );
      item.published = a.published;
    } else {
      const project = parseProject(a.project);
      if (a.id !== undefined) {
        check(item && !item.published, "Only drafts can be edited.");
        check(
          JSON.stringify(parseProject(item.project)) ===
            JSON.stringify(parseProject(a.previous)),
          "Another editor changed this draft. Refresh before editing.",
        );
        if (
          JSON.stringify(parseProject(item.project)) !== JSON.stringify(project)
        )
          item.revision = uid();
        item.project = project;
      } else {
        projects.unshift({ id: uid(), published: false, project });
      }
    }
    return;
  }
  if (a.type === "reminders") {
    check(me.role === "Participant");
    me.reminders = !!a.value;
    return;
  }
  if (["invite", "role", "decision"].includes(a.type) && a.group)
    check(
      s.people.some(
        (p) =>
          p.role === "Officer" && p.id === a.group && p.status === "Active",
      ),
      "Choose an active officer.",
    );
  if (a.type === "invite") {
    check(staff);
    for (const email of a.emails) {
      const previous = s.people.find(
        (q) => q.email === String(email).trim().toLowerCase(),
      );
      check(dir || !previous, "Only directors can approve existing requests.");
      const p = sign(s, email, "");
      check(
        p.status === "Pending" || p.status === "Declined",
        "Already enrolled or invited: " + email,
      );
      p.status = "Invited";
      p.group = dir ? a.group || "" : me.id;
    }
    return;
  }
  if (a.type === "decision") {
    check(dir);
    const p = member();
    check(
      ["Pending", "Invited", "Declined"].includes(p.status),
      "This request has already been resolved.",
    );
    p.status = a.allow ? "Active" : "Declined";
    p.group = a.group || "";
    return;
  }
  if (a.type === "role") {
    check(
      dir &&
        a.uid !== id &&
        ["Officer", "Participant", "Director", "Alumni"].includes(a.role),
    );
    const p = member();
    check(
      p.status === "Active",
      "Approve the account before assigning a role.",
    );
    if (p.role === "Officer" && a.role !== "Officer")
      for (const q of s.people) if (q.group === p.id) q.group = "";
    p.role = a.role;
    p.group =
      a.role === "Participant"
        ? a.group || ""
        : p.role === "Alumni"
          ? p.group
          : "";
    return;
  }
  if (a.type === "limits") {
    check(dir);
    check(
      [a.good, a.risk].every((n) => Number.isInteger(n) && n >= 0 && n <= 100),
      "Enter whole percentages from 0 to 100.",
    );
    check(
      a.good > a.risk,
      "The at-risk threshold must be below the on-track threshold.",
    );
    s.limits = [a.good, a.risk];
    return;
  }
  if (a.type === "attendance") {
    check(staff);
    check(wk, "This workshop is no longer available.");
    const target = member();
    check(
      target.role === "Participant" && target.status === "Active",
      "Select an active participant.",
    );
    check(
      ["Present", "Absent", "Excused", "Unmarked"].includes(a.mark),
      "Choose an attendance status.",
    );
    s.attendance[key(wk.id, a.uid)] = a.mark;
    return;
  }
  if (a.type === "draft" || a.type === "publish") {
    check(staff);
    check(
      a.week.term === s.term,
      "The semester has changed. Reopen the coursework editor.",
    );
    check(
      typeof a.week.id === "string" && /^[a-zA-Z0-9-]+$/.test(a.week.id),
      "Invalid week identifier.",
    );
    const v: Week = structuredClone(a.week);
    check(
      v.id !== "__proto__" &&
        Array.isArray(v.steps) &&
        Array.isArray(v.problems) &&
        typeof v.title === "string",
      "Invalid draft.",
    );
    if (a.type === "publish") {
      check(dir);
      if (a.publishNow) {
        // A revision can go live today without moving an earlier workshop's dates.
        const existing = live(s, now).find((q) => q.id === v.id);
        v.release = existing && v.practice < now ? existing.release : now;
      }
      valid(v);
      v.version =
        Math.max(
          0,
          ...s.weeks.filter((q) => q.id === v.id).map((q) => q.version),
        ) + 1;
      s.weeks = s.weeks.filter((q) => q.id !== v.id || q.release <= now);
      s.weeks.push(v);
    }
    s.drafts = s.drafts.filter((q) => q.id !== v.id);
    if (a.type === "draft") s.drafts.unshift(v);
    return;
  }
  if (a.type === "unpublish") {
    check(dir);
    const old = s.weeks.filter((q) => q.id === a.w).at(-1);
    check(old);
    s.weeks = s.weeks.filter((q) => q.id !== a.w);
    s.drafts = [old, ...s.drafts.filter((q) => q.id !== a.w)];
    return;
  }
  if (a.type === "term") {
    check(dir);
    check(
      typeof a.term === "string" && a.term.trim() && a.term.trim() !== s.term,
      "Enter a new semester name different from the current one.",
    );
    const prev = live(s, now);
    s.term = a.term.trim();
    s.projects = s.projects?.map(({ project }) => ({
      id: uid(),
      published: false,
      project,
    }));
    s.drafts = prev.map((v) => ({
      ...v,
      id: uid(),
      term: s.term,
      version: 0,
      workshop: 0,
      practice: 0,
      release: 0,
      due: 0,
      homework: 0,
      solutionAt: 0,
    }));
    s.weeks = [];
    s.people.forEach((p) => {
      if (p.role === "Participant" && p.status === "Active") p.role = "Alumni";
    });
    return;
  }
  if (a.type === "review") {
    const e = s.entries.find((q) => q.id === a.entry);
    check(staff);
    check(
      e && live(s, now).some((w) => w.id === e.w),
      "This submission is no longer available.",
    );
    const owner = person(s, e.uid);
    check(
      owner.role === "Participant" &&
        owner.status === "Active" &&
        canSee(me, owner),
    );
    check(
      latest(s, e.w, e.uid, e.p) === e,
      "A newer submission is available. Review the latest version.",
    );
    check(
      ["Approved", "Needs revision"].includes(a.state),
      "Choose a review decision.",
    );
    check(
      a.state === "Approved" || a.note.trim(),
      "Add feedback for the revision.",
    );
    e.state = a.state;
    e.note = a.note;
    e.by = me.name;
    return;
  }
  check(me.role === "Participant" && w, "This week is unavailable.");
  if (a.type === "start" || a.type === "save" || a.type === "pass") {
    let p = progress(s, w.id, id);
    if (!p) {
      p = {
        uid: id,
        id: w.id,
        at: 0,
        code: {},
        answers: {},
        week: structuredClone(w),
      };
      s.progress.push(p);
    }
    if (a.type === "start") return;
    const step = w.steps[p.at];
    check(step && a.i === p.at, "Finish the current step first.");
    if (step.type === "Python") p.code[p.at] = String(a.code ?? "");
    if (a.type === "save") return;
    if (step.type === "Quiz")
      check(
        a.answer === step.correct,
        "Try again. " + (step.hint || "Read the question one more time."),
      );
    if (step.type === "Python")
      check(a.passed === true, "Pass every Python check before continuing.");
    p.answers[p.at] =
      step.type === "Quiz" ? step.options![a.answer] : a.code || "";
    p.at++;
    return;
  }
  if (a.type === "submit") {
    check(
      done(s, w, id) && w.homework <= now && w.problems[a.p],
      "Complete pre-work and wait for homework to open.",
    );
    check(
      a.shot && a.why.trim() && a.time.trim() && a.space.trim(),
      "Attach a screenshot or PDF and complete all fields.",
    );
    check(latest(s, w.id, id, a.p)?.state !== "Approved", "Already approved.");
    s.entries.unshift({
      id: uid(),
      w: w.id,
      uid: id,
      p: a.p,
      shot: a.shot,
      why: a.why,
      time: a.time,
      space: a.space,
      at: now,
      late: now > w.due,
      note: "",
      state: "Submitted",
    });
    return;
  }
  throw Error("Unknown action");
}

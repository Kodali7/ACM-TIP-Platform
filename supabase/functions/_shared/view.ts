import {
  empty,
  canSee,
  live,
  weekFor,
  type State,
  type Person,
  type Week,
} from "./model.ts";
// Server projection. Keep authorization independent of route names or UI controls.
export function view(s: State, me: Person, now = Date.now()): State {
  const copy = empty(s.term);
  if (me.status !== "Active") return { ...copy, people: [me] };
  if (me.role === "Director") return structuredClone(s);
  const staff = me.role === "Officer",
    alum = me.role === "Alumni";
  const visible = new Set(
    s.people.filter((p) => canSee(me, p)).map((p) => p.id),
  );
  copy.limits = s.limits;
  copy.projects = (s.projects ?? []).filter(
    (p) => staff || (!alum && p.published),
  );
  copy.people = s.people.filter(
    (p) =>
      visible.has(p.id) ||
      (staff && p.status === "Invited" && p.group === me.id),
  );
  if (!staff && !alum) {
    const owner = s.people.find(
      (o) => o.id === me.group && o.role === "Officer",
    );
    if (owner) copy.people.push({ ...owner, email: "" });
  }
  const weeks = live(s, now);
  function prune(v: Week) {
    const w = structuredClone(v);
    if (staff) return w;
    if (alum || w.practice > now) {
      w.problems = [];
      w.slides = "";
    }
    if (alum || w.solutionAt > now) w.solutions = "";
    w.steps = w.steps.map((step, i) => {
      const { correct, ...item } = step;
      if (item.tests) item.tests = item.tests.slice(0, 1);
      if (
        !alum &&
        i > (s.progress.find((p) => p.id === w.id && p.uid === me.id)?.at || 0)
      )
        return { title: item.title, type: item.type, body: "" };
      return item;
    });
    return w;
  }
  copy.drafts = staff ? s.drafts : [];
  copy.weeks = staff
    ? s.weeks
    : alum
      ? []
      : weeks.map((v) => prune(weekFor(s, v, me.id)));
  copy.progress = s.progress
    .filter(
      (p) =>
        visible.has(p.uid) &&
        (alum
          ? p.at === p.week.steps.length
          : weeks.some((v) => v.id === p.id)),
    )
    .map((p) => ({ ...p, week: prune(p.week) }));
  copy.attendance = alum
    ? {}
    : Object.fromEntries(
        Object.entries(s.attendance).filter(([k]) =>
          visible.has(k.split("|")[1]),
        ),
      );
  copy.entries = alum
    ? []
    : s.entries.filter(
        (e) => visible.has(e.uid) && weeks.some((v) => v.id === e.w),
      );
  return structuredClone(copy);
}

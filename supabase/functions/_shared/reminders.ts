import { latest, live, weekFor, type State } from "./model.ts";

// Release controls and the scheduler both use minute precision.
export function dueReminders(s: State, now = Date.now()) {
  const reminders = [];
  const weeks = live(s, now);
  for (const p of s.people) {
    if (p.status !== "Active" || p.role !== "Participant" || !p.reminders)
      continue;
    for (const v of weeks) {
      const w = weekFor(s, v, p.id);
      if (
        w.homework > now ||
        Math.floor((w.due - 86400000) / 60000) !== Math.floor(now / 60000) ||
        !w.problems.some((_, i) => !latest(s, w.id, p.id, i))
      )
        continue;
      reminders.push({
        key: "due-" + p.id + "-" + w.id + "-" + w.due,
        email: p.email,
        title: w.title,
      });
    }
  }
  return reminders;
}

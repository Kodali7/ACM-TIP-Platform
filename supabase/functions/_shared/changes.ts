import {
  apply,
  key,
  latest,
  live,
  progress,
  weekFor,
  type Action,
  type Person,
  type State,
} from "./model.ts";
type Snapshot = { s: State; revision: number };

// Compare only the records this request depends on. Never silently overwrite
// another review, autosave or schedule edit when rebasing a stale snapshot.
function target(s: State, id: string, a: Action) {
  const w = live(s).find((v) => v.id === a.w);
  switch (a.type) {
    case "load":
    case "invite":
      return null;
    case "projectDraft":
    case "projectVisibility":
      return [s.term, s.projects?.find((p) => p.id === a.id)];
    case "reminders":
      return s.people.find((p) => p.id === id)?.reminders;
    case "attendance":
      return [w?.version, s.attendance[key(a.w, a.uid)]];
    case "review":
      return s.entries.find((e) => e.id === a.entry);
    case "start":
    case "pass":
    case "save":
    case "submit":
      return [
        w && weekFor(s, w, id).version,
        progress(s, a.w, id),
        a.type === "submit" && latest(s, a.w, id, a.p),
      ];
    case "limits":
      return s.limits;
    case "decision":
    case "role":
      return s.people.find((p) => p.id === a.uid);
    case "draft":
    case "publish":
    case "unpublish": {
      const wid = a.week?.id ?? a.w;
      return [
        s.drafts.find((v) => v.id === wid),
        s.weeks.filter((v) => v.id === wid),
      ];
    }
    default:
      return s; // Require a fresh snapshot for semester rollover.
  }
}
export async function saveChange(
  initial: Snapshot,
  me: Person,
  action: Action,
  read: () => Promise<Snapshot>,
  identify: (s: State) => Person,
  commit: (next: Snapshot) => Promise<boolean>,
  prepare?: () => Promise<void>,
) {
  let next = initial,
    actor = me;
  const original = JSON.stringify(target(next.s, actor.id, action));
  const now = Date.now();
  for (let attempt = 0; attempt < 48; attempt++) {
    if (attempt) {
      await new Promise((resolve) =>
        setTimeout(resolve, Math.random() * Math.min(500, 10 * 2 ** attempt)),
      );
      next = await read();
      actor = identify(next.s);
      if (
        action.type !== "load" &&
        (actor.id !== me.id ||
          JSON.stringify(target(next.s, actor.id, action)) !== original)
      )
        break;
    }
    if (action.type !== "load") apply(next.s, actor.id, action, now);
    // Python checks and storage uploads must never be replayed on conflict.
    if (!attempt && prepare) await prepare();
    if (await commit(next)) return { s: next.s, me: actor };
  }
  throw Error(
    "This record changed while you were saving. Refresh and try again.",
  );
}

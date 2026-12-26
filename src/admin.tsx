import React, { useState } from "react";
import { CalendarCheck, Download, UserPlus } from "lucide-react";
import {
  canSee,
  stats,
  key,
  progress,
  latest,
  weekFor,
  done,
  demo,
  type Person,
} from "./data";
import {
  useTip,
  Pill,
  fmt,
  wk,
  WeekSelect,
  Shots,
  Empty,
  Modal,
  initials,
} from "./shared";
import { Builder } from "./builder";
export function Admin() {
  const {
      s,
      w,
      active,
      dir,
      people: participants,
      page,
      me,
      go,
      send,
      grp,
      group,
    } = useTip(),
    [query, search] = useState(""),
    [member, edit] = useState<Person>(),
    [invite, show] = useState(false),
    [item, review] = useState(""),
    [filter, setFilter] = useState("");
  const officers = s.people.filter(
    (p) => p.role === "Officer" && p.status === "Active",
  );
  const inGroup = (p: Person) => !grp || grp === p.group;
  const people = participants.filter(inGroup);
  const match = (p: Person) =>
    inGroup(p) &&
    (p.name + " " + p.email).toLowerCase().includes(query.toLowerCase());
  const rows = people.filter(match),
    requests = s.people.filter((p) => p.status === "Pending");
  const head = (x: string, control?: React.ReactNode) => (
    <div className="row spread wrap">
      <h1>{x}</h1>
      {control}
    </div>
  );
  const groupOptions = (
    <>
      <option value="">Unassigned</option>
      {officers.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </>
  );
  const selector = (
    <select
      aria-label="Group"
      value={grp}
      onChange={(e) => group(e.target.value)}
    >
      <option value="">All groups</option>
      {officers.map((o) => (
        <option key={o.id} value={o.id}>
          {o.id === me.id ? "My group · " : ""}
          {o.name}
        </option>
      ))}
    </select>
  );
  const tools = (
    <div className="filters">
      <input
        type="search"
        placeholder="Search participants"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {selector}
    </div>
  );
  if (page === "Coursework") return <Builder />;
  if (page === "Settings" && dir)
    return (
      <>
        {head("Program settings")}
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            send(
              {
                type: "limits",
                good: +String(f.get("good")),
                risk: +String(f.get("risk")),
              },
              "Thresholds saved",
            );
          }}
        >
          <h2>Tracker thresholds</h2>
          <p>
            Standing averages the three available percentages. Below the at-risk
            threshold is critical.
          </p>
          <div className="row wrap">
            <label>
              On track from (%)
              <input
                type="number"
                min="1"
                max="100"
                required
                name="good"
                defaultValue={s.limits[0]}
              />
            </label>
            <label>
              At risk from (%)
              <input
                type="number"
                min="0"
                max="99"
                required
                name="risk"
                defaultValue={s.limits[1]}
              />
            </label>
          </div>
          <button className="primary fit">Save thresholds</button>
        </form>
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              confirm(
                "Archive current participants and replace the current drafts? Published weeks copy as unscheduled drafts.",
              )
            )
              send(
                { type: "term", term: f.get("term") },
                "New semester created",
              );
          }}
        >
          <h2>Start a new semester</h2>
          <p>
            Current participants become alumni with their completed lessons
            frozen. Keep staff, copy live content as drafts and replace unsaved
            schedules.
          </p>
          <label>
            New semester
            <input required name="term" placeholder="Fall 2027" />
          </label>
          <button className="secondary fit">Copy curriculum</button>
        </form>
      </>
    );
  if (page === "Members") {
    const list = s.people
      .filter(
        (p) =>
          dir || canSee(me, p) || (p.status === "Invited" && p.group === me.id),
      )
      .filter(match);
    return (
      <>
        {head(
          "Members",
          <button className="primary" onClick={() => show(true)}>
            <UserPlus size={17} />
            Invite
          </button>,
        )}
        {dir && requests.length > 0 && (
          <div className="card">
            <h2>Access requests · {requests.length}</h2>
            {requests.map((p) => (
              <div className="row line wrap" key={p.id}>
                <span className="grow">
                  <b>{p.name}</b>
                  <small>{p.email}</small>
                </span>
                <button
                  className="secondary"
                  onClick={() =>
                    send(
                      { type: "decision", uid: p.id, allow: false },
                      "Request declined",
                    )
                  }
                >
                  Decline
                </button>
                <button className="primary" onClick={() => edit(p)}>
                  Review request
                </button>
              </div>
            ))}
          </div>
        )}
        {tools}
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Officer</th>
                <th>Access</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.name}</b>
                    <small>{p.email}</small>
                  </td>
                  <td>{p.role}</td>
                  <td>{officers.find((o) => o.id === p.group)?.name || "—"}</td>
                  <td>
                    <Pill label={p.status} />
                  </td>
                  <td>
                    {dir && me.id !== p.id && (
                      <button className="link" onClick={() => edit(p)}>
                        Manage
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {invite && (
          <Modal title="Invite participants" close={() => show(false)}>
            <p>
              Enter Google addresses separated by commas or new lines.{" "}
              {demo
                ? "Demo mode adds them to the roster without sending email. Use Switch demo role to try a sign-in."
                : "Matching Google accounts get access when they sign in."}
            </p>
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  await send(
                    {
                      type: "invite",
                      emails: [
                        ...new Set(
                          String(f.get("emails"))
                            .trim()
                            .toLowerCase()
                            .split(/[,;\s]+/),
                        ),
                      ],
                      group: f.get("group"),
                    },
                    "Roster updated",
                  )
                )
                  show(false);
              }}
            >
              <label>
                Google emails
                <textarea
                  rows={5}
                  required
                  name="emails"
                  placeholder="student@example.com"
                />
              </label>
              {dir && (
                <label>
                  Assigned officer<select name="group">{groupOptions}</select>
                </label>
              )}
              <button className="primary">Add invitations</button>
            </form>
          </Modal>
        )}
        {member && (
          <Modal title={member.name} close={() => edit(undefined)}>
            <p>{member.email}</p>
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  await send(
                    {
                      type: member.status === "Active" ? "role" : "decision",
                      uid: member.id,
                      group: f.get("group"),
                      role: f.get("role"),
                      allow: true,
                    },
                    "Member updated",
                  )
                )
                  edit(undefined);
              }}
            >
              {member.status === "Active" && (
                <label>
                  Program role
                  <select name="role" defaultValue={member.role}>
                    {["Participant", "Officer", "Director", "Alumni"].map(
                      (r) => (
                        <option key={r}>{r}</option>
                      ),
                    )}
                  </select>
                </label>
              )}
              <label>
                Participant’s officer
                <select name="group" defaultValue={member.group}>
                  {groupOptions}
                </select>
              </label>
              <button className="primary">
                {member.status === "Active"
                  ? "Save role & group"
                  : "Approve access"}
              </button>
              {member.status === "Invited" && (
                <button
                  type="button"
                  className="link danger"
                  onClick={async () => {
                    if (
                      await send({
                        type: "decision",
                        uid: member.id,
                        allow: false,
                      })
                    )
                      edit(undefined);
                  }}
                >
                  Revoke invitation
                </button>
              )}
            </form>
          </Modal>
        )}
      </>
    );
  }
  if (!w)
    return (
      <>
        <Empty>
          No live workshops. Create a week or check the release schedule.
        </Empty>
        <button className="primary" onClick={() => go("Coursework")}>
          Open coursework
        </button>
      </>
    );
  const entries = people.flatMap((p) =>
    weekFor(s, w, p.id).problems.map((pr, n) => ({
      p,
      pr,
      n,
      e: latest(s, w.id, p.id, n),
      v: weekFor(s, w, p.id),
    })),
  );
  const queue = entries.filter((x) => x.e?.state === "Submitted"),
    finished = people.filter((p) => done(s, w, p.id)).length,
    marked = people.filter(
      (p) => s.attendance[key(w.id, p.id)] === "Present",
    ).length;
  if (page === "Attendance")
    return (
      <>
        {head("Take attendance", <WeekSelect />)}
        <p>
          {fmt(w.workshop)} CT · {w.room} · {marked} of {people.length} present.
          Changes save immediately.
        </p>
        {tools}
        <div className="card">
          {rows.map((p) => (
            <div key={p.id} className="row wrap line">
              <b className="grow">{p.name}</b>
              <div className="segments">
                {["Present", "Absent", "Excused", "Unmarked"].map((m) => (
                  <button
                    key={m}
                    className={
                      (s.attendance[key(w.id, p.id)] || "Unmarked") === m
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      send(
                        { type: "attendance", mark: m, uid: p.id, w: w.id },
                        p.name + " · " + m,
                      )
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {!rows.length && <Empty>No matching participants.</Empty>}
        </div>
      </>
    );
  if (page === "Tracker") {
    const grid = rows.map((p) => {
      const t = stats(s, p.id, active);
      return [
        p.name,
        officers.find((o) => o.id === p.group)?.name || "Unassigned",
        ...t.values.map((v) => (v === null ? "—" : v + "%")),
        t.standing,
      ];
    });
    const data = grid.filter((r) => !filter || r[5] === filter),
      columns = [
        "Participant",
        "Officer",
        "Attendance",
        "Pre-work",
        "Approved HW",
        "Standing",
      ];
    function csv() {
      const out = [columns, ...data]
        .map((r) =>
          r
            .map(
              (v) =>
                '"' +
                (/^[\s=+@-]/.test(v) ? "'" : "") +
                v.replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([out], { type: "text/csv" }));
      a.download = "TIP-tracker.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    return (
      <>
        {head(
          "Participant tracker",
          <button className="secondary" onClick={csv}>
            <Download size={17} />
            Export CSV
          </button>,
        )}
        <p>
          {data.length} participants · {s.term} · Standing averages attendance,
          completed steps and approved problems across released weeks.
        </p>
        <div className="row wrap">
          {tools}
          <select
            value={filter}
            aria-label="Standing"
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All standings</option>
            <option>On track</option>
            <option>At risk</option>
            <option>Critical</option>
          </select>
        </div>
        <div className="table">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((r, j) => (
                <tr key={j}>
                  {r.map((v, i) => (
                    <td key={i}>
                      {i === 5 ? <Pill label={v} /> : i === 0 ? <b>{v}</b> : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  if (page === "Submissions") {
    const matchRows = entries.filter(
      ({ p, e, v }) =>
        match(p) &&
        (!filter ||
          (filter === "Late"
            ? e?.late
            : filter ===
              (e?.state ||
                (v.due < Date.now() ? "Missing" : "Not submitted")))),
    );
    const target = entries.find((x) => x.e?.id === item),
      entry = target?.e;
    return (
      <>
        {head("Homework review", <WeekSelect />)}
        <p>
          {queue.length} awaiting review · {people.length} participants
        </p>
        <div className="row wrap">
          {tools}
          <select
            aria-label="Review status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {[
              "Submitted",
              "Approved",
              "Needs revision",
              "Missing",
              "Not submitted",
              "Late",
            ].map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
        </div>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Participant</th>
                <th>Problem</th>
                <th>Submitted (CT)</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {matchRows.map(({ p, pr, e, n, v }) => (
                <tr key={p.id + n}>
                  <td>
                    <b>{p.name}</b>
                  </td>
                  <td>{pr.title}</td>
                  <td>
                    {e ? fmt(e.at) : "—"} {e?.late && <Pill label="Late" />}
                  </td>
                  <td>
                    <Pill
                      label={
                        e?.state ||
                        (v.due < Date.now() ? "Missing" : "Not submitted")
                      }
                    />
                  </td>
                  <td>
                    {e && (
                      <button className="link" onClick={() => review(e.id)}>
                        Review
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {entry && target && (
          <Modal
            title={target.p.name + " · " + target.pr.title}
            close={() => review("")}
          >
            <Shots src={entry.shot} />
            <p>{entry.why}</p>
            <b>
              Time {entry.time} · Space {entry.space}
            </b>
            {s.entries
              .filter(
                (x) =>
                  x.w === entry.w &&
                  x.uid === entry.uid &&
                  x.p === entry.p &&
                  x !== entry,
              )
              .map((x) => (
                <details key={x.id}>
                  <summary>Earlier submission · {fmt(x.at)}</summary>
                  <Shots src={x.shot} />
                  <p>{x.why}</p>
                  <p>{x.note}</p>
                </details>
              ))}
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const state = (
                  e.nativeEvent as SubmitEvent
                ).submitter?.getAttribute("value");
                if (
                  await send(
                    { type: "review", entry: item, state, note: f.get("note") },
                    "Feedback saved",
                  )
                )
                  review("");
              }}
            >
              <label>
                Officer feedback
                <textarea name="note" rows={4} defaultValue={entry.note} />
              </label>
              <div className="row wrap">
                <button className="secondary" value="Needs revision">
                  Request revision
                </button>
                <button className="primary" value="Approved">
                  Approve
                </button>
              </div>
            </form>
          </Modal>
        )}
      </>
    );
  }
  return (
    <>
      {head(
        "Workshop overview",
        <div className="row wrap">
          {selector}
          <WeekSelect />
        </div>,
      )}
      <div className="hero compact">
        <div>
          <span className="eyebrow">
            {wk(w.num)} · {s.term}
          </span>
          <h1>{w.title}</h1>
          <p>
            {fmt(w.workshop)} CT · {w.room}
          </p>
        </div>
        <button className="primary" onClick={() => go("Attendance", w.id)}>
          <CalendarCheck size={18} />
          Take attendance
        </button>
      </div>
      <div className="metrics">
        {[
          ["Pre-work complete", finished + " / " + people.length, "Tracker"],
          ["Present in person", marked + " / " + people.length, "Attendance"],
          ["Awaiting review", queue.length, "Submissions"],
        ].map(([a, b, c]) => (
          <button key={a} className="card" onClick={() => go(String(c), w.id)}>
            {a}
            <strong>{b}</strong>
          </button>
        ))}
      </div>
      <div className="split">
        <div className="card">
          <div className="row spread">
            <h2>Group progress</h2>
            <button className="link" onClick={() => go("Tracker")}>
              Full tracker
            </button>
          </div>
          {people.slice(0, 6).map((p) => (
            <div key={p.id} className="row line">
              <span className="avatar">{initials(p.name)}</span>
              <b className="grow">{p.name}</b>
              <Pill
                label={
                  done(s, w, p.id)
                    ? "Complete"
                    : (progress(s, w.id, p.id)?.at || 0) +
                      " of " +
                      weekFor(s, w, p.id).steps.length
                }
              />
            </div>
          ))}
        </div>
        <div className="stack">
          <div className="card stack">
            <h2>Release schedule</h2>
            {[
              ["Pre-work", w.release],
              ["Practice", w.practice],
              ["Homework", w.homework],
              ["Due", w.due],
            ].map(([a, b]) => (
              <div key={a} className="row spread small">
                <b>{a}</b>
                {fmt(+b)}
              </div>
            ))}
            <button className="secondary" onClick={() => go("Coursework")}>
              Manage coursework
            </button>
          </div>
          {dir && (
            <button className="card" onClick={() => go("Members")}>
              <b>{requests.length} access requests</b>
              <p>Manage members and officer groups</p>
            </button>
          )}
        </div>
      </div>
    </>
  );
}

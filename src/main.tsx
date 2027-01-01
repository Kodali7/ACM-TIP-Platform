import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarCheck,
  GraduationCap,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  Users,
  FileCheck2,
  ChartColumn,
  Settings,
  PanelLeft,
  ChevronsUpDown,
  Bell,
  LogOut,
  Check,
  FlaskConical,
  RotateCcw,
  CodeXml,
  Blocks,
} from "lucide-react";
import {
  apply,
  auth,
  db,
  demo,
  live,
  person,
  remote,
  repairDemo,
  seed,
  sign,
  weekFor,
  canSee,
  type Action,
  type State,
} from "./data";
import { Context, Modal, initials } from "./shared";
import { Student } from "./student";
import { Projects } from "./projects";
import { Admin } from "./admin";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const logo = (
  <div className="logo">
    <img src="/tip.svg" />
    ACM TIP
  </div>
);
function App() {
  const [s, setS] = useState<State>(),
    [id, setId] = useState(sessionStorage.tipPerson || "p0"),
    [ready, setReady] = useState(false),
    [error, err] = useState(""),
    [drawer, open] = useState(false),
    [modal, show] = useState(""),
    [msg, setMsg] = useState(""),
    [selection, selectGroup] = useState<{ user: string; value: string }>(),
    [page, setPage] = useState(""),
    [wid, setWid] = useState(""),
    [step, setStep] = useState(0),
    [, tick] = useState(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const timeout = useRef<any>(0),
    chain = useRef(Promise.resolve());
  function toast(a: string) {
    clearTimeout(timeout.current);
    setMsg(a);
    timeout.current = setTimeout(() => setMsg(""), 3600);
  }
  function go(p = "", w = "", i = 0) {
    setPage(p);
    setWid(w);
    setStep(i);
    open(false);
    show("");
    window.scrollTo(0, 0);
  }
  function login(u: string) {
    selectGroup(undefined);
    setId(u);
    sessionStorage.tipPerson = u;
    go();
  }
  async function load() {
    if (demo) {
      const v = await db("data", (state?: State) =>
        state ? repairDemo(state) : seed(),
      );
      if (!v.people.some((p: any) => p.id === sessionStorage.tipPerson))
        login("p0");
      setS(v);
      return;
    }
    const client = await auth;
    if (!(await client!.auth.getSession()).data.session) {
      setS(undefined);
      return;
    }
    const r = await remote({ type: "load" });
    setS(r.s);
    setId(r.id);
  }
  useEffect(() => {
    load()
      .catch((e) => err(e.message))
      .finally(() => setReady(true));
    // Queue refreshes behind this tab's writes so stale loads cannot replace them.
    const refresh = () => {
      chain.current = chain.current
        .then(async () => {
          if (!demo) return load();
          const v: State = await db("data");
          if (!v.people.some((p) => p.id === sessionStorage.tipPerson))
            login("p0");
          setS(v);
        })
        .catch(() => {});
    };
    if (demo && "BroadcastChannel" in window) {
      channel.current = new BroadcastChannel("tip-demo");
      channel.current.onmessage = refresh;
    }
    const timer = setInterval(() => {
      tick(Date.now());
      if (document.visibilityState === "visible" && !demo) refresh();
    }, 30000);
    return () => {
      clearInterval(timer);
      channel.current?.close();
    };
  }, []);
  async function send(a: Action, success?: string) {
    const job = chain.current.then(async () => {
      if (!demo) {
        const { onResult, onError, ...payload } = a;
        const r = await remote(payload);
        if (r.result) onResult?.(r.result);
        if (r.failed) throw Error("Try again. Your step is still open.");
        if (r.notice) success = r.notice;
        setS(r.s);
        setId(r.id);
      } else {
        let nextId = "";
        const state = await db("data", (v: State) => {
          if (a.type === "reset") {
            nextId = "p0";
            return seed();
          }
          if (a.type === "sign") nextId = sign(v, a.email, a.name).id;
          else apply(v, id, a);
          return v;
        });
        setS(state);
        if (nextId) login(nextId);
        channel.current?.postMessage("updated");
      }
    });
    chain.current = job.catch(() => {});
    try {
      await job;
      if (success) toast(success);
      return true;
    } catch (e: any) {
      (a.onError ?? toast)(e.message);
      return false;
    }
  }
  async function logout() {
    if (demo) show("demo");
    else {
      await (await auth)!.auth.signOut();
      setS(undefined);
      go();
    }
  }
  if (!ready)
    return (
      <main className="center">
        {logo}
        <p>Opening your workspace…</p>
      </main>
    );
  if (!s)
    return (
      <main className="center">
        {logo}
        <h1>Technical Interview Prep</h1>
        <p>Sign in with the Google account on your invitation.</p>
        <button
          className="primary"
          onClick={async () => {
            try {
              const r = await (await auth)!.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: location.origin },
              });
              if (r.error) err(r.error.message);
            } catch (e: any) {
              err(e.message);
            }
          }}
        >
          Continue with Google
        </button>
        {error && <p>{error}</p>}
      </main>
    );
  const me = s.people.find((p) => p.id === id) || s.people[0];
  const dir = me.role === "Director",
    staff = dir || me.role === "Officer",
    alum = me.role === "Alumni";
  const active = alum
      ? s.progress
          .filter((p) => p.uid === id && p.at === p.week.steps.length)
          .map((p) => p.week)
      : live(s)
          .filter((v) => v.term === s.term)
          .map((w) => (staff ? w : weekFor(s, w, id))),
    w = active.find((v) => v.id === wid) || active[0];
  const people = s.people.filter(
    (p) => p.status === "Active" && p.role === "Participant" && canSee(me, p),
  );
  const nav: [string, React.ElementType][] = alum
    ? [["Archive", GraduationCap]]
    : staff
      ? [
          ["Overview", LayoutDashboard],
          ["Coursework", BookOpen],
          ["Milestones", Blocks],
          ["Attendance", CalendarCheck],
          ["Submissions", FileCheck2],
          ["Tracker", ChartColumn],
          ["Members", Users],
          ...(dir
            ? [["Settings", Settings] as [string, React.ElementType]]
            : []),
        ]
      : [
          ["This week", LayoutDashboard],
          ["Coursework", BookOpen],
          ["Practice", CodeXml],
          ["Milestones", Blocks],
          ["Homework", ClipboardList],
          ["Attendance", CalendarCheck],
        ];
  const current =
    page === "Lesson" && !staff && w
      ? "Lesson"
      : nav.find((x) => x[0] === page)?.[0] || nav[0][0];
  const access = me.status === "Active";
  const account = (
    <button className="account" onClick={() => show(demo ? "demo" : "account")}>
      <span className="avatar">{initials(me.name)}</span>
      <span className="grow">
        <b>{me.name}</b>
        <small>{me.role}</small>
      </span>
      <ChevronsUpDown size={17} />
    </button>
  );
  return (
    <Context.Provider
      value={{
        s,
        me,
        active,
        w,
        dir,
        staff,
        people,
        grp:
          selection && selection.user === id ? selection.value : dir ? "" : id,
        group: (value) => selectGroup({ user: id, value }),
        msg,
        page: current,
        go,
        send,
        toast,
        step,
      }}
    >
      {access && current === "Lesson" ? (
        <Student key={id + w.id + step} />
      ) : !access ? (
        <main className="center">
          {logo}
          <h1>Access {me.status.toLowerCase()}</h1>
          <p>{me.email} · Only a director can approve your request.</p>
          <button className="primary" onClick={logout}>
            {demo ? "Switch demo account" : "Sign out"}
          </button>
          <button className="link" onClick={() => load()}>
            Refresh status
          </button>
        </main>
      ) : (
        <>
          {drawer && <div className="shade low" onClick={() => open(false)} />}
          <aside className={drawer ? "open" : ""}>
            {logo}
            <p className="sideLabel">
              {staff ? s.term : "Technical Interview Prep"}
            </p>
            <nav>
              {nav.map(([n, I]) => (
                <button
                  key={n}
                  className={current === n ? "selected" : ""}
                  onClick={() => go(n)}
                >
                  <I size={19} />
                  {n}
                  {dir &&
                    n === "Members" &&
                    s.people.some((p) => p.status === "Pending") && (
                      <span className="count">
                        {s.people.filter((p) => p.status === "Pending").length}
                      </span>
                    )}
                </button>
              ))}
            </nav>
            <div className="push" />
            {demo && (
              <button className="switch" onClick={() => show("demo")}>
                <FlaskConical size={16} />
                Switch demo role
              </button>
            )}
            {account}
          </aside>
          <main className="shell">
            <header className="top">
              <button
                className="icon mobile"
                aria-label="Menu"
                onClick={() => open(true)}
              >
                <PanelLeft />
              </button>
              <div className="crumb">
                {staff
                  ? me.role + " workspace"
                  : alum
                    ? "Completed lessons"
                    : "Participant workspace"}
                <span>/</span>
                <b>{current}</b>
              </div>
              <div className="grow" />
              {demo && (
                <button className="demoBadge" onClick={() => show("demo")}>
                  Demo · {me.role}
                  <ChevronsUpDown size={15} />
                </button>
              )}
              <button
                className="icon"
                aria-label="Notifications"
                onClick={() => show("account")}
              >
                <Bell size={21} />
              </button>
            </header>
            <div className="content" key={current + wid + id}>
              {current === "Milestones" ? (
                <Projects />
              ) : staff ? (
                <Admin />
              ) : (
                <Student />
              )}
            </div>
          </main>
        </>
      )}
      {modal === "demo" && (
        <Modal title="Switch demo role" close={() => show("")}>
          <p>Sample data stays in this browser. Changes carry across roles.</p>
          {["p0", "o0", "director", "alum"]
            .map((u) => s.people.find((p) => p.id === u))
            .map(
              (p) =>
                p && (
                  <button
                    className="account option"
                    key={p.id}
                    onClick={() => login(p.id)}
                  >
                    <span className="avatar">{initials(p.name)}</span>
                    <span className="grow">
                      <b>{p.name}</b>
                      <small>{p.role}</small>
                    </span>
                    {id === p.id && <Check />}
                  </button>
                ),
            )}
          <label>
            Other sample accounts
            <select value={id} onChange={(e) => login(e.target.value)}>
              {s.people
                .filter((p) => p.status !== "Invited")
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name} · {p.status === "Active" ? p.role : p.status}
                  </option>
                ))}
            </select>
          </label>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              send({
                type: "sign",
                email: f.get("email"),
                name: f.get("name"),
              });
            }}
          >
            <b>Simulate a Google sign-in</b>
            <input
              required
              name="email"
              type="email"
              placeholder="Test email address"
            />
            <input required name="name" placeholder="Display name" />
            <button className="primary">Test roster access</button>
          </form>
          <button
            className="link danger"
            onClick={() =>
              confirm("Replace all local changes with fresh sample data?") &&
              send({ type: "reset" }, "Demo reset")
            }
          >
            <RotateCcw size={16} />
            Reset demo
          </button>
        </Modal>
      )}
      {modal === "account" && (
        <Modal title="Account & reminders" close={() => show("")}>
          <b>
            {me.name} · {me.role}
          </b>
          <p>{me.email}</p>
          {!staff && !alum && (
            <>
              <label className="row">
                <input
                  type="checkbox"
                  checked={!!me.reminders}
                  onChange={(e) =>
                    send(
                      { type: "reminders", value: e.target.checked },
                      "Preference saved",
                    )
                  }
                />
                Email homework reminders
              </label>
              <p>
                One email 24 hours before the deadline if any problem has never
                been submitted.
                {demo &&
                  " Demo mode saves your preference without sending email."}
              </p>
              {active
                .filter((v) => v.due > Date.now() && v.homework <= Date.now())
                .map((v) => (
                  <button
                    className="link"
                    key={v.id}
                    onClick={() => go("Homework", v.id)}
                  >
                    {v.title} homework · {new Date(v.due).toLocaleDateString()}
                  </button>
                ))}
            </>
          )}
          {staff && (
            <p>
              {
                s.entries.filter(
                  (e) =>
                    e.state === "Submitted" && canSee(me, person(s, e.uid)),
                ).length
              }{" "}
              submissions awaiting review.
            </p>
          )}
          <button className="secondary" onClick={logout}>
            <LogOut size={16} />
            {demo ? "Change demo user" : "Sign out"}
          </button>
        </Modal>
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

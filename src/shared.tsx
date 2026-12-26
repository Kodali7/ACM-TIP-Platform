import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useLayoutEffect,
} from "react";
import {
  Check,
  FileCode2,
  Layers,
  LockKeyhole,
  BookOpen,
  CodeXml,
  ListChecks,
  X,
} from "lucide-react";
import {
  type State,
  type Person,
  type Action,
  type Week,
  progress,
} from "./data";
export type Ctx = {
  s: State;
  me: Person;
  active: Week[];
  w: Week;
  dir: boolean;
  staff: boolean;
  people: Person[];
  grp: string;
  group: (value: string) => void;
  msg: string;
  page: string;
  go: (p: string, w?: string, i?: number) => void;
  send: (a: Action, msg?: string) => Promise<boolean>;
  toast: (a: string) => void;
  step: number;
};
export const Context = createContext<Ctx>(null!);
export function useTip() {
  return useContext(Context);
}
export const fmt = (n: number, time = true) =>
  !n
    ? "Unscheduled"
    : new Date(n).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "America/Chicago",
        ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
      });
export const wk = (n: number) => "Week " + String(n).padStart(2, "0");
export const initials = (s: string) =>
  s
    .split(" ")
    .map((a) => a[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
export const tag = (a: string) =>
  [
    "Approved",
    "Present",
    "On track",
    "Complete",
    "Published",
    "Active",
    "Easy",
  ].includes(a)
    ? "green"
    : ["Missing", "Critical", "Late", "Absent", "Declined"].includes(a)
      ? "red"
      : [
            "At risk",
            "Needs revision",
            "Pending",
            "Medium",
            "Scheduled",
            "Excused",
          ].includes(a)
        ? "gold"
        : "";
export function Pill({ label }: { label: string }) {
  return <span className={"pill " + tag(label)}>{label}</span>;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty">
      <Layers />
      <p>{children}</p>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { msg } = useTip();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shade"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section className="modal card">
        <div className="row spread">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon"
            onClick={close}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        {children}
        {msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </section>
    </dialog>
  );
}
export function WeekSelect() {
  const { active, w, go, page } = useTip();
  return (
    <select
      aria-label="Workshop"
      value={w?.id || ""}
      onChange={(e) => go(page, e.target.value)}
    >
      {active.map((v) => (
        <option key={v.id} value={v.id}>
          {wk(v.num)} · {v.title}
        </option>
      ))}
    </select>
  );
}
export function Steps({ week }: { week: Week }) {
  const { s, me, go } = useTip(),
    p = progress(s, week.id, me.id),
    at = p?.at || 0;
  return (
    <section className="card steps">
      <div className="row spread">
        <h2>Interactive pre-work</h2>
        <span className="muted small">
          {at} of {week.steps.length} complete
        </span>
      </div>
      {week.steps.map((a, i) => {
        const Icon =
          a.type === "Read"
            ? BookOpen
            : a.type === "Quiz"
              ? ListChecks
              : CodeXml;
        return (
          <button
            key={i}
            className={
              "lessonRow " + (i === at ? "current" : i < at ? "past" : "")
            }
            disabled={i > at || (me.role === "Alumni" && i >= at)}
            onClick={() => go("Lesson", week.id, i)}
          >
            <span className="node">
              {i < at ? (
                <Check size={16} strokeWidth={3} />
              ) : i === at ? (
                i + 1
              ) : (
                <LockKeyhole size={14} />
              )}
            </span>
            <span className="grow">
              <b>{a.title}</b>
              <small>
                <Icon size={14} />
                {a.type === "Python"
                  ? "Code activity"
                  : a.type === "Quiz"
                    ? "Quick quiz"
                    : "Reading"}
                <span>·</span>
                {a.type === "Read" || (a.type === "Quiz" && i === 1)
                  ? 1
                  : 2}{" "}
                min
              </small>
            </span>
            {i === at && <strong>Resume</strong>}
            {i < at && <span className="small muted">Review</span>}
          </button>
        );
      })}
    </section>
  );
}
export function Shots({ src }: { src: string }) {
  const [big, set] = useState(false);
  if (!src) return <p>Attachment unavailable. Refresh to try again.</p>;
  if (src.startsWith("data:application/pdf;") || /\.pdf(?:\?|$)/i.test(src))
    return (
      <a
        className="secondary fit"
        href={
          src.startsWith("data:")
            ? src
            : src + (src.includes("?") ? "&" : "?") + "download=submission.pdf"
        }
        download="submission.pdf"
        rel="noreferrer"
        target="_blank"
      >
        <FileCode2 size={18} />
        Download submission PDF
      </a>
    );
  if (src === "sample")
    return (
      <div className="sample">
        <FileCode2 />
        Example submission · Demo only
        <br />
        Accepted · Python 3
      </div>
    );
  return (
    <>
      <button type="button" className="preview" onClick={() => set(true)}>
        <img src={src} alt="View submission screenshot" />
      </button>
      {big && (
        <Modal title="Submission screenshot" close={() => set(false)}>
          <img className="zoom" src={src} alt="Full screenshot" />
        </Modal>
      )}
    </>
  );
}
export function Graph() {
  return (
    <svg className="art" viewBox="0 0 340 228" fill="none" aria-hidden="true">
      <defs>
        <pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.3" fill="#98b7ef" />
        </pattern>
        <linearGradient id="tile">
          <stop stopColor="#3a79ff" />
          <stop offset="1" stopColor="#1641cc" />
        </linearGradient>
      </defs>
      <rect width="340" height="228" fill="url(#dots)" opacity=".65" />
      <g transform="translate(166,60)">
        {[94, 47, 0].map((y, i) => (
          <g key={i} transform={"translate(0," + y + ")"}>
            <path
              d="M-92 0V10Q-92 16 -83 20L-11 53Q0 58 11 53L83 20Q92 16 92 10V0Z"
              fill={i === 2 ? "#1539b8" : "#93b7ff"}
              stroke="#3262d4"
              strokeWidth="2"
            />
            <path
              d="M-84 -7L-10 -41Q0 -45 10 -41L84 -7Q100 0 84 7L10 42Q0 46 -10 42L-84 7Q-100 0 -84 -7Z"
              fill={i === 2 ? "url(#tile)" : i === 1 ? "#bbd4ff" : "#eff6ff"}
              stroke="#3262d4"
              strokeWidth="2"
            />
          </g>
        ))}
        <path
          d="m-17 -9 -15 8 15 8m34 -16 15 8 -15 8M9 -16 -9 15"
          stroke="white"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M49 49v18m-9-9h18M278 157v18m-9-9h18M259 22l8-13m1 21 17-4"
        stroke="#285ee2"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

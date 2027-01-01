import { useState } from "react";
import { ArrowLeft, Download, Plus } from "lucide-react";
import { useTip } from "./shared";
import {
  parseProject,
  projectLimit,
  type Project,
  type LibraryItem,
} from "../supabase/functions/_shared/projects.ts";
import sample from "./browser-history.json";
import queue from "./workshop-queue.json";

export function downloadProject(p: Project) {
  const file = new Blob(
    [
      JSON.stringify(p, null, 2).length > projectLimit
        ? JSON.stringify(p)
        : JSON.stringify(p, null, 2),
    ],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download =
    (p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "project") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const blank = () => ({
  title: "",
  instructions: "",
  fn: "solve",
  cases: [{ args: "[1, 2]", expected: "3" }],
});
function editable(p: Project) {
  return {
    ...p,
    stages: p.stages.map((stage) => ({
      ...stage,
      cases: stage.cases.map((test) => ({
        args: JSON.stringify(test.args),
        expected: JSON.stringify(test.expected),
      })),
    })),
  };
}
function readJSON(text: string, field: string) {
  try {
    return JSON.parse(text);
  } catch {
    throw Error(
      "Invalid JSON in " + field + ". Use double quotes for strings.",
    );
  }
}
export function Author({
  item,
  importing,
  close,
}: {
  item?: LibraryItem;
  importing: boolean;
  close: () => void;
}) {
  const { s, dir, send } = useTip();
  const [term] = useState(s.term);
  const [importMode, showImport] = useState(importing);
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [draft, update] = useState(() =>
    item
      ? editable(item.project)
      : {
          title: "",
          summary: "",
          starter: "def solve(a, b):\n    pass\n",
          stages: [blank(), blank()],
        },
  );
  function load(raw: string) {
    try {
      if (raw.length > projectLimit * 4)
        throw Error("Use a project under 64,000 characters.");
      update(editable(parseProject(readJSON(raw, "project"))));
      fail("");
      showImport(false);
    } catch (e) {
      fail((e as Error).message);
    }
  }
  async function github() {
    wait(true);
    fail("");
    try {
      const u = new URL(url.trim());
      if (
        u.origin !== "https://raw.githubusercontent.com" ||
        u.username ||
        u.password ||
        !u.pathname.endsWith(".json") ||
        u.search ||
        u.hash
      )
        throw Error(
          "Use a public raw.githubusercontent.com link ending in .json.",
        );
      const r = await fetch(u, {
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok || Number(r.headers.get("content-length")) > projectLimit * 4)
        throw Error("Check the public file URL and size.");
      load(await r.text());
    } catch (e) {
      fail((e as Error).message + " You can also upload the file.");
    } finally {
      wait(false);
    }
  }
  function stage(i: number, patch: Partial<ReturnType<typeof blank>>) {
    update({
      ...draft,
      stages: draft.stages.map((q, j) => (i === j ? { ...q, ...patch } : q)),
    });
  }
  function parse() {
    return parseProject({
      ...draft,
      stages: draft.stages.map((st, i) => ({
        ...st,
        cases: st.cases.map((c, j) => {
          const label = `milestone ${i + 1}, case ${j + 1}`;
          return {
            args: readJSON(c.args, label + " arguments"),
            expected: readJSON(c.expected, label + " expected value"),
          };
        }),
      })),
    });
  }
  async function save(publish: boolean) {
    wait(true);
    fail("");
    try {
      const project = parse();
      if (
        publish &&
        JSON.stringify(project) !== JSON.stringify(parseProject(item?.project))
      )
        throw Error(
          "Save your changes as a draft first, then review and publish.",
        );
      const action = publish
        ? { type: "projectVisibility", published: true }
        : { type: "projectDraft", previous: item?.project };
      if (
        await send(
          { ...action, id: item?.id, project, term, onError: fail },
          publish ? "Project published." : "Draft saved.",
        )
      )
        close();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button className="link" onClick={close} disabled={busy}>
        <ArrowLeft size={17} />
        Projects
      </button>
      <h1>
        {importMode
          ? "Import project"
          : item
            ? "Review project"
            : "New project"}
      </h1>
      {importMode ? (
        <section className="card stack">
          <h2>Start with a question file</h2>
          <p>
            Use TIP project JSON you have permission to share. Importing opens
            an editable preview. A director publishes it separately.
          </p>
          <div className="row wrap">
            <button
              className="secondary"
              onClick={() => downloadProject(sample)}
            >
              <Download size={16} />
              JSON template
            </button>
            <button
              className="link"
              onClick={() => load(JSON.stringify(sample))}
            >
              Use browser history
            </button>
            <button
              className="link"
              onClick={() => load(JSON.stringify(queue))}
            >
              Use help queue
            </button>
          </div>
          <label>
            Upload JSON
            <input
              type="file"
              accept=".json,application/json"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > projectLimit * 4)
                  return fail("Choose a smaller file.");
                try {
                  load(await f.text());
                } catch {
                  fail("Could not read the file.");
                }
              }}
            />
          </label>
          <label>
            Public GitHub file
            <input
              type="url"
              placeholder="https://raw.githubusercontent.com/owner/repo/main/project.json"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          <button
            className="secondary"
            disabled={busy || !url.trim()}
            onClick={github}
          >
            Load from GitHub
          </button>
          <label>
            Or paste project JSON
            <textarea
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!text.trim() || busy}
            onClick={() => load(text)}
          >
            Review import
          </button>
        </section>
      ) : (
        <>
          <section className="card stack">
            {item && (
              <small>
                Saving content changes creates a fresh practice attempt.
                Existing browser saves stay with the earlier version.
              </small>
            )}
            <label>
              Project title
              <input
                value={draft.title}
                onChange={(e) => update({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Summary
              <textarea
                value={draft.summary}
                onChange={(e) => update({ ...draft, summary: e.target.value })}
              />
            </label>
            <label>
              Python starter code
              <textarea
                className="mono"
                spellCheck={false}
                rows={8}
                value={draft.starter}
                onChange={(e) => update({ ...draft, starter: e.target.value })}
              />
            </label>
            <small>
              Only publish trusted Python you have reviewed. It runs in
              participants’ browsers. Each milestone starts with the last
              passing solution.
            </small>
          </section>
          {draft.stages.map((st, i) => (
            <section key={i} className="card stack">
              <div className="row spread">
                <h2>Milestone {i + 1}</h2>
                {draft.stages.length > 2 && (
                  <button
                    className="link danger"
                    onClick={() =>
                      update({
                        ...draft,
                        stages: draft.stages.filter((_, j) => i !== j),
                      })
                    }
                  >
                    Remove milestone
                  </button>
                )}
              </div>
              <label>
                Title
                <input
                  value={st.title}
                  onChange={(e) => stage(i, { title: e.target.value })}
                />
              </label>
              <label>
                Instructions
                <textarea
                  rows={4}
                  value={st.instructions}
                  onChange={(e) => stage(i, { instructions: e.target.value })}
                />
              </label>
              <label>
                Function name
                <input
                  value={st.fn}
                  onChange={(e) => stage(i, { fn: e.target.value })}
                />
              </label>
              <small>
                Use JSON. For {st.fn || "solve"}([1, 2]) enter [[1, 2]]. For{" "}
                {st.fn || "solve"}(1, 2) enter [1, 2].
              </small>
              {st.cases.map((c, j) => (
                <div key={j} className="row wrap caseInput">
                  <label>
                    Case {j + 1} arguments
                    <input
                      value={c.args}
                      onChange={(e) =>
                        stage(i, {
                          cases: st.cases.map((v, k) =>
                            j === k ? { ...v, args: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Expected JSON
                    <input
                      value={c.expected}
                      onChange={(e) =>
                        stage(i, {
                          cases: st.cases.map((v, k) =>
                            j === k ? { ...v, expected: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                  {st.cases.length > 1 && (
                    <button
                      className="link danger"
                      onClick={() =>
                        stage(i, { cases: st.cases.filter((_, k) => k !== j) })
                      }
                    >
                      Remove case
                    </button>
                  )}
                </div>
              ))}
              {st.cases.length < 12 && (
                <button
                  className="link"
                  onClick={() =>
                    stage(i, {
                      cases: [...st.cases, { args: "[]", expected: "" }],
                    })
                  }
                >
                  <Plus size={15} />
                  Add case
                </button>
              )}
            </section>
          ))}
          {draft.stages.length < 8 && (
            <button
              className="secondary"
              onClick={() =>
                update({ ...draft, stages: [...draft.stages, blank()] })
              }
            >
              <Plus size={17} />
              Add milestone
            </button>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {!importMode && (
        <div className="row wrap">
          <button
            className="primary"
            disabled={busy}
            onClick={() => save(false)}
          >
            Save draft
          </button>
          {dir && item && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => save(true)}
            >
              Publish project
            </button>
          )}
          <button className="link" disabled={busy} onClick={close}>
            Cancel
          </button>
        </div>
      )}
    </>
  );
}

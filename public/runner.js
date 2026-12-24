importScripts("/python/pyodide.js");
const py = loadPyodide({ indexURL: "/python/" });
py.then(() => postMessage({ ready: true })).catch((e) =>
  postMessage({ error: String(e) }),
);
onmessage = async ({ data: { code, tests } }) => {
  let out = "",
    passed = 0,
    phase = "code";
  try {
    const p = await py;
    const collect = (s) => {
      if (out.length < 5000) out += s + "\n";
    };
    p.setStdout({ batched: collect });
    p.setStderr({ batched: collect });
    const g = p.toPy({});
    try {
      p.runPython(code, { globals: g });
      phase = "checks";
      for (const test of tests) {
        p.runPython(test, { globals: g });
        passed++;
      }
      postMessage({ out, passed, ok: true });
    } finally {
      g.destroy();
    }
  } catch (e) {
    postMessage({
      out,
      passed,
      error:
        phase === "checks"
          ? "Check " + (passed + 1) + " failed. Try again."
          : String(e).split('File "<exec>"').pop().slice(-600),
    });
  }
};

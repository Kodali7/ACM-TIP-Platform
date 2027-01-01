import type { Project } from "../supabase/functions/_shared/projects.ts";

export type Attempt = { snapshots: string[]; draft: string; revision: number };
export type Outcome = { pass: boolean; actual: string };
export function newAttempt(project: Project): Attempt {
  return { snapshots: [], draft: project.starter, revision: 0 };
}
export function checks(project: Project, index: number) {
  return project.stages
    .slice(0, index + 1)
    .flatMap(({ fn, cases }, stage) =>
      cases.map((test) => ({ ...test, fn, stage })),
    );
}
// Local practice only. No score or client-reported pass is sent to the server.
export function advance(
  project: Project,
  prior: Attempt,
  code: string,
  results: Outcome[],
): Attempt {
  const i = prior.snapshots.length;
  if (
    i >= project.stages.length ||
    results.length !== checks(project, i).length ||
    !results.every((r) => r.pass === true)
  )
    throw Error("Pass every check before continuing.");
  return {
    snapshots: [...prior.snapshots, code],
    draft: code,
    revision: prior.revision + 1,
  };
}
export function saveAttempt(previous: Attempt | undefined, next: Attempt) {
  if ((previous?.revision ?? 0) !== next.revision - 1)
    throw Error(
      "Another tab saved this project. Copy your edits and reopen it.",
    );
  return next;
}
// Encode user code and imported inputs as data. Use fresh globals and fresh arguments per test.
export function caseProgram(code: string, tests: ReturnType<typeof checks>) {
  const data = JSON.stringify(JSON.stringify({ code, tests }));
  return `import json
_payload = json.loads(${data})
_source = compile(_payload['code'], 'main.py', 'exec')
_results = []
for _test in _payload['tests']:
    try:
        _namespace = {'__name__': '__main__'}
        exec(_source, _namespace)
        _fn = _test['fn']
        if not callable(_namespace.get(_fn)):
            raise NameError(f"Define {_fn}() in main.py")
        _actual = _namespace[_fn](*_test['args'])
        _text = json.dumps(_actual, allow_nan=False, sort_keys=True, ensure_ascii=False)
        _expected = json.dumps(_test['expected'], sort_keys=True, ensure_ascii=False)
        _results.append({'pass': _text == _expected, 'actual': _text[:500]})
    except BaseException as _error:
        _results.append({'pass': False, 'actual': (type(_error).__name__ + ': ' + str(_error))[:500]})
json.dumps(_results)`;
}

// Portable question files contain content only. The server owns publication and identity.
export type Example = { args: unknown[]; expected: unknown };
export type Stage = {
  title: string;
  instructions: string;
  fn: string;
  cases: Example[];
};
export type Project = {
  title: string;
  summary: string;
  starter: string;
  stages: Stage[];
};
export type LibraryItem = {
  id: string;
  revision?: string;
  published: boolean;
  project: Project;
};
export const projectLimit = 64000;

function line(value: unknown, field: string, limit: number) {
  if (typeof value !== "string" || !value.trim() || value.length > limit)
    throw Error(`${field} needs 1–${limit} characters.`);
  return value.trim();
}
function validateData(value: unknown, depth = 0): void {
  if (depth > 12) throw Error("Test values are nested too deeply.");
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return;
  if (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= Number.MAX_SAFE_INTEGER
  )
    return;
  if (typeof value !== "object")
    throw Error("Use JSON values and finite, safe numbers in tests.");
  for (const item of Object.values(value)) validateData(item, depth + 1);
}
export function parseProject(value: unknown): Project {
  if (JSON.stringify(value)?.length > projectLimit)
    throw Error("Keep each project under 64,000 characters.");
  const v = value as Project;
  if (!Array.isArray(v?.stages) || v.stages.length < 2 || v.stages.length > 8)
    throw Error("Include 2–8 milestones in stages.");
  const title = line(v.title, "Project title", 90);
  const summary = line(v.summary, "Summary", 350);
  line(v.starter, "Starter code", 10000);
  const stages = v.stages.map((stage, i) => {
    const label = "Milestone " + (i + 1);
    const title = line(stage?.title, label + " title", 85);
    const instructions = line(
      stage.instructions,
      label + " instructions",
      4000,
    );
    const fn = line(stage.fn, label + " function", 80);
    if (
      !/^[a-zA-Z_]\w*$/.test(fn) ||
      /^(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)$/.test(
        fn,
      )
    )
      throw Error(
        label + " needs a Python function name, without parentheses.",
      );
    if (
      !Array.isArray(stage.cases) ||
      !stage.cases.length ||
      stage.cases.length > 12
    )
      throw Error(label + " needs 1–12 test cases.");
    const cases = stage.cases.map((test, j) => {
      if (!Array.isArray(test?.args) || !Object.hasOwn(test, "expected"))
        throw Error(
          label +
            " test " +
            (j + 1) +
            " needs an args array and expected value.",
        );
      validateData(test.args);
      validateData(test.expected);
      return { args: test.args, expected: test.expected };
    });
    return { title, instructions, fn, cases };
  });
  return { title, summary, starter: v.starter, stages };
}

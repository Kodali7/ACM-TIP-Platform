import type { Outcome } from "./milestones";
export type Result = {
  results?: Outcome[];
  error?: string;
  passed: number;
  out: string;
  ok?: boolean;
};
export function runPython(
  code: string,
  tests: string[],
  cases = false,
): Promise<Result> {
  return new Promise((resolve) => {
    const worker = new Worker("/runner.js");
    let timer = setTimeout(
      () =>
        end({
          error: "Python could not start. Refresh and retry.",
          passed: 0,
          out: "",
        }),
      35000,
    );
    function end(r: Result) {
      clearTimeout(timer);
      worker.terminate();
      resolve(r);
    }
    worker.onerror = () =>
      end({
        error: "Python could not start. Refresh and retry.",
        passed: 0,
        out: "",
      });
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        clearTimeout(timer);
        timer = setTimeout(
          () =>
            end({
              error: "Stopped after 4 seconds. Check for an infinite loop.",
              passed: 0,
              out: "",
            }),
          4000,
        );
        worker.postMessage({ code, tests, cases });
      } else end(data);
    };
  });
}

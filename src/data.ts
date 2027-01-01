import {
  maxFileBytes,
  fileHelp,
  validateFile,
} from "../supabase/functions/_shared/attachments.ts";
import {
  empty,
  uid,
  key,
  type State,
  type Week,
  type Step,
  type Person,
} from "../supabase/functions/_shared/model.ts";
export * from "../supabase/functions/_shared/model.ts";
import historyProject from "./browser-history.json";
import queueProject from "./workshop-queue.json";
import { parseProject } from "../supabase/functions/_shared/projects.ts";
function seedProjects(s: State) {
  s.projects ??= [historyProject, queueProject].map((project) => ({
    id: uid(),
    published: true,
    project: parseProject(project),
  }));
}
const day = 86400000;
export function template(term: string, num = 3): Week {
  const now = Date.now();
  return {
    term,
    id: uid(),
    version: 0,
    num,
    title: "Stacks",
    summary: "Learn to push, pop and peek with Python lists.",
    room: "ECSS 2.415",
    workshop: now + day,
    release: now - 2 * day,
    practice: now - 2 * day,
    homework: now - day,
    due: now + 4 * day,
    slides: "",
    solutions: "",
    solutionAt: now + 5 * day,
    steps: [
      {
        type: "Read",
        title: "Last in, first out",
        body: "Think of a stack of plates. The last plate you add is the first one you take off. Programmers call this LIFO.\n\nIn Python, start with an empty list using stack = []. The top is the rightmost item. If stack = [2, 4, 7], the top is 7.\n\nUse append() to add an item, pop() to remove one, and [-1] to peek without removing it.",
      },
      {
        type: "Quiz",
        title: "Which item comes out first?",
        body: "You push 2, then 4, then 7. Which value does stack.pop() return?",
        options: ["2", "4", "7"],
        correct: 2,
        hint: "The last item added comes off first.",
      },
      {
        type: "Python",
        title: "Push with append()",
        body: "Use stack.append(item) to put an item on top of the stack. Replace pass with a line that adds item to the end of the given list. Keep the existing items.",
        hint: "Indent the line inside push by four spaces.",
        code: "def push(stack, item):\n    pass\n\nvalues = [2, 4]\npush(values, 7)\nprint(values)",
        tests: [
          "assert values == [2, 4, 7]",
          "s = []; push(s, 9); assert s == [9]",
          "s = [5]; push(s, 5); assert s == [5, 5]",
        ],
      },
      {
        type: "Python",
        title: "Remove with pop()",
        body: "stack.pop() removes and returns the top item. Replace pass so take returns that item and shortens the list. Assume the stack is nonempty.",
        code: "def take(stack):\n    pass\n\nprint(take([2, 4, 7]))",
        tests: [
          "s = [2,4,7]; assert take(s) == 7 and s == [2,4]",
          "s = [8]; assert take(s) == 8 and s == []",
        ],
        hint: "Return the result of calling pop().",
      },
      {
        type: "Python",
        title: "Peek with [-1]",
        body: "Read the last item without changing the stack. Replace pass with a return statement using stack[-1]. Assume the list is nonempty.",
        code: "def peek(stack):\n    pass\n\nprint(peek([2, 4, 7]))",
        tests: [
          "s=[2,4,7]; assert peek(s)==7 and s==[2,4,7]",
          "s=[6]; assert peek(s)==6 and s==[6]",
        ],
        hint: "Use a negative index instead of pop().",
      },
      {
        type: "Quiz",
        title: "Trace a stack",
        body: "What does this code print?\n\nstack = [2, 4]\nstack.append(7)\nstack.pop()\nprint(stack[-1])",
        options: ["7", "4", "2"],
        correct: 1,
        hint: "First remove 7. Now read the last item.",
      },
    ],
    problems: [
      {
        title: "Valid Parentheses",
        level: "Easy",
        url: "https://leetcode.com/problems/valid-parentheses/",
      },
      {
        title: "Min Stack",
        level: "Medium",
        url: "https://leetcode.com/problems/min-stack/",
      },
    ],
  };
}
export const examples = [
  "Maya Patel",
  "Noah Chen",
  "Sara Kim",
  "Eli Davis",
  "Alex Li",
  "Tess Moore",
  "Sam Wilson",
  "Ian Wu",
  "Priya Rao",
  "Omar Khan",
  "Ava Garcia",
  "Daniel Reed",
  "Lena Park",
  "Riya Shah",
  "Theo Nguyen",
  "Leo Watts",
  "Nora Ahmed",
  "Sofia Cruz",
  "Will Gray",
  "Isla Tran",
  "Nina Clark",
  "Dev Gupta",
  "Aria King",
  "Max Jones",
  "Luca Lewis",
  "Mia Lopez",
  "Ella Fox",
  "Ray Lee",
  "Uma Jain",
  "Zoe Evans",
  "Evan Kim",
  "Jake Adams",
  "Ari Zhang",
  "Jacob Brown",
  "Julia Miller",
  "Grace Xu",
  "Kevin Bell",
  "Mina Ross",
  "Adam Lin",
  "Bella Liu",
];
export function seed() {
  const s = empty("Demo cohort"),
    now = Date.now();
  seedProjects(s);
  function add(id: string, name: string, role: Person["role"], group = "") {
    s.people.push({
      id,
      name,
      email: name.toLowerCase().replace(" ", ".") + "@example.com",
      role,
      status: "Active",
      group,
    });
  }
  add("director", "Bopin Kodali", "Director");
  ["Avery Lee", "Jamie Patel", "Taylor Hill", "Jo Carter"].forEach((n, i) =>
    add("o" + i, n, "Officer"),
  );
  examples.forEach((n, i) =>
    add("p" + i, n, "Participant", "o" + Math.floor(i / 10)),
  );
  add("alum", "Sana Diaz", "Alumni");
  add("new", "Jordan Ellis", "Participant");
  s.people.at(-1)!.status = "Pending";
  const w = template(s.term);
  w.id = "stack";
  w.version = 1;
  const prev = {
    ...w,
    id: "arrays",
    num: 2,
    title: "Arrays",
    summary: "Read and update values by index.",
    workshop: now - 6 * day,
    release: now - 9 * day,
    practice: now - 8 * day,
    homework: now - 7 * day,
    due: now - 3 * day,
    steps: [
      {
        type: "Read",
        title: "Index a list",
        body: "Python lists start at index zero. For nums = [4, 9], nums[0] is 4.",
      },
      {
        type: "Quiz",
        title: "Find the first item",
        body: "What is [4, 9][0]?",
        options: ["4", "9"],
        correct: 0,
        hint: "Start counting at zero.",
      },
    ] as Step[],
    problems: [
      {
        title: "Two Sum",
        level: "Easy",
        url: "https://leetcode.com/problems/two-sum/",
      },
    ],
  };
  const first = {
    ...prev,
    id: "intro",
    num: 1,
    title: "Python basics",
    summary: "Learn how Python stores values.",
    workshop: now - 13 * day,
    release: now - 16 * day,
    practice: now - 15 * day,
    homework: now - 14 * day,
    due: now - 10 * day,
    steps: [
      {
        type: "Read",
        title: "Variables",
        body: "Assign a value with =. For example, count = 3 creates a variable.",
      },
    ] as Step[],
    problems: [
      {
        title: "Contains Duplicate",
        level: "Easy",
        url: "https://leetcode.com/problems/contains-duplicate/",
      },
    ],
  };
  s.weeks = [first, prev, w];
  for (const [i, p] of s.people
    .filter(
      (x) =>
        x.role === "Alumni" ||
        (x.role === "Participant" && x.status === "Active"),
    )
    .entries()) {
    for (const v of s.weeks) {
      if (p.role === "Alumni" && v === w) continue;
      const at =
        v === w
          ? i === 0
            ? 2
            : i % 3 === 0
              ? i % 6
              : 6
          : i % 9 === 5
            ? 0
            : v.steps.length;
      if (at) {
        const answers: Record<number, string> = {},
          code: Record<number, string> = {};
        v.steps.slice(0, at).forEach((step, i) => {
          if (step.options) answers[i] = step.options[step.correct!];
          if (step.code)
            code[i] = step.code.replace(
              "pass",
              i === 2
                ? "stack.append(item)"
                : i === 3
                  ? "return stack.pop()"
                  : "return stack[-1]",
            );
        });
        s.progress.push({
          uid: p.id,
          id: v.id,
          at,
          week: structuredClone(v),
          code,
          answers,
        });
      }
      if (v !== w)
        s.attendance[key(v.id, p.id)] =
          i % 7 === 4 ? "Absent" : i % 9 === 5 ? "Excused" : "Present";
      if (at === v.steps.length && (v !== w || i % 3 === 1))
        s.entries.push({
          id: uid(),
          uid: p.id,
          w: v.id,
          p: 0,
          at:
            v === w
              ? now - i * 60000
              : v.due + (i % 4 === 0 ? 1 : -1) * 3600000,
          late: v !== w && i % 4 === 0,
          shot: "sample",
          state: v === w ? "Submitted" : "Approved",
          why:
            v === w
              ? "I kept unmatched opening brackets in a stack. For each closing bracket I checked the most recent opener, then removed it. The stack must be empty at the end."
              : "I used a set of previously seen values to avoid another loop.",
          time: "O(n)",
          space: "O(n)",
          note: v === w ? "" : "Clear explanation and good use of examples.",
        });
    }
  }
  return s;
}
// Older demos inherited the Stacks practice date. Repair only those seed dates.
export function repairDemo(s: State) {
  seedProjects(s);
  for (const w of [...s.weeks, ...s.drafts, ...s.progress.map((p) => p.week)]) {
    const offset = w.id === "intro" ? 14 : w.id === "arrays" ? 7 : 0;
    if (
      offset &&
      w.version === 1 &&
      w.practice > w.homework &&
      Math.abs(w.practice - w.release - offset * day) < 60000
    ) {
      w.practice = w.release + day;
    }
  }
  return s;
}
export function db(k: string, v?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const o = indexedDB.open("acm-tip-1", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("records");
    o.onerror = () => reject(o.error);
    o.onsuccess = () => {
      const tx = o.result.transaction(
          "records",
          v === undefined ? "readonly" : "readwrite",
        ),
        st = tx.objectStore("records"),
        update = typeof v === "function",
        req = v === undefined || update ? st.get(k) : st.put(v, k);
      let result: unknown;
      // Read, validate and write within one transaction, even across browser tabs.
      if (update)
        req.onsuccess = () => {
          try {
            result = v(req.result);
            st.put(result, k);
          } catch (error) {
            tx.abort();
            reject(error);
          }
        };
      tx.oncomplete = () => resolve(update ? result : req.result);
      tx.onabort = () => reject(tx.error);
      o.result.close();
    };
  });
}
export const url = import.meta.env?.VITE_SUPABASE_URL,
  pk = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const demo = !url && !pk;
export const auth = demo
  ? null
  : import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(url, pk),
    );
export async function remote(a: any) {
  const client = await auth;
  if (!client) throw Error("Missing configuration");
  const { data, error } = await client.functions.invoke("tip", { body: a });
  if (error) throw Error(error.message);
  if (data.error && data.passed === undefined) throw Error(data.error);
  return data;
}
export async function attachment(file: File) {
  if (file.size > maxFileBytes) throw Error(fileHelp);
  validateFile(new Uint8Array(await file.arrayBuffer()), file.type);
  if (file.type === "application/pdf")
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error("Could not read the PDF."));
      reader.readAsDataURL(file);
    });
  const b = await createImageBitmap(file).catch(() => {
      throw Error("Could not read the image. " + fileHelp);
    }),
    scale = Math.min(1, 1800 / Math.max(b.width, b.height)),
    c = document.createElement("canvas");
  c.width = b.width * scale;
  c.height = b.height * scale;
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  const img = c.toDataURL("image/webp", 0.84);
  if (!img.startsWith("data:image/webp;"))
    throw Error("Your browser could not convert this image. Try a PDF.");
  return img;
}

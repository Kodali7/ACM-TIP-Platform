# Python milestone projects

Open **Milestones** as an officer or director. Choose **New project** for the form, or **Import project** to open an example, upload a JSON file, paste JSON or fetch a public raw GitHub JSON file. Import copies the project once. It never syncs later edits automatically.

Use original exercises or material you have permission to share. A Hello Interview web page is not a TIP question file. Adapt the prompt and starter code in the form, then add input and expected output examples for each milestone. For a reusable question bank, export one JSON file per project and keep the files in a GitHub folder. Use the Raw link for a public file or upload a downloaded file from a private repo.

## Publish

1. Save the draft. Only staff can see it. Review the Python source before running or publishing it. Only use trusted code. A worker is not a security sandbox.
2. Choose **Preview** and solve every stage. Verify an incorrect solution fails and all previous cases still pass.
3. A director selects **Review & publish** and then **Publish project**. Unpublish to edit. Changing the content starts a new local attempt. Semester rollover returns projects to drafts.

## File format

See [browser-history.json](src/browser-history.json) and [workshop-queue.json](src/workshop-queue.json). Use 2–8 stages, each with 1–12 cases. The entire project must fit in 64,000 JSON characters. Use a single Python file with functions returning JSON-compatible data. Each case runs the submitted code from scratch, calls the named function with positional arguments and compares the returned value as JSON. Use arrays for lists and string keys for dictionaries. Printed output is for debugging only.

```json
{
  "title": "Order totals",
  "summary": "Sum prices and apply a discount.",
  "starter": "def total(prices, discount=0):\\n    pass\\n",
  "stages": [
    {
      "title": "Add prices",
      "instructions": "Return the total in cents. An empty order costs zero.",
      "fn": "total",
      "cases": [
        { "args": [[100, 250]], "expected": 350 },
        { "args": [[]], "expected": 0 }
      ]
    },
    {
      "title": "Apply a discount",
      "instructions": "Subtract the optional discount in cents. Never return a negative total.",
      "fn": "total",
      "cases": [
        { "args": [[100, 250], 25], "expected": 325 },
        { "args": [[100], 125], "expected": 0 }
      ]
    }
  ]
}
```

## Practice and verification

Choose **Run tests**. All checks through the current milestone must pass in the same run. The next milestone starts with the exact passing code. Completed steps remain available as read-only snapshots. **Reset code** restores the current stage's starting code.

This is optional practice. Projects are shared through the existing TIP state. Attempts are per account, browser and project revision in IndexedDB. Clearing site data removes them. Cases are public and progress is local, so never use these results for grades or attendance. There are no AI calls or paid Python calls for milestones. Connected pre-work retains its existing runner. Redeploy the TIP Edge Function alongside the frontend to enable staff publishing on a connected instance. No SQL migration is needed.

Run `pnpm test` to check import validation, access, revision conflicts, progression and both sample projects with real Pyodide.

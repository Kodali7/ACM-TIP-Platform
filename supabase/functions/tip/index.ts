import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { Sandbox } from "npm:@e2b/code-interpreter@2.9.1";
import {
  apply,
  sign,
  live,
  weekFor,
  progress,
  latest,
  uid,
  type State,
  type Action,
  type Person,
} from "../_shared/model.ts";
import { view } from "../_shared/view.ts";

const env = (k: string) => Deno.env.get(k) || "";
const api = createClient(
  env("SUPABASE_URL"),
  env("SUPABASE_SERVICE_ROLE_KEY"),
  { auth: { persistSession: false } },
);
const bucket = api.storage.from("tip-private");
const headers = {
  "Access-Control-Allow-Origin": env("SITE_URL"),
  "Access-Control-Allow-Headers":
    "authorization, content-type, apikey, x-client-info, x-tip-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (data: unknown) => Response.json(data, { headers });
async function state() {
  const { data, error } = await api
    .from("tip_state")
    .select("body,revision")
    .eq("id", 1)
    .single();
  if (error) throw Error("Unable to read program data.");
  return { s: data.body as State, revision: data.revision };
}
async function mail(key: string, to: string, subject: string, text: string) {
  if (!env("RESEND_API_KEY") || !env("MAIL_FROM")) return false;
  const { error } = await api.from("tip_mail").insert({ id: key });
  if (error) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env("RESEND_API_KEY"),
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify({
      from: env("MAIL_FROM"),
      to,
      subject,
      text: text + "\n" + env("SITE_URL"),
    }),
  }).catch(() => null);
  if (!r?.ok) {
    await api.from("tip_mail").delete().eq("id", key);
    return false;
  }
  return true;
}
async function reminders() {
  const { s } = await state();
  let count = 0;
  for (const p of s.people.filter(
    (u) => u.status === "Active" && u.role === "Participant" && u.reminders,
  )) {
    for (const v of live(s)) {
      const w = weekFor(s, v, p.id),
        left = w.due - Date.now();
      if (
        w.homework > Date.now() ||
        left <= 0 ||
        left > 86400000 ||
        !w.problems.some((_, n) => {
          const e = latest(s, w.id, p.id, n);
          return !e || e.state === "Needs revision";
        })
      )
        continue;
      if (
        await mail(
          "due-" + p.id + "-" + w.id + "-" + w.due,
          p.email,
          "TIP homework reminder",
          w.title + " is due in the next 24 hours. Open TIP for details.",
        )
      )
        count++;
    }
  }
  return reply({ count });
}
async function python(s: State, p: Person, a: Action) {
  const base = live(s).find((q) => q.id === a.w);
  if (
    !base ||
    p.status !== "Active" ||
    p.role !== "Participant" ||
    (progress(s, base.id, p.id)?.at || 0) !== a.i
  )
    throw Error("Step unavailable");
  const step = weekFor(s, base, p.id).steps[a.i];
  if (
    step?.type !== "Python" ||
    !step.tests?.length ||
    typeof a.code !== "string" ||
    a.code.length > 10000
  )
    throw Error("Check the Python activity.");
  if (!env("E2B_API_KEY"))
    throw Error("The director must configure the Python runner.");
  const { error } = await api
    .from("tip_runs")
    .insert({ id: p.id + "-" + Math.floor(Date.now() / 4000) });
  if (error) throw Error("Wait a few seconds before running again.");
  const box = await Sandbox.create({
    apiKey: env("E2B_API_KEY"),
    timeoutMs: 18000,
    allowInternetAccess: false,
    network: { allowPublicTraffic: false },
  });
  try {
    const first = await box.runCode(a.code, {
      language: "python",
      timeoutMs: 3500,
    });
    const out = first.logs.stdout.join("").slice(0, 3000);
    if (first.error)
      return {
        ok: false,
        passed: 0,
        out,
        error: first.error.value.slice(0, 400),
      };
    const tests = a.type === "run" ? step.tests.slice(0, 1) : step.tests;
    let passed = 0;
    for (const t of tests) {
      const result = await box.runCode(t, {
        language: "python",
        timeoutMs: 1800,
      });
      if (result.error)
        return {
          ok: false,
          passed,
          out,
          error: "Check " + (passed + 1) + " failed. Try again.",
        };
      passed++;
    }
    return { ok: true, out, passed };
  } finally {
    await box.kill().catch(() => {});
  }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST")
    return new Response("POST required", { status: 405 });
  try {
    if (
      env("CRON_SECRET") &&
      req.headers.get("x-tip-cron") === env("CRON_SECRET")
    )
      return await reminders();
    const jwt = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!jwt) throw Error("Sign in with Google.");
    const {
      data: { user },
    } = await api.auth.getUser(jwt);
    const google = user?.identities?.find(
      (i) => i.provider === "google",
    )?.identity_data;
    if (
      !user?.email ||
      !google?.email_verified ||
      google.email?.toLowerCase() !== user.email.toLowerCase() ||
      (!google.email.endsWith("@gmail.com") && !google.hd)
    )
      throw Error("Use your verified Gmail or Google Workspace account.");
    const email = user.email.toLowerCase(),
      a: Action = await req.json();
    if (JSON.stringify(a).length > 2200000) throw Error("Request too large.");
    const { s, revision } = await state();
    const old = s.people.find((p) => p.email === email),
      needsWrite = !old || old.status === "Invited";
    const me = sign(
      s,
      email,
      user.user_metadata.full_name || email.split("@")[0],
      email === env("DIRECTOR_EMAIL").trim().toLowerCase(),
    );
    const path = me.id + "/" + uid() + ".webp";
    let result;
    if (a.type === "run") return reply(await python(s, me, a));
    if (a.type === "pass") {
      a.passed = false;
      const base = live(s).find((v) => v.id === a.w);
      if (base && weekFor(s, base, me.id).steps[a.i]?.type === "Python") {
        result = await python(s, me, a);
        if (!result.ok) return reply({ result, failed: true });
        a.passed = true;
      }
    }
    if (a.type !== "load") {
      if (a.type === "submit") {
        const img = String(a.shot);
        if (!/^data:image\/webp;base64,UklGR/.test(img))
          throw Error("Upload a WebP-compatible screenshot.");
        a.shot = path;
        apply(s, me.id, a);
        const bytes = Uint8Array.from(atob(img.split(",")[1]), (c) =>
          c.charCodeAt(0),
        );
        const { error } = await bucket.upload(path, bytes, {
          contentType: "image/webp",
        });
        if (error) throw Error("Could not upload screenshot.");
      } else apply(s, me.id, a);
    }
    let notice = "";
    if (needsWrite || a.type !== "load") {
      const { data, error } = await api
        .from("tip_state")
        .update({ body: s, revision: revision + 1 })
        .eq("id", 1)
        .eq("revision", revision)
        .select("id");
      if (error || !data?.length) {
        if (a.type === "submit") await bucket.remove([path]);
        throw Error("Another change was saved. Refresh and retry.");
      }
      if (a.type === "invite")
        for (const address of a.emails) {
          const p = s.people.find(
            (q) => q.email === address.trim().toLowerCase(),
          )!;
          if (
            !(await mail(
              "invite-" + p.id,
              p.email,
              "Join ACM TIP",
              "You have been invited to Technical Interview Prep. Sign in with this Google account.",
            ))
          )
            notice =
              "Roster saved. Some email invitations were not sent. Share the sign-in URL directly.";
        }
    }
    const filtered = view(s, me);
    if (filtered.entries.length) {
      const { data } = await bucket.createSignedUrls(
        filtered.entries.map((e) => e.shot),
        300,
      );
      filtered.entries.forEach((e, i) => (e.shot = data?.[i]?.signedUrl || ""));
    }
    return reply({ s: filtered, id: me.id, result, notice });
  } catch (e) {
    return reply({
      error: e instanceof Error ? e.message : "Unable to process request.",
    });
  }
});

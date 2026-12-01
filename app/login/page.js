"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, authEmail } from "@/lib/supabase";
import { withTimeout } from "@/lib/util";
export default function Login() {
  const r = useRouter();
  const [u, setU] = useState(""), [p, setP] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const id = u.trim();
      const email = id.includes("@") ? id.toLowerCase() : authEmail(id);
      const { data, error } = await withTimeout(supabase.auth.signInWithPassword({ email, password: p }));
      if (error || !data?.user) throw new Error(/fetch|network/i.test(error?.message || "") ? "Network problem. Please try again." : "Wrong email or password.");
      const uid = data.user.id;
      const [a, v] = await withTimeout(Promise.all([
        supabase.from("admins").select("user_id").eq("user_id", uid).maybeSingle(),
        supabase.from("vendors").select("id").eq("id", uid).maybeSingle(),
      ]));
      r.push(a.data ? "/admin" : v.data ? "/vendor" : "/");
      r.refresh();
    } catch (er) { setErr(er.message || "Login failed. Please try again."); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-1 text-2xl font-extrabold">Login</h1>
      <p className="mb-4 text-sm text-gray-600">For vendors, customers and admin.</p>
      <form onSubmit={submit} className="space-y-3">
        <input required className="input" autoComplete="username" placeholder="Email address" value={u} onChange={(e) => setU(e.target.value)} />
        <p className="-mt-2 text-xs text-gray-500">Older vendor accounts can use their WhatsApp number here.</p>
        <input required type="password" className="input" autoComplete="current-password" placeholder="Password" value={p} onChange={(e) => setP(e.target.value)} />
        {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="btn-green w-full">{busy ? "Logging in..." : "Log in"}</button>
      </form>
      <p className="mt-4 text-center text-sm">New here? <Link href="/join" className="font-semibold text-vch-green underline">Join VCH</Link></p>
    </div>
  );
}

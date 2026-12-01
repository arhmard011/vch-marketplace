"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { withTimeout } from "@/lib/util";
import { getRole, homeFor } from "@/lib/roles";
export default function Account() {
  const r = useRouter(); const [me, setMe] = useState(null), [pw, setPw] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    try { const { data: { session } } = await supabase.auth.getSession(); if (!session) return r.replace("/login"); setMe({ email: session.user.email, role: await getRole(session.user.id) }); }
    catch { setMsg("Could not load your account."); }
  })(); }, [r]);
  async function change(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const { error } = await withTimeout(supabase.auth.updateUser({ password: pw }));
      if (error) throw error;
      try { await supabase.auth.signOut({ scope: "others" }); } catch {}
      setMsg("Password changed. All other devices were logged out."); setPw("");
    } catch (er) { setMsg(er.message || "Could not change password."); } finally { setBusy(false); }
  }
  if (!me) return <p className="py-10 text-center">{msg || "Loading..."}</p>;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">My Account</h1>
      <p className="mt-1 text-gray-600">{me.email} · <span className="capitalize">{me.role}</span></p>
      <Link href={homeFor(me.role)} className="btn-green mt-4 w-full">Go to my dashboard</Link>
      <form onSubmit={change} className="mt-6 space-y-3"><h2 className="font-bold">Change password</h2>
        <input required type="password" minLength={8} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" title="8+ characters with a letter and a number" className="input" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button disabled={busy} className="btn-green w-full">{busy ? "Saving..." : "Change password"}</button></form>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
    </div>
  );
}

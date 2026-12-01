"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, waNumber } from "@/lib/supabase";
import { withTimeout, DISPOSABLE } from "@/lib/util";
export default function CustomerJoin() {
  const r = useRouter();
  const [f, setF] = useState({ full_name: "", email: "", whatsapp: "", password: "" });
  const [msg, setMsg] = useState(""), [done, setDone] = useState(false), [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setLoading(true); setMsg("");
    try {
      const email = f.email.trim().toLowerCase(), num = waNumber(f.whatsapp);
      if (DISPOSABLE.some((d) => email.includes(d))) throw new Error("Temporary email addresses are not allowed.");
      if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      const { data, error } = await withTimeout(supabase.auth.signUp({ email, password: f.password }));
      if (error || !data?.user) throw new Error(error?.message || "Could not create account. The email may already be registered.");
      if (data.session) {
        const { error: e2 } = await withTimeout(supabase.from("customers").insert({ id: data.user.id, full_name: f.full_name.trim(), email, whatsapp: num }));
        if (e2) throw new Error("Account created but your profile was not saved: " + e2.message);
        try { await supabase.auth.signOut(); } catch {}
      }
      setDone(true);
      setTimeout(() => r.push("/login"), 2500);
    } catch (err) { setMsg(err.message || "Something went wrong. Please try again."); }
    finally { setLoading(false); }
  }
  if (done) return <div className="mx-auto max-w-md rounded-2xl bg-vch-cream p-6 text-center"><h1 className="text-xl font-extrabold">✔ Account created</h1><p className="mt-2">Taking you to login...</p><Link href="/login" className="btn-green mt-3 w-full">Go to Login</Link></div>;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Join as a Customer</h1>
      <p className="mb-4 text-gray-600">Free and optional. You can always buy without an account.</p>
      <form onSubmit={submit} className="space-y-3">
        <input required minLength={2} maxLength={60} className="input" placeholder="Full name" value={f.full_name} onChange={set("full_name")} />
        <input required type="email" maxLength={100} className="input" placeholder="Email address" value={f.email} onChange={set("email")} />
        <input required inputMode="tel" className="input" placeholder="WhatsApp number (0803...)" value={f.whatsapp} onChange={set("whatsapp")} />
        <input required type="password" minLength={8} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" title="8+ characters with a letter and a number" className="input" placeholder="Password (8+, letter and number)" value={f.password} onChange={set("password")} />
        {msg && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{msg}</p>}
        <button disabled={loading} className="btn-green w-full">{loading ? "Creating account..." : "Create free account"}</button>
      </form>
    </div>
  );
}

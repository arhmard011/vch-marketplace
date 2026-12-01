"use client";
import { useState } from "react";
import { supabase, waNumber } from "@/lib/supabase";
const DIS = ["mailinator", "tempmail", "10minutemail", "guerrillamail", "yopmail", "trashmail"];
export default function CustomerJoin() {
  const [f, setF] = useState({ full_name: "", email: "", whatsapp: "", password: "" });
  const [msg, setMsg] = useState(""), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    const email = f.email.trim().toLowerCase(), num = waNumber(f.whatsapp);
    if (DIS.some((d) => email.includes(d))) { setMsg("Temporary email addresses are not allowed."); setBusy(false); return; }
    if (!/^\d{10,15}$/.test(num)) { setMsg("Enter a valid WhatsApp number."); setBusy(false); return; }
    const { data, error } = await supabase.auth.signUp({ email, password: f.password });
    if (error || !data.user) { setMsg(error?.message || "Could not create account. The email may already be registered."); setBusy(false); return; }
    const { error: e2 } = await supabase.from("customers").insert({ id: data.user.id, full_name: f.full_name.trim(), email, whatsapp: num });
    setBusy(false);
    if (e2) setMsg("Account created, but your profile was not saved. Please verify your email, then log in."); else setOk(true);
  }
  if (ok) return <div className="mx-auto max-w-md rounded-2xl bg-vch-cream p-6 text-center"><h1 className="text-xl font-extrabold">✔ Account created</h1><p className="mt-2">You can now browse and buy. Remember: you can also buy without logging in. Keep your Order Code to track orders.</p></div>;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Join as a Customer</h1>
      <p className="mb-4 text-gray-600">Free and optional. You can always buy without an account.</p>
      <form onSubmit={submit} className="space-y-3">
        <input required minLength={2} maxLength={60} className="input" placeholder="Full name" value={f.full_name} onChange={set("full_name")} />
        <input required type="email" maxLength={100} className="input" placeholder="Email address" value={f.email} onChange={set("email")} />
        <input required inputMode="tel" className="input" placeholder="WhatsApp number (0803...)" value={f.whatsapp} onChange={set("whatsapp")} />
        <input required type="password" minLength={8} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" title="8+ characters with a letter and a number" className="input" placeholder="Password (8+, letter and number)" value={f.password} onChange={set("password")} />
        <button disabled={busy} className="btn-green w-full">{busy ? "Please wait..." : "Create free account"}</button>
      </form>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
    </div>
  );
}

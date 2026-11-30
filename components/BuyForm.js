"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
export default function BuyForm({ productId }) {
  const r = useRouter();
  const [open, setOpen] = useState(false), [n, setN] = useState(""), [w, setW] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("create_order", { p_product: productId, p_name: n, p_phone: w });
    setBusy(false);
    if (error || !data) { setErr("Check your name and WhatsApp number (e.g. 08012345678)."); return; }
    localStorage.setItem("vch_" + data, w);
    r.push("/track/" + data);
  }
  if (!open) return <button onClick={() => setOpen(true)} className="btn-green mt-4 w-full !py-4 text-lg">Buy / Chat Vendor</button>;
  return (
    <form onSubmit={go} className="mt-4 space-y-3 rounded-2xl bg-vch-cream p-4">
      <p className="text-sm font-semibold">No account needed. Just your name and WhatsApp number.</p>
      <input required minLength={2} maxLength={60} className="input" placeholder="Your name" value={n} onChange={(e) => setN(e.target.value)} />
      <input required inputMode="tel" className="input" placeholder="WhatsApp number (08012345678)" value={w} onChange={(e) => setW(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="btn-green w-full">{busy ? "Opening chat..." : "Open chat"}</button>
    </form>
  );
}

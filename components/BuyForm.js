"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { withTimeout } from "@/lib/util";
export default function BuyForm({ productId }) {
  const r = useRouter();
  const [open, setOpen] = useState(false), [n, setN] = useState(""), [w, setW] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [saved, setSaved] = useState(null);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("vch_p_" + productId) || "null"); if (s) setSaved(s); } catch {}
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) { const { data: c } = await supabase.from("customers").select("full_name,whatsapp").eq("id", session.user.id).maybeSingle(); if (c) { setN(c.full_name); setW(c.whatsapp); } }
      } catch {}
    })();
  }, [productId]);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const { data, error } = await withTimeout(supabase.rpc("create_order", { p_product: productId, p_name: n, p_phone: w }));
      if (error || !data) throw new Error("Check your name and WhatsApp number (e.g. 08012345678).");
      localStorage.setItem("vch_" + data, w);
      localStorage.setItem("vch_p_" + productId, JSON.stringify({ code: data, phone: w }));
      r.push("/track/" + data);
    } catch (er) { setErr(er.message || "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }
  if (saved && !open) return (
    <div className="mt-4 space-y-2">
      <Link href={`/track/${saved.code}`} onClick={() => localStorage.setItem("vch_" + saved.code, saved.phone)} className="btn-green w-full !py-4 text-lg">Continue your chat · {saved.code}</Link>
      <button onClick={() => setOpen(true)} className="w-full text-center text-sm text-gray-500 underline">Use a different name or number</button>
    </div>);
  if (!open && !saved) return <button onClick={() => setOpen(true)} className="btn-green mt-4 w-full !py-4 text-lg">Buy / Chat Vendor</button>;
  return (
    <form onSubmit={go} className="mt-4 space-y-3 rounded-2xl bg-vch-cream p-4">
      <p className="text-sm font-semibold">No account needed. Just your name and WhatsApp number. If you chatted before with this number, your old chat opens.</p>
      <input required minLength={2} maxLength={60} className="input" placeholder="Your name" value={n} onChange={(e) => setN(e.target.value)} />
      <input required inputMode="tel" className="input" placeholder="WhatsApp number (08012345678)" value={w} onChange={(e) => setW(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="btn-green w-full">{busy ? "Opening chat..." : "Open chat"}</button>
    </form>
  );
}

"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase, naira } from "@/lib/supabase";
const STEPS = ["New Chat", "Receipt Uploaded", "Payment Confirmed", "Completed"];
const IDX = { new: 0, receipt: 1, confirmed: 2, completed: 3 };
export default function Track() {
  const [c, setC] = useState(""), [w, setW] = useState(""), [d, setD] = useState(undefined), [busy, setBusy] = useState(false);
  useEffect(() => { const q = new URLSearchParams(location.search).get("code"); if (q) setC(q.toUpperCase()); }, []);
  async function go(e) {
    e.preventDefault(); setBusy(true); setD(undefined);
    const code = c.trim().toUpperCase();
    const { data } = await supabase.rpc("get_order", { p_code: code, p_phone: w });
    setBusy(false);
    if (data) localStorage.setItem("vch_" + code, w);
    setD(data || null);
  }
  const st = d ? IDX[d.order.status] : 0;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Track your order</h1>
      <p className="mb-4 text-gray-600">Enter your Order Code (VCH-XXXX) and the WhatsApp number you used. No password needed.</p>
      <form onSubmit={go} className="space-y-3">
        <input required className="input" placeholder="Order code (VCH-XXXX)" value={c} onChange={(e) => setC(e.target.value)} />
        <input required inputMode="tel" className="input" placeholder="WhatsApp number" value={w} onChange={(e) => setW(e.target.value)} />
        <button disabled={busy} className="btn-green w-full">{busy ? "Checking..." : "Track order"}</button>
      </form>
      {d === null && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">No order found. Check your code and WhatsApp number and try again.</p>}
      {d && (
        <div className="mt-4 rounded-2xl border p-4">
          <p className="font-bold">{d.product?.name} {d.product && <span className="text-vch-green">· {naira(d.product.price)}</span>}</p>
          <p className="text-sm text-gray-600">Order {d.order.code} · {d.vendor.name}</p>
          <p className="mt-3 text-sm font-semibold">Status: <span className="rounded-full bg-green-100 px-3 py-1 text-green-800">{STEPS[st]}</span></p>
          <div className="mt-3 flex flex-wrap gap-1">{STEPS.map((s, i) => <span key={s} className={`rounded-full px-3 py-1 text-xs font-bold ${i <= st ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>{i + 1}. {s}</span>)}</div>
          <Link href={`/track/${d.order.code}`} className="btn-green mt-4 w-full">Open chat{st === 0 ? " and upload receipt" : ""}</Link>
        </div>
      )}
    </div>
  );
}

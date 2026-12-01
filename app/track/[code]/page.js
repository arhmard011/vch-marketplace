"use client";
import { SUPPORT_WHATSAPP, supportLink } from "@/lib/config";
import { useEffect, useState, useCallback } from "react";
import { supabase, waLink, naira } from "@/lib/supabase";
const STEPS = ["New Chat", "Receipt Uploaded", "Payment Confirmed", "Completed"];
const IDX = { new: 0, receipt: 1, confirmed: 2, completed: 3 };
export default function OrderChat({ params }) {
  const code = params.code.toUpperCase();
  const [phone, setPhone] = useState(null), [d, setD] = useState(undefined), [text, setText] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [stars, setStars] = useState(5), [cm, setCm] = useState("");
  const support = SUPPORT_WHATSAPP;
  useEffect(() => { setPhone(localStorage.getItem("vch_" + code) || ""); }, [code]);
  const load = useCallback(async () => {
    if (!phone) return;
    const { data } = await supabase.rpc("get_order", { p_code: code, p_phone: phone });
    setD(data);
  }, [phone, code]);
  useEffect(() => { load(); const t = setInterval(load, 6000); return () => clearInterval(t); }, [load]);

  async function send(e) {
    e.preventDefault(); if (!text.trim()) return;
    await supabase.rpc("send_buyer_message", { p_code: code, p_phone: phone, p_body: text }); setText(""); load();
  }
  async function upload(e) {
    const f = e.target.files[0]; if (!f) return; setErr("");
    if (!/\.(jpe?g|png|pdf)$/i.test(f.name) || !/^(image\/(jpeg|png)|application\/pdf)$/.test(f.type)) return setErr("Only JPG, PNG or PDF files are allowed.");
    if (f.size > 5 * 1024 * 1024) return setErr("File too big. Maximum is 5MB.");
    setBusy(true);
    const r = await fetch("/api/receipt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, phone, name: f.name }) });
    const j = await r.json();
    if (!r.ok) { setErr(j.error || "Upload failed"); setBusy(false); return; }
    const up = await supabase.storage.from("receipts").uploadToSignedUrl(j.path, j.token, f);
    if (up.error) { setErr("Upload failed. Try again."); setBusy(false); return; }
    await supabase.rpc("confirm_receipt", { p_code: code, p_phone: phone, p_path: j.path });
    setBusy(false); load();
  }
  async function review() { await supabase.rpc("add_review", { p_code: code, p_phone: phone, p_stars: stars, p_comment: cm }); load(); }

  if (phone === null) return <p className="py-10 text-center">Loading...</p>;
  if (!phone) return (
    <form onSubmit={(e) => { e.preventDefault(); const w = e.target.w.value; localStorage.setItem("vch_" + code, w); setPhone(w); }} className="mx-auto max-w-sm space-y-3">
      <h1 className="text-xl font-extrabold">Order {code}</h1><p className="text-gray-600">Enter the WhatsApp number you used for this order.</p>
      <input name="w" required inputMode="tel" className="input" placeholder="WhatsApp number" /><button className="btn-green w-full">Open chat</button>
    </form>);
  if (d === undefined) return <p className="py-10 text-center">Loading your order...</p>;
  if (d === null) return <div className="mx-auto max-w-sm rounded-2xl bg-red-50 p-4 text-center text-red-700">Order not found. Check your code and number.<button className="btn-green mt-3 w-full" onClick={() => { localStorage.removeItem("vch_" + code); setPhone(""); }}>Try again</button></div>;

  const st = IDX[d.order.status], hasB = d.messages.some((m) => m.sender === "buyer"), v = d.vendor;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-vch-green p-3 text-white"><span className="text-sm">Your tracking code</span><span className="flex items-center gap-2"><b className="text-xl tracking-wider">{code}</b><button onClick={() => navigator.clipboard?.writeText(code)} className="rounded-lg bg-white/20 px-2 py-1 text-xs">Copy</button></span></div>
      <div className="rounded-2xl bg-vch-cream p-4">
        <p className="font-bold">{d.product?.name} · {d.product && naira(d.product.price)}</p>
        <p className="text-sm text-gray-600">Order code <b>{code}</b> · {v.name} <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">✔ Verified</span></p>
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
          <div><b>Vendor WhatsApp</b><br />{v.whatsapp}<br />
            {hasB ? <a className="btn-wa mt-1 !py-2 text-sm" target="_blank" href={waLink(v.whatsapp, `Hello ${v.name}, continuing order ${code} from VCH.`)}>Continue on WhatsApp</a>
              : <span className="text-xs text-gray-500">🔒 Send your first message below to unlock WhatsApp</span>}</div>
          <div><b>Vendor bank details</b><br />{v.bank_name ? <>{v.bank_account_name}<br />{v.bank_name} · {v.bank_number}</> : <span className="text-gray-500">Vendor has not added bank details yet. Ask in the chat.</span>}</div>
        </div>
      </div>
      <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm"><b>How it works:</b> 1) Chat with the vendor here first. 2) Pay by bank transfer. 3) Upload your receipt here (required). 4) Need more talk? Continue on WhatsApp.</p>
      <div className="my-3 flex flex-wrap gap-1">{STEPS.map((s, i) => <span key={s} className={`rounded-full px-3 py-1 text-xs font-bold ${i <= st ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>{i + 1}. {s}</span>)}</div>
      <div className="flex max-h-80 min-h-[120px] flex-col gap-2 overflow-auto rounded-2xl border p-3">
        {d.messages.map((m, i) => <div key={i} className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${m.sender === "buyer" ? "self-end bg-green-100" : m.sender === "system" ? "self-center text-xs text-gray-500" : "bg-gray-100"}`}>{m.body}</div>)}
      </div>
      <form onSubmit={send} className="mt-2 flex gap-2"><input className="input" maxLength={1000} placeholder="Type a message..." value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-green">Send</button></form>
      {d.order.status === "new" && (
        <div className="mt-3 rounded-2xl border p-3"><b>Upload payment receipt</b><p className="text-xs text-gray-500">After paying by transfer. JPG, PNG or PDF, max 5MB. Private: only you, the vendor and admin can see it.</p>
          <input type="file" accept=".jpg,.jpeg,.png,.pdf" disabled={busy} onChange={upload} className="input mt-2" />{busy && <p className="text-sm">Uploading...</p>}</div>)}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      {d.order.status === "completed" && !d.reviewed && (
        <div className="mt-3 rounded-2xl border p-3"><b>Rate this vendor</b>
          <select className="input my-2" value={stars} onChange={(e) => setStars(+e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select>
          <textarea className="input" rows={2} maxLength={300} placeholder="Your review (optional)" value={cm} onChange={(e) => setCm(e.target.value)} /><button onClick={review} className="btn-green mt-2 w-full">Post review</button></div>)}
      <p className="mt-4 text-center text-sm text-gray-500">Need help? <a className="underline" target="_blank" rel="noopener noreferrer" href={supportLink("Hi VCH Support, I need help.")}>WhatsApp support</a> · <a className="underline" href="mailto:earningsupdate@gmail.com">earningsupdate@gmail.com</a></p>
    </div>
  );
}

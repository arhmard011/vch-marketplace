"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase, waLink } from "@/lib/supabase";
const ST = { new: "New Chat", receipt: "Receipt Uploaded", confirmed: "Payment Confirmed", completed: "Completed" };
export default function Orders({ vendor }) {
  const [list, setList] = useState([]), [sel, setSel] = useState(null), [msgs, setMsgs] = useState([]), [text, setText] = useState(""), [rurl, setRurl] = useState(""), [note, setNote] = useState("");
  const [bank, setBank] = useState({ bank_account_name: "", bank_name: "", bank_number: "" });
  const load = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*, products(name)").order("created_at", { ascending: false });
    setList(data || []);
  }, []);
  useEffect(() => {
    load(); const t = setInterval(load, 8000);
    supabase.from("vendor_private").select("bank_account_name,bank_name,bank_number").eq("vendor_id", vendor.id).maybeSingle().then(({ data }) => data && setBank({ bank_account_name: data.bank_account_name || "", bank_name: data.bank_name || "", bank_number: data.bank_number || "" }));
    return () => clearInterval(t);
  }, [load, vendor.id]);
  const cur = list.find((o) => o.id === sel);
  useEffect(() => {
    if (!cur) return;
    const f = async () => { const { data } = await supabase.from("messages").select("*").eq("order_id", cur.id).order("created_at"); setMsgs(data || []); };
    f(); const t = setInterval(f, 6000);
    setRurl(""); if (cur.receipt_path) supabase.storage.from("receipts").createSignedUrl(cur.receipt_path, 3600).then(({ data }) => setRurl(data?.signedUrl || ""));
    return () => clearInterval(t);
  }, [sel, cur?.receipt_path]);
  async function say(body) { await supabase.from("messages").insert({ order_id: cur.id, sender: "vendor", body }); setSel(cur.id); const { data } = await supabase.from("messages").select("*").eq("order_id", cur.id).order("created_at"); setMsgs(data || []); }
  async function act(status, label, clear) {
    const { error } = await supabase.from("orders").update(clear ? { status, receipt_path: null } : { status }).eq("id", cur.id);
    if (error) return setNote(error.message);
    await say(label); load();
  }
  async function saveBank(e) {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(bank.bank_number)) return setNote("Account number must be 10 digits.");
    const { error } = await supabase.from("vendor_private").upsert({ vendor_id: vendor.id, ...bank });
    setNote(error ? "Could not save bank details." : "Bank details saved. Buyers now see them in every chat.");
  }
  return (
    <div className="mt-4">
      <form onSubmit={saveBank} className="mb-4 grid gap-2 rounded-2xl bg-vch-cream p-3 md:grid-cols-4">
        <input required className="input" placeholder="Account name" value={bank.bank_account_name} onChange={(e) => setBank({ ...bank, bank_account_name: e.target.value })} />
        <input required className="input" placeholder="Bank (e.g. GTBank)" value={bank.bank_name} onChange={(e) => setBank({ ...bank, bank_name: e.target.value })} />
        <input required maxLength={10} inputMode="numeric" className="input" placeholder="Account number" value={bank.bank_number} onChange={(e) => setBank({ ...bank, bank_number: e.target.value })} />
        <button className="btn-green">Save bank details</button>
      </form>
      {note && <p className="mb-3 rounded-xl bg-vch-cream p-3 text-sm">{note}</p>}
      {!cur ? (
        <div className="space-y-2">
          {!list.length && <p className="py-6 text-center text-gray-500">No buyer chats yet.</p>}
          {list.map((o) => (
            <button key={o.id} onClick={() => setSel(o.id)} className="flex w-full items-center justify-between rounded-2xl border p-3 text-left">
              <span><b>{o.code} · {o.products?.name}</b><br /><span className="text-sm text-gray-500">{o.buyer_name}</span></span>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{ST[o.status]}</span>
            </button>))}
        </div>
      ) : (
        <div>
          <button onClick={() => setSel(null)} className="text-sm text-gray-500">← All chats</button>
          <div className="my-2 rounded-2xl bg-vch-cream p-3 text-sm"><b>{cur.code} · {cur.products?.name}</b><br />Buyer: {cur.buyer_name} · {cur.buyer_whatsapp}<br />
            <a className="btn-wa mt-1 !py-2 text-sm" target="_blank" href={waLink(cur.buyer_whatsapp, `Hello ${cur.buyer_name}, this is ${vendor.business_name} about order ${cur.code}`)}>Chat buyer on WhatsApp</a>
            <p className="mt-2 font-semibold">Status: {ST[cur.status]}</p>
            {rurl && <a href={rurl} target="_blank" className="mt-1 inline-block text-blue-700 underline">View receipt (link lasts 1 hour)</a>}</div>
          <div className="flex max-h-72 min-h-[100px] flex-col gap-2 overflow-auto rounded-2xl border p-3">
            {msgs.map((m) => <div key={m.id} className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${m.sender === "vendor" ? "self-end bg-green-100" : m.sender === "system" ? "self-center text-xs text-gray-500" : "bg-gray-100"}`}>{m.body}</div>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { say(text.trim()); setText(""); } }} className="mt-2 flex gap-2"><input className="input" maxLength={1000} placeholder="Reply to buyer..." value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-green">Send</button></form>
          <div className="mt-3 flex flex-wrap gap-2">
            {cur.status === "receipt" && <><button onClick={() => act("confirmed", "✔ Payment confirmed by vendor")} className="btn-green">Confirm Payment Received</button><button onClick={() => act("new", "✖ Receipt rejected. Please upload a clear receipt.", true)} className="btn bg-red-50 text-red-600">Reject Receipt</button></>}
            {cur.status === "confirmed" && <button onClick={() => act("completed", "📦 Completed (delivered / picked up)")} className="btn-green w-full">Mark Completed (Delivered / Picked Up)</button>}
            {cur.status === "new" && <p className="text-sm text-gray-500">Waiting for the buyer's receipt. You cannot complete an order without one.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

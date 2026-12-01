"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, waLink } from "@/lib/supabase";
import { ADMIN_EMAIL } from "@/lib/config";
import { withTimeout } from "@/lib/util";
const COLOR = { pending: "bg-yellow-100 text-yellow-800", verified: "bg-green-100 text-green-800", rejected: "bg-red-100 text-red-700" };
export default function Admin() {
  const r = useRouter();
  const [ok, setOk] = useState(false), [tab, setTab] = useState("overview"), [users, setUsers] = useState([]), [vendors, setVendors] = useState([]), [orders, setOrders] = useState([]);
  const [docs, setDocs] = useState({}), [chk, setChk] = useState({}), [reason, setReason] = useState({}), [msg, setMsg] = useState(""), [q, setQ] = useState(""), [vf, setVf] = useState("pending");
  const load = useCallback(async () => {
    try {
      const [u, v, o] = await withTimeout(Promise.all([
        supabase.rpc("admin_list_users"),
        supabase.from("vendors").select("*").order("created_at", { ascending: false }),
        supabase.from("orders").select("id,code,status,buyer_name,buyer_whatsapp,created_at,products(name),vendors(business_name)").order("created_at", { ascending: false }).limit(300),
      ]));
      if (u.error) setMsg("Users list failed: " + u.error.message);
      setUsers(u.data || []); setVendors(v.data || []); setOrders(o.data || []);
    } catch (e) { setMsg(e.message); }
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || session.user.email?.toLowerCase() !== ADMIN_EMAIL) return r.replace("/");
        const { data: a } = await supabase.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
        if (!a) return r.replace("/");
        setOk(true); load();
      } catch { r.replace("/"); }
    })();
  }, [load, r]);
  async function review(v) {
    try {
      const { data: vp } = await supabase.from("vendor_private").select("*").eq("vendor_id", v.id).maybeSingle();
      const sign = async (b, p) => (p ? (await supabase.storage.from(b).createSignedUrl(p, 120)).data?.signedUrl : null);
      setDocs({ ...docs, [v.id]: { email: vp?.email, pp: await sign("passports", vp?.passport_path), nin: await sign("nin", vp?.nin_path) } });
    } catch (e) { setMsg("Could not open documents: " + e.message); }
  }
  async function decide(v, status) {
    try {
      if (status === "rejected" && !(reason[v.id] || "").trim()) return setMsg("Write a reason for the vendor first.");
      const upd = status === "verified" ? { status, verified_at: new Date().toISOString(), reject_reason: null } : status === "pending" ? { status } : { status, reject_reason: reason[v.id].trim() };
      const { error } = await withTimeout(supabase.from("vendors").update(upd).eq("id", v.id));
      if (error) throw error;
      setMsg(`${v.business_name} is now ${status}.`); load();
    } catch (e) { setMsg("Failed: " + e.message); }
  }
  if (!ok) return <p className="py-10 text-center">Checking admin access...</p>;
  const cnt = (s) => vendors.filter((v) => v.status === s).length;
  const vl = vendors.filter((v) => vf === "all" || v.status === vf);
  const ol = orders.filter((o) => (o.code + " " + o.buyer_name + " " + (o.vendors?.business_name || "")).toLowerCase().includes(q.toLowerCase()));
  const Doc = ({ label, url }) => url ? <div><a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-700 underline">Open {label}</a><img src={url} alt="" onError={(e) => (e.currentTarget.style.display = "none")} className="mt-1 max-h-48 rounded-lg border" /></div> : <p className="text-sm text-red-600">{label}: not uploaded</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-extrabold">Super Admin</h1><Link href="/admin/manage" className="text-sm font-semibold text-vch-green underline">Complaints, products and settings →</Link></div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{["overview", "vendors", "conversations", "users"].map((t) => <button key={t} onClick={() => { setTab(t); setMsg(""); }} className={`btn shrink-0 !py-2 capitalize ${tab === t ? "bg-vch-green text-white" : "bg-gray-100"}`}>{t}{t === "vendors" && cnt("pending") ? ` (${cnt("pending")} pending)` : ""}</button>)}</div>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
      {tab === "overview" && <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{[["Total users", users.length], ["Vendors", vendors.length], ["Customers", users.filter((u) => u.role === "customer").length], ["Pending NIN approvals", cnt("pending")], ["Verified vendors", cnt("verified")], ["Rejected", cnt("rejected")], ["Conversations", orders.length], ["Completed orders", orders.filter((o) => o.status === "completed").length]].map(([l, n]) => <div key={l} className="rounded-2xl border bg-vch-cream p-4"><p className="text-3xl font-black text-vch-green">{n}</p><p className="text-sm text-gray-600">{l}</p></div>)}</div>}
      {tab === "vendors" && (
        <div className="mt-4">
          <select className="input" value={vf} onChange={(e) => setVf(e.target.value)}>{["pending", "verified", "rejected", "all"].map((s) => <option key={s}>{s}</option>)}</select>
          <div className="mt-3 space-y-3">
            {vl.map((v) => { const d = docs[v.id]; return (
              <div key={v.id} className="rounded-2xl border p-3">
                <div className="flex items-start justify-between gap-2"><div><b>{v.business_name}</b> <span className="text-sm text-gray-500">#{v.vch_id}</span><p className="text-sm text-gray-600">{v.owner_name} · {v.state} · {v.category}</p>
                  <a className="text-sm text-green-700 underline" target="_blank" rel="noopener noreferrer" href={waLink(v.whatsapp, `Hello ${v.owner_name}, this is VCH admin.`)}>{v.whatsapp}</a>
                  <p className="text-xs text-gray-500">{[["Facebook", v.facebook], ["Instagram", v.instagram], ["TikTok", v.tiktok]].filter(([, x]) => x).map(([n, x]) => <a key={n} href={x} target="_blank" rel="noopener noreferrer" className="mr-3 underline">{n}</a>)}</p>
                  {v.reject_reason && <p className="text-xs text-red-600">Reason: {v.reject_reason}</p>}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${COLOR[v.status]}`}>{v.status}</span></div>
                {!d && <button onClick={() => review(v)} className="btn bg-gray-100 mt-2 !py-1 text-sm">Review Passport + NIN slip</button>}
                {d && <div className="mt-2 grid gap-3 md:grid-cols-2"><Doc label="Passport" url={d.pp} /><Doc label="NIN slip" url={d.nin} /><p className="text-xs text-gray-500 md:col-span-2">Email: {d.email || "none"}</p></div>}
                <div className="mt-2 space-y-2">
                  {v.status !== "verified" && <label className="flex gap-2 text-sm"><input type="checkbox" checked={!!chk[v.id]} onChange={(e) => setChk({ ...chk, [v.id]: e.target.checked })} /> I checked: name on NIN slip = Passport = vendor name, photos match, social pages are real</label>}
                  <div className="flex flex-wrap gap-2">
                    {v.status !== "verified" && <button disabled={!chk[v.id]} onClick={() => decide(v, "verified")} className="btn-green !py-1 text-sm disabled:opacity-40">Approve (Verify)</button>}
                    {v.status === "pending" && <><input className="input !w-auto flex-1 !py-1 text-sm" placeholder="Reason if rejecting" value={reason[v.id] || ""} onChange={(e) => setReason({ ...reason, [v.id]: e.target.value })} /><button onClick={() => decide(v, "rejected")} className="btn bg-red-50 !py-1 text-sm text-red-600">Reject</button></>}
                    {v.status === "verified" && <button onClick={() => confirm("Remove verification? Products will be hidden.") && decide(v, "pending")} className="btn bg-red-50 !py-1 text-sm text-red-600">Remove verification</button>}
                  </div></div>
              </div>); })}
            {!vl.length && <p className="py-6 text-center text-gray-500">No vendors in this list.</p>}
          </div>
        </div>)}
      {tab === "conversations" && <div className="mt-4"><input className="input" placeholder="Search tracking code, buyer or vendor..." value={q} onChange={(e) => setQ(e.target.value)} /><div className="mt-3 space-y-2">{ol.map((o) => <div key={o.id} className="flex items-center justify-between rounded-2xl border p-3"><span><b>{o.code}</b> · {o.products?.name}<br /><span className="text-sm text-gray-500">{o.buyer_name} → {o.vendors?.business_name} · {new Date(o.created_at).toLocaleDateString("en-NG")}</span></span><span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{o.status}</span></div>)}{!ol.length && <p className="py-6 text-center text-gray-500">No conversations.</p>}</div></div>}
      {tab === "users" && <div className="mt-4 space-y-2">{users.map((u) => <div key={u.id} className="flex items-center justify-between rounded-2xl border p-3 text-sm"><span>{u.email}<br /><span className="text-xs text-gray-500">Joined {new Date(u.created_at).toLocaleDateString("en-NG")}</span></span><span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold capitalize">{u.role}</span></div>)}{!users.length && <p className="py-6 text-center text-gray-500">No users loaded.</p>}</div>}
    </div>
  );
}

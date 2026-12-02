"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, naira } from "@/lib/supabase";
import { getRole, homeFor, getSessionSafe } from "@/lib/roles";
import ProfileEdit from "@/components/ProfileEdit";
import { supportLink } from "@/lib/config";
const ST = { new: "New Chat", receipt: "Receipt Uploaded", confirmed: "Payment Confirmed", completed: "Completed" };
export default function CustomerDashboard() {
  const r = useRouter();
  const [me, setMe] = useState(null), [orders, setOrders] = useState(null), [tab, setTab] = useState("chats"), [err, setErr] = useState(""), [c, setC] = useState(""), [w, setW] = useState("");
  useEffect(() => { (async () => {
    try {
      const session = await getSessionSafe();
      if (!session) return r.replace("/login");
      const role = await getRole(session.user.id);
      if (role !== "customer") return r.replace(homeFor(role));
      const [p, o] = await Promise.all([
        supabase.from("customers").select("*").eq("id", session.user.id).maybeSingle(),
        supabase.from("orders").select("code,status,buyer_whatsapp,created_at,products(name,price),vendors(business_name)").order("created_at", { ascending: false }),
      ]);
      (o.data || []).forEach((x) => localStorage.setItem("vch_" + x.code, x.buyer_whatsapp));
      setMe(p.data || { full_name: session.user.email, email: session.user.email, whatsapp: "" }); setW(p.data?.whatsapp || ""); setOrders(o.data || []);
    } catch { setErr("Could not load your dashboard. Please refresh the page."); }
  })(); }, [r]);
  function track(e) { e.preventDefault(); const code = c.trim().toUpperCase(); localStorage.setItem("vch_" + code, w); r.push("/track/" + code); }
  if (err) return <p className="rounded-xl bg-red-50 p-4 text-red-700">{err}</p>;
  if (!orders) return <p className="py-10 text-center">Loading your dashboard...</p>;
  const list = tab === "orders" ? orders.filter((o) => o.status === "confirmed" || o.status === "completed") : orders;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">My Dashboard</h1>
      <p className="text-gray-600">{me.full_name} · {me.email}</p>
      <div className="mt-4 flex gap-2 overflow-x-auto">{[["chats", "My Chats"], ["orders", "My Orders"], ["track", "Track Order"], ["profile", "Edit Profile"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`btn shrink-0 !py-2 ${tab === k ? "bg-vch-green text-white" : "bg-gray-100"}`}>{l}</button>)}</div>
      {tab === "profile" ? <ProfileEdit me={me} /> : tab !== "track" ? (
        <div className="mt-4 space-y-2">
          {!list.length && <p className="rounded-xl bg-vch-cream p-5 text-center">{tab === "chats" ? "No chats yet. Open a product and tap Buy / Chat Vendor while logged in." : "No paid or completed orders yet."}</p>}
          {list.map((o) => (
            <Link key={o.code} href={`/track/${o.code}`} className="flex items-center justify-between rounded-2xl border p-3">
              <span><b>{o.code}</b> · {o.products?.name}<br /><span className="text-sm text-gray-500">{o.vendors?.business_name} {o.products && "· " + naira(o.products.price)}</span></span>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{ST[o.status]}</span>
            </Link>))}
        </div>
      ) : (
        <form onSubmit={track} className="mt-4 space-y-3">
          <input required className="input" placeholder="Tracking code (VCH-12345)" value={c} onChange={(e) => setC(e.target.value)} />
          <input required inputMode="tel" className="input" placeholder="WhatsApp number used for the order" value={w} onChange={(e) => setW(e.target.value)} />
          <button className="btn-green w-full">Track order</button>
        </form>)}
      <a href={supportLink("Hi VCH Support, I need help with my account.")} target="_blank" rel="noopener noreferrer" className="btn-wa mt-6 w-full">Contact support on WhatsApp</a>
    </div>
  );
}

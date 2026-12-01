"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, naira } from "@/lib/supabase";
import { getRole } from "@/lib/roles";
import { supportLink } from "@/lib/config";
const ST = { new: "New Chat", receipt: "Receipt Uploaded", confirmed: "Payment Confirmed", completed: "Completed" };
export default function Account() {
  const r = useRouter();
  const [me, setMe] = useState(null), [orders, setOrders] = useState(null), [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return r.replace("/login");
        const role = await getRole(session.user.id);
        if (role === "admin") return r.replace("/admin");
        if (role === "vendor") return r.replace("/vendor");
        const [c, o] = await Promise.all([
          supabase.from("customers").select("*").eq("id", session.user.id).maybeSingle(),
          supabase.from("orders").select("code,status,buyer_whatsapp,created_at,products(name,price),vendors(business_name)").order("created_at", { ascending: false }),
        ]);
        (o.data || []).forEach((x) => localStorage.setItem("vch_" + x.code, x.buyer_whatsapp));
        setMe(c.data || { full_name: session.user.email, email: session.user.email }); setOrders(o.data || []);
      } catch (e) { setErr("Could not load your account. Please refresh."); }
    })();
  }, [r]);
  if (err) return <p className="rounded-xl bg-red-50 p-4 text-red-700">{err}</p>;
  if (!orders) return <p className="py-10 text-center">Loading your account...</p>;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">My Account</h1>
      <p className="text-gray-600">{me.full_name} · {me.email}</p>
      <h2 className="mb-2 mt-5 text-lg font-bold">My Chats / Orders</h2>
      {!orders.length && <p className="rounded-xl bg-vch-cream p-5 text-center">No chats yet. Open a product and tap Buy / Chat Vendor while logged in, and it will be saved here.</p>}
      <div className="space-y-2">
        {orders.map((o) => (
          <Link key={o.code} href={`/track/${o.code}`} className="flex items-center justify-between rounded-2xl border p-3">
            <span><b>{o.code}</b> · {o.products?.name}<br /><span className="text-sm text-gray-500">{o.vendors?.business_name} {o.products && "· " + naira(o.products.price)}</span></span>
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{ST[o.status]}</span>
          </Link>))}
      </div>
      <a href={supportLink("Hi VCH Support, I need help with my account.")} target="_blank" rel="noopener noreferrer" className="btn-wa mt-6 w-full">Contact support on WhatsApp</a>
    </div>
  );
}

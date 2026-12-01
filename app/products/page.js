import Link from "next/link";
import { supabase, naira } from "@/lib/supabase";
export const dynamic = "force-dynamic";
const PR = [["", "Any price"], ["0-4999", "Under ₦5,000"], ["5000-15000", "₦5,000 – ₦15,000"], ["15000-30000", "₦15,000 – ₦30,000"], ["30000-99999999", "Above ₦30,000"]];
export default async function Products({ searchParams }) {
  const { q = "", state = "", category = "", price = "" } = searchParams;
  const [{ data: states }, { data: cats }] = await Promise.all([supabase.from("states").select("name").order("name"), supabase.from("categories").select("name").order("name")]);
  let query = supabase.from("products").select("*, vendors!inner(business_name,slug,state,status)").eq("vendors.status", "verified").order("created_at", { ascending: false }).limit(60);
  if (q) query = query.ilike("name", `%${q.replace(/[%,()]/g, "")}%`);
  if (state) query = query.eq("vendors.state", state);
  if (category) query = query.eq("category", category);
  if (price) { const [a, b] = price.split("-").map(Number); if (a >= 0 && b > 0) query = query.gte("price", a).lte("price", b); }
  const { data: products } = await query;
  const chip = (c) => `/products?${new URLSearchParams(Object.fromEntries(Object.entries({ q, state, price, category: c }).filter(([, v]) => v)))}`;
  return (
    <>
      <h1 className="text-2xl font-extrabold">All Products</h1>
      <p className="text-gray-600">Products from verified VCH vendors. Tap one, then Buy / Chat Vendor.</p>
      <form className="mt-4 grid gap-2 md:grid-cols-4">
        <input name="q" defaultValue={q} placeholder="Search products..." className="input md:col-span-2" />
        <select name="state" defaultValue={state} className="input"><option value="">All states</option>{states?.map((s) => <option key={s.name}>{s.name}</option>)}</select>
        <select name="price" defaultValue={price} className="input">{PR.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input type="hidden" name="category" value={category} />
        <button className="btn-green md:col-span-4">Search</button>
      </form>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {["", ...(cats || []).map((c) => c.name)].map((c) => <Link key={c || "all"} href={chip(c)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === c ? "bg-vch-green text-white" : "bg-gray-100"}`}>{c || "All"}</Link>)}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {products?.map((p) => (
          <Link key={p.id} href={`/product/${p.id}`} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <div className="aspect-square bg-gray-100">{p.image_url && <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />}</div>
            <div className="p-3"><p className="truncate font-semibold">{p.name}</p><p className="font-bold text-vch-green">{naira(p.price)}</p>
              <p className="truncate text-xs text-gray-500">{p.vendors.business_name} · {p.vendors.state}</p>
              <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">✔ Verified</span></div>
          </Link>))}
      </div>
      {!products?.length && <p className="mt-6 rounded-xl bg-vch-cream p-6 text-center">No products found. Try another filter.</p>}
    </>
  );
}

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ShopCard from "@/components/ShopCard";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }) {
  const { q = "", state = "", category = "" } = searchParams;
  const [{ data: states }, { data: cats }] = await Promise.all([supabase.from("states").select("name").order("name"), supabase.from("categories").select("name").order("name")]);
  let query = supabase.from("vendors").select("*").eq("status", "verified").order("vch_id");
  if (q) { const s = q.replace(/[%,()]/g, ""); query = query.or(`business_name.ilike.%${s}%,category.ilike.%${s}%`); }
  if (state) query = query.eq("state", state);
  if (category) query = query.eq("category", category);
  const { data: vendors } = await query;
  const chip = (c) => `/?${new URLSearchParams(Object.fromEntries(Object.entries({ q, state, category: c }).filter(([, v]) => v)))}`;
  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-vch-green to-vch-dark p-6 text-center text-white md:p-10">
        <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">Together We Promote,<br />Together We Grow,<br /><span className="text-vch-gold">Together We Succeed.</span></h1>
        <p className="mx-auto mt-3 max-w-xl text-white/90">Verified Nigerian vendors. Chat first, pay by transfer, upload your receipt. No account needed to buy.</p>
        <form className="mx-auto mt-5 grid max-w-3xl gap-2 md:grid-cols-4">
          <input name="q" defaultValue={q} placeholder="Search shops..." className="input text-gray-900 md:col-span-2" />
          <select name="state" defaultValue={state} className="input text-gray-900"><option value="">All states</option>{states?.map((s) => <option key={s.name}>{s.name}</option>)}</select>
          <input type="hidden" name="category" value={category} />
          <button className="btn bg-vch-gold text-vch-dark">Search</button>
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/products" className="btn bg-white !py-2 text-vch-dark">Browse all products</Link>
          <Link href="/join" className="btn border border-white !py-2 text-white">Join VCH</Link>
        </div>
      </section>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {["", ...(cats || []).map((c) => c.name)].map((c) => <Link key={c || "all"} href={chip(c)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === c ? "bg-vch-green text-white" : "bg-gray-100"}`}>{c || "All"}</Link>)}
      </div>
      <h2 className="mb-3 mt-4 text-xl font-bold">Verified Shops</h2>
      {vendors?.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{vendors.map((v) => <ShopCard key={v.id} v={v} />)}</div>
        : <p className="rounded-xl bg-vch-cream p-6 text-center">No verified shop found. Try another state or category.</p>}
    </>
  );
}

import { supabase } from "@/lib/supabase";
import ShopCard from "@/components/ShopCard";
export const dynamic="force-dynamic";
export default async function Home({searchParams}){
  const {q="",state="",category=""}=searchParams;
  const [{data:states},{data:cats}]=await Promise.all([supabase.from("states").select("name").order("name"),supabase.from("categories").select("name").order("name")]);
  let query=supabase.from("vendors").select("*").eq("status","approved").order("vch_id");
  if(q){const s=q.replace(/[%,()]/g,"");query=query.or(`business_name.ilike.%${s}%,category.ilike.%${s}%`)}
  if(state)query=query.eq("state",state); if(category)query=query.eq("category",category);
  const {data:vendors}=await query;
  return(<>
    <section className="rounded-3xl bg-gradient-to-br from-vch-green to-vch-dark p-6 text-center text-white md:p-12">
      <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">Together We Promote,<br/>Together We Grow,<br/><span className="text-vch-gold">Together We Succeed.</span></h1>
      <p className="mx-auto mt-4 max-w-xl text-white/90">One market, 150+ trusted Nigerian vendors. Find what you need, then chat with the vendor on WhatsApp.</p>
      <form className="mx-auto mt-6 grid max-w-3xl gap-2 md:grid-cols-4">
        <input name="q" defaultValue={q} placeholder="Search henna, shop name..." className="input md:col-span-2 text-gray-900"/>
        <select name="state" defaultValue={state} className="input text-gray-900"><option value="">All states</option>{states?.map(s=><option key={s.name}>{s.name}</option>)}</select>
        <select name="category" defaultValue={category} className="input text-gray-900"><option value="">All categories</option>{cats?.map(s=><option key={s.name}>{s.name}</option>)}</select>
        <button className="btn bg-vch-gold text-vch-dark md:col-span-4">Search vendors</button>
      </form></section>
    <h2 className="mb-4 mt-8 text-xl font-bold">{vendors?.length||0} vendor shops</h2>
    {vendors?.length? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{vendors.map(v=><ShopCard key={v.id} v={v}/>)}</div>
    : <p className="rounded-xl bg-vch-cream p-6 text-center">No shop found. Try another state or category.</p>}
  </>)}

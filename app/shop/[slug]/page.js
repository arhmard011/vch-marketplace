import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase, waLink, naira } from "@/lib/supabase";
export const dynamic="force-dynamic";
export default async function Shop({params}){
  const {data:v}=await supabase.from("vendors").select("*").eq("slug",params.slug).eq("status","approved").single();
  if(!v)notFound();
  const {data:products}=await supabase.from("products").select("*").eq("vendor_id",v.id).order("created_at",{ascending:false});
  return(<>
    <div className="flex items-center gap-4 rounded-2xl bg-vch-cream p-4">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-white">{v.photo_url&&<img src={v.photo_url} alt="" className="h-full w-full object-cover"/>}</div>
      <div><h1 className="text-2xl font-extrabold">{v.business_name}</h1>
        <p className="text-sm text-gray-600">{v.state} · {v.category} · <b className="text-vch-green">VCH ID #{v.vch_id}</b> ✔ Verified</p>
        {v.bio&&<p className="mt-1 text-sm">{v.bio}</p>}</div></div>
    <a className="btn-wa mt-4 w-full md:w-auto" href={waLink(v.whatsapp,`Hello ${v.business_name}, I found your shop on VCH.`)}>Chat with this vendor</a>
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
      {products?.map(p=><Link key={p.id} href={`/product/${p.id}`} className="overflow-hidden rounded-2xl border">
        <div className="aspect-square bg-gray-100">{p.image_url&&<img src={p.image_url} alt={p.name} className="h-full w-full object-cover"/>}</div>
        <div className="p-3"><p className="truncate font-semibold">{p.name}</p><p className="font-bold text-vch-green">{naira(p.price)}</p></div></Link>)}
    </div>
    {!products?.length&&<p className="mt-6 text-center text-gray-500">This vendor has not added products yet.</p>}
  </>)}

import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase, naira } from "@/lib/supabase";
import BuyForm from "@/components/BuyForm";
export const dynamic = "force-dynamic";
export default async function Product({ params }) {
  const { data: p } = await supabase.from("products").select("*, vendors(*)").eq("id", params.id).single();
  if (!p || p.vendors?.status !== "approved") notFound();
  const v = p.vendors;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-2xl bg-gray-100">{p.image_url && <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />}</div>
      <div>
        <h1 className="text-2xl font-extrabold">{p.name}</h1>
        <p className="mt-1 text-3xl font-black text-vch-green">{naira(p.price)}</p>
        <p className="mt-3 whitespace-pre-line text-gray-700">{p.description}</p>
        <div className="mt-4 rounded-2xl bg-vch-cream p-4 text-sm">
          <p>Sold by <Link href={`/shop/${v.slug}`} className="font-bold text-vch-green underline">{v.business_name}</Link> <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">✔ Verified</span></p>
          <p>{v.state} · VCH ID #{v.vch_id}</p>
        </div>
        <BuyForm productId={p.id} />
        <p className="mt-2 text-center text-xs text-gray-500">No payment on this site. Chat here, pay by bank transfer, then upload your receipt in the chat.</p>
        <Link href="/complaint" className="mt-3 block text-center text-sm text-red-600 underline">Had a problem with this vendor? Report</Link>
      </div>
    </div>
  );
}

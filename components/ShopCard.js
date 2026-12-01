import Link from "next/link";
import { waLink } from "@/lib/supabase";
export default function ShopCard({ v }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      <Link href={`/shop/${v.slug}`}>
        <div className="aspect-square bg-vch-cream">
          {v.photo_url ? <img src={v.photo_url} alt={v.business_name} className="h-full w-full object-cover" />
            : <div className="flex h-full items-center justify-center text-4xl font-black text-vch-green/30">{v.business_name[0]}</div>}
        </div>
        <div className="p-3">
          <h3 className="truncate font-bold">{v.business_name}</h3>
          <p className="text-xs text-gray-500">{v.state} · {v.category}</p>
          <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">✔ Verified</span>
        </div>
      </Link>
      <div className="px-3 pb-3">
        <a className="btn-wa w-full !py-2 text-sm" target="_blank" href={waLink(v.whatsapp, `Hello ${v.business_name}, I saw your product on VCH Hub and I would like to order.`)}>WhatsApp</a>
      </div>
    </div>
  );
}

import Link from "next/link";
export const metadata={title:"About VCH"};
export default function About(){
  const steps=[["Browse","Search by state, category or shop name. Every vendor is verified with a VCH ID."],["Chat","Tap Order on WhatsApp. The vendor's number and your product are already filled in."],["Buy safely","Agree price and delivery with the vendor. There is no payment on this website."]];
  return(<div className="mx-auto max-w-2xl">
    <h1 className="text-3xl font-extrabold text-vch-green">About Vendors Connect Hub</h1>
    <p className="mt-3 text-gray-700">VCH is one trusted market for over 150 Nigerian online business owners. Instead of scrolling through thousands of WhatsApp messages, customers find verified vendors in one place, by state, category or name.</p>
    <p className="mt-3 text-gray-700">Every vendor has her own shop, her own login and her own VCH ID. If a vendor misbehaves, the admin can suspend her shop, so the market stays clean for everyone.</p>
    <h2 className="mt-8 text-xl font-bold">How it works</h2>
    <div className="mt-3 space-y-3">{steps.map(([t,d],i)=><div key={t} className="flex gap-3 rounded-2xl bg-vch-cream p-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-vch-green font-bold text-white">{i+1}</span><div><p className="font-bold">{t}</p><p className="text-sm text-gray-700">{d}</p></div></div>)}</div>
    <p className="mt-8 text-center font-bold text-vch-green">Together We Promote, Together We Grow, Together We Succeed.</p>
    <div className="mt-4 flex gap-2"><Link href="/join" className="btn-green flex-1">Join VCH</Link><Link href="/products" className="btn flex-1 border border-vch-green text-vch-green">Browse products</Link></div>
  </div>)}

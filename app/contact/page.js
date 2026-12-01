import { SUPPORT_WHATSAPP, supportLink } from "@/lib/config";
import Link from "next/link";
export const metadata={title:"Contact VCH"};
export default function Contact(){
  const a=SUPPORT_WHATSAPP;
  return(<div className="mx-auto max-w-md text-center">
    <h1 className="text-3xl font-extrabold text-vch-green">Contact us</h1>
    <p className="mt-2 text-gray-600">Questions about joining, or need help? Talk to VCH admin directly.</p>
    <a className="btn-wa mt-5 w-full !py-4 text-lg" target="_blank" rel="noopener noreferrer" href={supportLink("Hello VCH Admin, I need help.")}>Chat with VCH Admin</a>
    <div className="mt-6 space-y-3">
      <Link href="/complaint" className="block rounded-2xl border p-4 font-semibold">Report a problem with a vendor →</Link>
      <Link href="/join" className="block rounded-2xl border p-4 font-semibold">Join VCH as a vendor →</Link></div></div>)}

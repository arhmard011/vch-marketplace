"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import VendorJoin from "@/components/VendorJoin";
import CustomerJoin from "@/components/CustomerJoin";
import { supabase } from "@/lib/supabase";
import { getRole, homeFor } from "@/lib/roles";
export default function Join() {
  const r = useRouter(); const [t, setT] = useState(null), [checking, setChecking] = useState(true);
  useEffect(() => {
    (async () => {
      try { const { data: { session } } = await supabase.auth.getSession(); if (session) { r.replace(homeFor(await getRole(session.user.id))); return; } } catch {}
      setChecking(false);
    })();
  }, [r]);
  if (checking) return <p className="py-10 text-center">Loading...</p>;
  if (t) return <div><button onClick={() => setT(null)} className="mb-3 text-sm text-gray-500">← Back</button>{t === "vendor" ? <VendorJoin /> : <CustomerJoin />}</div>;
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-extrabold">Join VCH</h1>
      <p className="mb-4 text-gray-600">Choose how you want to use Vendors Connect Hub.</p>
      <button onClick={() => setT("customer")} className="mb-3 block w-full rounded-2xl border p-5 text-left shadow-sm"><span className="text-3xl">🛍️</span><b className="mt-1 block text-lg">Join as a Customer</b><span className="block text-sm text-gray-600">Free. Saves your chats and orders. You can also buy without an account.</span><span className="btn-green mt-3 w-full">Join as Customer</span></button>
      <button onClick={() => setT("vendor")} className="block w-full rounded-2xl border p-5 text-left shadow-sm"><span className="text-3xl">🏪</span><b className="mt-1 block text-lg">Join as a Vendor</b><span className="block text-sm text-gray-600">Open your own shop. Admin checks your Passport and NIN slip before you get the Verified badge.</span><span className="btn mt-3 w-full bg-vch-gold text-vch-dark">Join as Vendor</span></button>
    </div>
  );
}

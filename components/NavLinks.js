"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getRole } from "@/lib/roles";
export default function NavLinks() {
  const r = useRouter(); const [info, setInfo] = useState({ role: null, slug: null });
  useEffect(() => {
    async function check() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return setInfo({ role: null, slug: null });
        const role = await getRole(session.user.id); let slug = null;
        if (role === "vendor") { const { data } = await supabase.from("vendors").select("slug").eq("id", session.user.id).maybeSingle(); slug = data?.slug || null; }
        setInfo({ role, slug });
      } catch { setInfo({ role: null, slug: null }); }
    }
    check();
    const { data: l } = supabase.auth.onAuthStateChange(() => { setTimeout(check, 0); });
    return () => l.subscription.unsubscribe();
  }, []);
  async function out() { try { await supabase.auth.signOut(); } catch {} setInfo({ role: null, slug: null }); r.push("/"); r.refresh(); }
  const { role, slug } = info;
  return (
    <nav className="flex gap-4 overflow-x-auto whitespace-nowrap pb-2 text-sm font-medium">
      <Link href="/">Home</Link>
      {!role && <><Link href="/track">Track Order</Link><Link href="/join">Join</Link><Link href="/login">Login</Link></>}
      {role === "customer" && <><Link href="/dashboard" className="font-bold text-vch-gold">My Dashboard</Link><Link href="/track">Track My Order</Link></>}
      {role === "vendor" && <><Link href={slug ? `/shop/${slug}` : "/vendor/dashboard"}>My Shop</Link><Link href="/vendor/dashboard" className="font-bold text-vch-gold">Vendor Dashboard</Link></>}
      {role === "admin" && <><Link href="/admin" className="font-bold text-vch-gold">Admin</Link><Link href="/account">My Account</Link></>}
      {role && <button onClick={out}>Logout</button>}
    </nav>
  );
}

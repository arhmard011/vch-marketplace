"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getRole, homeFor } from "@/lib/roles";
export default function NavLinks() {
  const r = useRouter(); const [role, setRole] = useState(null);
  useEffect(() => {
    async function check() {
      try { const { data: { user } } = await supabase.auth.getUser(); setRole(user ? await getRole(user.id) : null); } catch { setRole(null); }
    }
    check();
    // do not call Supabase directly inside this callback (can freeze login/signup)
    const { data: l } = supabase.auth.onAuthStateChange(() => { setTimeout(check, 0); });
    return () => l.subscription.unsubscribe();
  }, []);
  async function out() { try { await supabase.auth.signOut(); } catch {} setRole(null); r.push("/"); r.refresh(); }
  return (
    <nav className="flex gap-4 overflow-x-auto whitespace-nowrap pb-2 text-sm font-medium">
      <Link href="/">Home</Link><Link href="/products">Products</Link><Link href="/track">Track your order</Link>
      {!role && <><Link href="/join">Join VCH</Link><Link href="/login">Login</Link></>}
      {role && <><Link href={homeFor(role)} className="font-bold text-vch-gold">{role === "admin" ? "Super Admin" : role === "vendor" ? "My Dashboard" : "My Account"}</Link><button onClick={out}>Logout</button></>}
    </nav>
  );
}

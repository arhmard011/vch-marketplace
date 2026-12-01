"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
export default function NavLinks() {
  const r = useRouter(); const [role, setRole] = useState(null);
  useEffect(() => {
    async function check() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return setRole(null);
        const { data: a } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
        if (a) return setRole("admin");
        const { data: v } = await supabase.from("vendors").select("id").eq("id", user.id).maybeSingle();
        setRole(v ? "vendor" : "customer");
      } catch { setRole(null); }
    }
    check();
    // IMPORTANT: do not call Supabase directly inside this callback (it can freeze signup/login)
    const { data: l } = supabase.auth.onAuthStateChange(() => { setTimeout(check, 0); });
    return () => l.subscription.unsubscribe();
  }, []);
  async function out() { try { await supabase.auth.signOut(); } catch {} setRole(null); r.push("/"); }
  return (
    <nav className="flex gap-4 overflow-x-auto whitespace-nowrap pb-2 text-sm font-medium">
      <Link href="/">Home</Link><Link href="/products">Products</Link><Link href="/track">Track your order</Link><Link href="/join">Join VCH</Link>
      {role === "admin" && <Link href="/admin" className="font-bold text-vch-gold">Super Admin</Link>}
      {role === "vendor" && <Link href="/vendor" className="font-bold text-vch-gold">My Dashboard</Link>}
      {role ? <button onClick={out}>Logout</button> : <Link href="/login">Login</Link>}
    </nav>
  );
}

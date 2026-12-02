"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
const BUILD = "step5-final";
export default function Debug() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const add = (name, ok, detail) => setRows((r) => [...r, { name, ok, detail: String(detail ?? "") }]);
    (async () => {
      add("Build version running on this site", true, BUILD);
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
      add("NEXT_PUBLIC_SUPABASE_URL", !!url, url ? url.replace(/^https?:\/\//, "").split(".")[0] : "MISSING");
      add("NEXT_PUBLIC_SUPABASE_ANON_KEY", !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "present" : "MISSING");
      try {
        const { data, error } = await supabase.auth.getSession();
        add("Saved login in this browser (getSession)", !!data.session, error?.message || data.session?.user.email || "NO SESSION");
        const keys = Object.keys(localStorage).filter((k) => k.includes("auth-token"));
        add("Login stored in browser storage", keys.length > 0, keys.join(", ") || "nothing stored");
        const u = await supabase.auth.getUser();
        add("Server confirms the user (getUser)", !!u.data.user, u.error?.message || u.data.user?.id);
        const uid = data.session?.user.id;
        if (uid) {
          const a = await supabase.from("admins").select("user_id").eq("user_id", uid).maybeSingle();
          add("You are in the admins table", !!a.data, a.error?.message || (a.data ? "yes" : "no row (not admin)"));
          const v = await supabase.from("vendors").select("id,status,business_name").eq("id", uid).maybeSingle();
          add("You have a vendor shop row", !!v.data, v.error?.message || (v.data ? `${v.data.business_name} (${v.data.status})` : "no vendor row"));
          const p = await supabase.from("products").select("id", { count: "exact", head: true }).eq("vendor_id", uid);
          add("Can read your own products", !p.error, p.error?.message || `${p.count} products`);
          const ad = await supabase.rpc("admin_list_vendors");
          add("Admin function admin_list_vendors", !ad.error, ad.error?.message || `${ad.data.length} vendors`);
          const st = await supabase.storage.from("vch").list(uid);
          add("Storage access (your folder)", !st.error, st.error?.message || "ok");
        }
      } catch (e) { add("Unexpected error", false, e.message); }
    })();
  }, []);
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-xl font-extrabold">VCH Check</h1>
      <p className="mb-3 text-sm text-gray-600">Open this page while logged in, then send a screenshot of the whole list.</p>
      {rows.map((r, i) => <div key={i} className={`mb-2 rounded-xl p-3 text-sm ${r.ok ? "bg-green-50" : "bg-red-50"}`}><b>{r.ok ? "✔" : "✖"} {r.name}</b><div className="break-all text-gray-700">{r.detail}</div></div>)}
    </div>
  );
}

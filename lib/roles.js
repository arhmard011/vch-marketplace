import { supabase } from "./supabase";
export async function getRole(uid) {
  const [a, v] = await Promise.all([
    supabase.from("admins").select("user_id").eq("user_id", uid).maybeSingle(),
    supabase.from("vendors").select("id").eq("id", uid).maybeSingle(),
  ]);
  return a.data ? "admin" : v.data ? "vendor" : "customer";
}
// where each role lives
export const homeFor = (r) => (r === "admin" ? "/admin" : r === "vendor" ? "/vendor/dashboard" : "/dashboard");

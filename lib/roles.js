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
// Wait briefly for the saved login to load before deciding nobody is logged in (fixes the Login loop)
export async function getSessionSafe() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  return new Promise((res) => {
    const t = setTimeout(() => { l.subscription.unsubscribe(); res(null); }, 1500);
    const { data: l } = supabase.auth.onAuthStateChange((e, s) => { if (s) { clearTimeout(t); l.subscription.unsubscribe(); res(s); } });
  });
}

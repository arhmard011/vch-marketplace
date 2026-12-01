"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, slugify, waNumber } from "@/lib/supabase";
import { withTimeout, sha256, okFile, DISPOSABLE } from "@/lib/util";
const link = (v) => { v = v.trim(); return /^https?:\/\//i.test(v) ? v : "https://" + v; };
export default function VendorJoin() {
  const r = useRouter();
  const [f, setF] = useState({ full_name: "", email: "", whatsapp: "", password: "", business_name: "", state: "", category: "", vch_id: "", facebook: "", instagram: "", tiktok: "" });
  const [pp, setPp] = useState(null), [nin, setNin] = useState(null);
  const [lists, setLists] = useState({ s: [], c: [] }), [msg, setMsg] = useState(""), [loading, setLoading] = useState(false), [done, setDone] = useState(false);
  useEffect(() => { (async () => { try { const [s, c] = await Promise.all([supabase.from("states").select("name"), supabase.from("categories").select("name")]); setLists({ s: s.data || [], c: c.data || [] }); } catch {} })(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setLoading(true); setMsg("");
    try {
      const email = f.email.trim().toLowerCase(), num = waNumber(f.whatsapp);
      if (DISPOSABLE.some((d) => email.includes(d))) throw new Error("Temporary email addresses are not allowed.");
      if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      if (!okFile(pp) || !okFile(nin)) throw new Error("Passport and NIN slip must be JPG, PNG or PDF, max 5MB each.");
      const [hp, hn] = await Promise.all([sha256(pp), sha256(nin)]);
      if (hp === hn) throw new Error("Passport and NIN slip must be two different files.");
      const k = await withTimeout(supabase.rpc("kyc_used", { p_passport: hp, p_nin: hn }));
      if (k.error) throw new Error("Could not check your documents. Please try again.");
      if (k.data) throw new Error("This Passport or NIN slip is already used by another account. One Passport + one NIN slip = one account.");
      const t = await withTimeout(supabase.rpc("vch_id_taken", { p_id: Number(f.vch_id) }));
      if (t.data) throw new Error("This VCH ID is already used. Check your ID card number.");
      const { data, error } = await withTimeout(supabase.auth.signUp({ email, password: f.password }));
      if (error || !data?.user) throw new Error(error?.message || "Signup failed. This email may already be registered.");
      if (!data.session) throw new Error("Account created, but email confirmation is switched on. Please contact support.");
      const uid = data.user.id, ext = (x) => x.name.split(".").pop().toLowerCase(), now = Date.now();
      const p1 = `${uid}/passport-${now}.${ext(pp)}`, p2 = `${uid}/nin-${now}.${ext(nin)}`;
      const u1 = await withTimeout(supabase.storage.from("passports").upload(p1, pp));
      if (u1.error) throw new Error("Passport upload failed: " + u1.error.message);
      const u2 = await withTimeout(supabase.storage.from("nin").upload(p2, nin));
      if (u2.error) throw new Error("NIN slip upload failed: " + u2.error.message);
      const v = await withTimeout(supabase.from("vendors").insert({
        id: uid, vch_id: Number(f.vch_id), business_name: f.business_name.trim(), slug: slugify(f.business_name) + "-" + f.vch_id,
        owner_name: f.full_name.trim(), state: f.state, category: f.category, whatsapp: num,
        facebook: link(f.facebook), instagram: link(f.instagram), tiktok: link(f.tiktok) }));
      if (v.error) throw new Error("Could not save your shop: " + v.error.message);
      const p = await withTimeout(supabase.from("vendor_private").insert({ vendor_id: uid, email, passport_path: p1, nin_path: p2, passport_hash: hp, nin_hash: hn }));
      if (p.error) throw new Error("Could not save your documents: " + p.error.message);
      try { await supabase.auth.signOut(); } catch {}
      setDone(true);
      setTimeout(() => r.push("/login"), 3500);
    } catch (err) { setMsg(err.message || "Something went wrong. Please try again."); }
    finally { setLoading(false); }
  }
  if (done) return <div className="mx-auto max-w-md rounded-2xl bg-vch-cream p-6 text-center"><h1 className="text-xl font-extrabold">✔ Shop created</h1><p className="mt-2">Status: <b>Pending</b>. Admin will check your Passport, NIN slip and social pages. You can log in now and add products. They stay hidden until you are verified.</p><Link href="/login" className="btn-green mt-3 w-full">Go to Login</Link></div>;
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-extrabold">Join as a Vendor</h1>
      <p className="mb-4 text-gray-600">Your name must match your Passport and NIN slip. Admin checks them before you get the Verified badge.</p>
      <form onSubmit={submit} className="space-y-3">
        <input required minLength={2} maxLength={60} className="input" placeholder="Full name (same as Passport and NIN slip)" value={f.full_name} onChange={set("full_name")} />
        <input required type="email" maxLength={100} className="input" placeholder="Email address" value={f.email} onChange={set("email")} />
        <input required inputMode="tel" className="input" placeholder="WhatsApp number (0803...)" value={f.whatsapp} onChange={set("whatsapp")} />
        <input required type="password" minLength={8} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" title="8+ characters with a letter and a number" className="input" placeholder="Password (8+, letter and number)" value={f.password} onChange={set("password")} />
        <input required minLength={2} maxLength={60} className="input" placeholder="Shop / business name" value={f.business_name} onChange={set("business_name")} />
        <select required className="input" value={f.state} onChange={set("state")}><option value="">State</option>{lists.s.map((x) => <option key={x.name}>{x.name}</option>)}</select>
        <select required className="input" value={f.category} onChange={set("category")}><option value="">Category</option>{lists.c.map((x) => <option key={x.name}>{x.name}</option>)}</select>
        <input required type="number" min="1" max="9999" className="input" placeholder="Your VCH ID number (e.g. 115)" value={f.vch_id} onChange={set("vch_id")} />
        <label className="block text-sm font-semibold">Passport photo (JPG/PNG/PDF, max 5MB)<input required type="file" accept=".jpg,.jpeg,.png,.pdf" className="input mt-1" onChange={(e) => setPp(e.target.files[0])} /></label>
        <label className="block text-sm font-semibold">NIN slip photo (do NOT type your NIN number)<input required type="file" accept=".jpg,.jpeg,.png,.pdf" className="input mt-1" onChange={(e) => setNin(e.target.files[0])} /></label>
        <p className="text-xs text-gray-500">🔒 Both files go to private storage. Only admin can see them. They are never public.</p>
        <input required className="input" placeholder="Facebook link" value={f.facebook} onChange={set("facebook")} />
        <input required className="input" placeholder="Instagram link" value={f.instagram} onChange={set("instagram")} />
        <input required className="input" placeholder="TikTok link" value={f.tiktok} onChange={set("tiktok")} />
        {msg && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{msg}</p>}
        <button disabled={loading} className="btn-green w-full">{loading ? "Creating your shop (this can take a minute)..." : "Create my shop"}</button>
      </form>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, waNumber } from "@/lib/supabase";
import { withTimeout, sha256, okFile } from "@/lib/util";
import { getRole, homeFor, getSessionSafe } from "@/lib/roles";
export default function VendorSettings() {
  const r = useRouter();
  const [uid, setUid] = useState(null), [v, setV] = useState(null), [vp, setVp] = useState(null), [states, setStates] = useState([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [photo, setPhoto] = useState(null), [pp, setPp] = useState(null), [nin, setNin] = useState(null);
  useEffect(() => { (async () => {
    try {
      const session = await getSessionSafe(); if (!session) return r.replace("/login");
      const role = await getRole(session.user.id); if (role !== "vendor") return r.replace(homeFor(role));
      const [a, b, c] = await withTimeout(Promise.all([supabase.from("vendors").select("*").eq("id", session.user.id).single(), supabase.from("vendor_private").select("*").eq("vendor_id", session.user.id).maybeSingle(), supabase.from("states").select("name").order("name")]));
      setUid(session.user.id); setV(a.data); setVp(b.data); setStates(c.data || []);
    } catch (e) { setMsg("Could not load: " + (e.message || "")); }
  })(); }, [r]);
  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const fd = new FormData(e.target), num = waNumber(fd.get("whatsapp"));
      if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      const upd = { business_name: fd.get("business_name").trim(), bio: fd.get("bio").trim(), whatsapp: num, state: fd.get("state") };
      if (photo) {
        if (!/^image\//.test(photo.type) || photo.size > 3 * 1024 * 1024) throw new Error("Shop photo must be an image under 3MB.");
        const path = `${uid}/${Date.now()}.${photo.name.split(".").pop().toLowerCase()}`;
        const up = await withTimeout(supabase.storage.from("vch").upload(path, photo)); if (up.error) throw new Error("Photo upload failed: " + up.error.message);
        upd.photo_url = supabase.storage.from("vch").getPublicUrl(path).data.publicUrl;
      }
      const priv = { vendor_id: uid };
      for (const [file, bucket, key] of [[pp, "passports", "passport"], [nin, "nin", "nin"]]) {
        if (!file) continue;
        if (!okFile(file)) throw new Error(`${key === "nin" ? "NIN slip" : "Passport"} must be JPG, PNG or PDF, max 5MB.`);
        const path = `${uid}/${key}-${Date.now()}.${file.name.split(".").pop().toLowerCase()}`;
        const up = await withTimeout(supabase.storage.from(bucket).upload(path, file)); if (up.error) throw new Error("Upload failed: " + up.error.message);
        priv[key + "_path"] = path; priv[key + "_hash"] = await sha256(file);
      }
      const { error } = await withTimeout(supabase.from("vendors").update(upd).eq("id", uid)); if (error) throw new Error("Could not save shop: " + error.message);
      if (Object.keys(priv).length > 1) {
        const { error: e2 } = await withTimeout(supabase.from("vendor_private").upsert(priv, { onConflict: "vendor_id" }));
        if (e2) throw new Error(e2.code === "23505" ? "That passport or NIN slip is already used by another account." : "Could not save documents: " + e2.message);
      }
      setMsg("Saved ✔"); setPhoto(null); setPp(null); setNin(null);
      const b = await supabase.from("vendor_private").select("*").eq("vendor_id", uid).maybeSingle(); setVp(b.data);
    } catch (er) { setMsg(er.message || "Could not save."); } finally { setBusy(false); }
  }
  if (!v) return <p className="py-10 text-center">{msg || "Loading..."}</p>;
  return (
    <div className="mx-auto max-w-lg">
      <Link href="/vendor/dashboard" className="text-sm text-gray-500">← Vendor Dashboard</Link>
      <h1 className="mb-4 text-2xl font-extrabold">Edit My Shop</h1>
      <form onSubmit={save} className="space-y-3">
        <label className="block text-sm font-semibold">Shop name<input name="business_name" required minLength={2} maxLength={60} defaultValue={v.business_name} className="input mt-1" /></label>
        <label className="block text-sm font-semibold">Shop description<textarea name="bio" maxLength={300} rows={3} defaultValue={v.bio || ""} className="input mt-1" /></label>
        <label className="block text-sm font-semibold">Phone / WhatsApp<input name="whatsapp" required inputMode="tel" defaultValue={v.whatsapp} className="input mt-1" /></label>
        <label className="block text-sm font-semibold">Location (state)<select name="state" defaultValue={v.state} className="input mt-1">{states.map((s) => <option key={s.name}>{s.name}</option>)}</select></label>
        <label className="block text-sm font-semibold">Profile photo / shop logo{v.photo_url && <img src={v.photo_url} alt="" className="my-2 h-20 w-20 rounded-full object-cover" />}<input type="file" accept="image/*" className="input mt-1" onChange={(e) => setPhoto(e.target.files[0])} /></label>
        <div className="rounded-2xl bg-vch-cream p-3 space-y-2">
          <p className="text-sm font-bold">Identity documents (private, admin only)</p>
          <label className="block text-sm font-semibold">Passport photo {vp?.passport_path ? <span className="text-green-700">✔ on file</span> : <span className="text-red-600">missing</span>}<input type="file" accept=".jpg,.jpeg,.png,.pdf" className="input mt-1" onChange={(e) => setPp(e.target.files[0])} /></label>
          <label className="block text-sm font-semibold">NIN slip photo {vp?.nin_path ? <span className="text-green-700">✔ on file</span> : <span className="text-red-600">missing</span>}<input type="file" accept=".jpg,.jpeg,.png,.pdf" className="input mt-1" onChange={(e) => setNin(e.target.files[0])} /></label>
        </div>
        {msg && <p className="rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
        <button disabled={busy} className="btn-green w-full">{busy ? "Saving..." : "Save Changes"}</button>
      </form>
    </div>
  );
}

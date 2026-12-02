"use client";
import { useState } from "react";
import { supabase, waNumber } from "@/lib/supabase";
import { withTimeout, okFile } from "@/lib/util";
export default function ProfileEdit({ me }) {
  const [name, setName] = useState(me.full_name || ""), [wa, setWa] = useState(me.whatsapp || ""), [file, setFile] = useState(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please log in again.");
      const num = waNumber(wa); if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      const row = { id: session.user.id, full_name: name.trim(), email: session.user.email, whatsapp: num };
      if (file) {
        if (!okFile(file)) throw new Error("Passport must be JPG, PNG or PDF, max 5MB.");
        const path = `${session.user.id}/customer-passport-${Date.now()}.${file.name.split(".").pop().toLowerCase()}`;
        const up = await withTimeout(supabase.storage.from("passports").upload(path, file));
        if (up.error) throw new Error("Passport upload failed: " + up.error.message);
        row.passport_path = path;
      }
      const { error } = await withTimeout(supabase.from("customers").upsert(row));
      if (error) throw new Error("Could not save: " + error.message);
      setMsg("Profile saved ✔" + (file ? " Your passport was uploaded privately. Only admin can see it." : "")); setFile(null);
    } catch (er) { setMsg(er.message || "Could not save."); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="mt-4 space-y-3">
      <input required minLength={2} maxLength={60} className="input" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
      <input required inputMode="tel" className="input" placeholder="WhatsApp number" value={wa} onChange={(e) => setWa(e.target.value)} />
      <label className="block text-sm font-semibold">Passport photo (optional, JPG/PNG/PDF, max 5MB)<input type="file" accept=".jpg,.jpeg,.png,.pdf" className="input mt-1" onChange={(e) => setFile(e.target.files[0])} /></label>
      <p className="text-xs text-gray-500">🔒 Private. Only admin can see your passport. It is never public.</p>
      {msg && <p className="rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
      <button disabled={busy} className="btn-green w-full">{busy ? "Saving..." : "Save Changes"}</button>
    </form>
  );
}

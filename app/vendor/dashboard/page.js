"use client";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase, waNumber, naira, waLink } from "@/lib/supabase";
import { withTimeout } from "@/lib/util";
import { getRole, homeFor, getSessionSafe } from "@/lib/roles";
import Orders from "@/components/Orders";
const MAX = 20;
const pathOf = (url) => (url ? url.split("/object/public/vch/")[1] || null : null);
async function upload(file, uid) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a photo (JPG or PNG).");
  if (file.size > 3 * 1024 * 1024) throw new Error("Photo is too big. Maximum is 3MB.");
  const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${uid}/${Date.now()}.${ext}`;
  const { error } = await withTimeout(supabase.storage.from("vch").upload(path, file));
  if (error) throw error;
  return supabase.storage.from("vch").getPublicUrl(path).data.publicUrl;
}
export default function VendorDashboard() {
  const r = useRouter();
  const [v, setV] = useState(null), [products, setProducts] = useState([]), [cats, setCats] = useState([]), [tab, setTab] = useState("shop"), [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [status, setStatus] = useState("loading"), [copied, setCopied] = useState(false);
  const load = useCallback(async () => {
    try {
      const session = await getSessionSafe();
      if (!session) return r.replace("/login");
      const role = await getRole(session.user.id);
      if (role !== "vendor") return r.replace(homeFor(role));
      const uid = session.user.id;
      const [me, p, c] = await withTimeout(Promise.all([
        supabase.from("vendors").select("*").eq("id", uid).single(),
        supabase.from("products").select("*").eq("vendor_id", uid).order("created_at", { ascending: false }),
        supabase.from("categories").select("name").order("name"),
      ]));
      if (me.error) throw me.error;
      setV(me.data); setProducts(p.data || []); setCats(c.data || []); setStatus("ready");
    } catch (e) { setMsg(e.message || "Could not load."); setStatus("error"); }
  }, [r]);
  useEffect(() => { load(); }, [load]);
  async function saveShop(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const fd = new FormData(e.target), num = waNumber(fd.get("whatsapp"));
      if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      const upd = { business_name: fd.get("business_name").trim(), bio: fd.get("bio").trim(), whatsapp: num };
      const f = fd.get("photo"); if (f && f.size > 0) upd.photo_url = await upload(f, v.id);
      const { error } = await withTimeout(supabase.from("vendors").update(upd).eq("id", v.id));
      if (error) throw error;
      setMsg("Shop saved ✔"); await load();
    } catch (er) { setMsg(er.message || "Could not save."); } finally { setBusy(false); }
  }
  async function saveProduct(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const fd = new FormData(e.target), price = Number(fd.get("price"));
      if (!(price >= 0)) throw new Error("Enter a valid price in Naira.");
      const row = { name: fd.get("name").trim(), price, description: fd.get("description").trim(), category: fd.get("category") || null };
      const f = fd.get("photo"); if (f && f.size > 0) row.image_url = await upload(f, v.id);
      const isNew = editing === "new";
      if (isNew && !row.image_url) throw new Error("Please add a product photo.");
      const { error } = isNew ? await withTimeout(supabase.from("products").insert({ ...row, vendor_id: v.id })) : await withTimeout(supabase.from("products").update(row).eq("id", editing.id));
      if (error) throw new Error(error.message.includes("Limit") ? "You have used all 20 slots. Delete one first." : error.message);
      setEditing(null); setMsg("Product saved ✔"); await load();
    } catch (er) { setMsg(er.message || "Could not save product."); } finally { setBusy(false); }
  }
  async function remove(p) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      const { error } = await withTimeout(supabase.from("products").delete().eq("id", p.id));
      if (error) throw error;
      const path = pathOf(p.image_url); if (path) { try { await supabase.storage.from("vch").remove([path]); } catch {} }
      setMsg("Product deleted."); await load();
    } catch (er) { setMsg(er.message || "Could not delete."); }
  }
  const link = v && typeof window !== "undefined" ? `${window.location.origin}/shop/${v.slug}` : "";
  async function copy() { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setMsg("Copy failed. Select the link and copy it."); } }
  if (status === "loading") return <p className="py-10 text-center">Loading your shop...</p>;
  if (status === "error") return <div className="mx-auto max-w-md rounded-2xl bg-red-50 p-5 text-center text-red-700">{msg}<button onClick={() => { setStatus("loading"); load(); }} className="btn-green mt-3 w-full">Try again</button></div>;
  if (v.status === "rejected") return <div className="mx-auto max-w-md rounded-2xl bg-red-50 p-5 text-center text-red-700"><b>Your signup was not approved.</b><p className="mt-1 text-sm">{v.reject_reason || "Please contact VCH support."}</p></div>;
  const used = products.length;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-extrabold">Vendor Dashboard</h1><Link href="/vendor/settings" className="btn border border-vch-green !py-2 text-sm text-vch-green">✏️ Edit My Shop</Link></div>
      {v.status === "pending" && <p className="mt-3 rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800">⏳ Not Verified Yet. You can add products, but buyers cannot see them until admin verifies you.</p>}
      <div className="mt-4 flex gap-2 overflow-x-auto">{[["shop", "My Shop"], ["products", "My Products"], ["orders", "Chats / Orders"]].map(([k, l]) => <button key={k} onClick={() => { setTab(k); setMsg(""); setEditing(null); }} className={`btn shrink-0 !py-2 ${tab === k ? "bg-vch-green text-white" : "bg-gray-100"}`}>{l}</button>)}</div>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}
      {tab === "shop" && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border p-4">
            <div className="flex items-center gap-3"><div className="h-16 w-16 overflow-hidden rounded-full bg-vch-cream">{v.photo_url && <img src={v.photo_url} alt="" className="h-full w-full object-cover" />}</div>
              <div><b className="text-lg">{v.business_name}</b><p className="text-sm text-gray-500">{v.state} · {v.category} · ID #{v.vch_id}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${v.status === "verified" ? "bg-blue-100 text-blue-700" : "bg-yellow-100 text-yellow-800"}`}>{v.status === "verified" ? "✔ Verified" : "Not Verified Yet"}</span></div></div>
            <p className="mt-3 break-all rounded-xl bg-gray-50 p-2 text-sm">{link}</p>
            <div className="mt-2 flex flex-wrap gap-2"><button onClick={copy} className="btn-green !py-2 text-sm">{copied ? "Copied ✔" : "Copy Shop Link"}</button>
              <a className="btn-wa !py-2 text-sm" target="_blank" rel="noopener noreferrer" href={waLink("", `Check out my shop on VCH Hub: ${link}`)}>Share on WhatsApp</a></div>
          </div>
          <form onSubmit={saveShop} className="space-y-3">
            <input name="business_name" required minLength={2} maxLength={60} defaultValue={v.business_name} className="input" placeholder="Shop name" />
            <textarea name="bio" maxLength={300} rows={3} defaultValue={v.bio || ""} className="input" placeholder="About your shop" />
            <input name="whatsapp" required inputMode="tel" defaultValue={v.whatsapp} className="input" placeholder="WhatsApp number" />
            <label className="block text-sm font-semibold">Shop photo<input name="photo" type="file" accept="image/*" className="input mt-1" /></label>
            <button disabled={busy} className="btn-green w-full">{busy ? "Saving..." : "Save shop"}</button>
          </form>
        </div>)}
      {tab === "products" && !editing && (
        <div className="mt-4">
          <div className="flex items-center justify-between"><p className="font-semibold">You have used {used}/{MAX} slots</p><button disabled={used >= MAX} onClick={() => setEditing("new")} className="btn-green !py-2 disabled:opacity-40">+ Add Product</button></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"><div className="h-full bg-vch-gold" style={{ width: `${(used / MAX) * 100}%` }} /></div>
          {!used && <p className="mt-6 text-center text-gray-500">No products yet. Tap "Add Product".</p>}
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{products.map((p) => (
            <div key={p.id} className="overflow-hidden rounded-2xl border"><div className="aspect-square bg-gray-100">{p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}</div>
              <div className="p-2"><p className="truncate font-semibold">{p.name}</p><p className="text-sm font-bold text-vch-green">{naira(p.price)}</p>
                <div className="mt-2 flex gap-2"><button onClick={() => setEditing(p)} className="flex-1 rounded-lg bg-gray-100 py-1 text-sm">Edit</button><button onClick={() => remove(p)} className="flex-1 rounded-lg bg-red-50 py-1 text-sm text-red-600">Delete</button></div></div></div>))}</div>
        </div>)}
      {tab === "products" && editing && (
        <form key={editing === "new" ? "new" : editing.id} onSubmit={saveProduct} className="mt-4 max-w-lg space-y-3">
          <h2 className="text-lg font-bold">{editing === "new" ? "Add Product" : "Edit Product"}</h2>
          <input name="name" required minLength={2} maxLength={80} placeholder="Title" defaultValue={editing.name} className="input" />
          <input name="price" required type="number" min="0" step="any" placeholder="Price in Naira" defaultValue={editing.price} className="input" />
          <select name="category" defaultValue={editing.category || v.category} className="input">{cats.map((c) => <option key={c.name}>{c.name}</option>)}</select>
          <textarea name="description" maxLength={1000} rows={4} placeholder="Description" defaultValue={editing.description || ""} className="input" />
          <label className="block text-sm font-semibold">Photo (JPG/PNG, max 3MB){editing.image_url && <img src={editing.image_url} alt="" className="my-2 h-24 w-24 rounded-lg object-cover" />}<input name="photo" type="file" accept="image/*" className="input mt-1" /></label>
          <div className="flex gap-2"><button disabled={busy} className="btn-green flex-1">{busy ? "Saving..." : "Save product"}</button><button type="button" onClick={() => setEditing(null)} className="btn flex-1 bg-gray-200">Cancel</button></div>
        </form>)}
      {tab === "orders" && <Orders vendor={v} />}
    </div>
  );
}

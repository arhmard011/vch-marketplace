"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, waNumber, naira } from "@/lib/supabase";
import Orders from "@/components/Orders";

const MAX = 20;

async function uploadImage(file, uid) {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG or PNG).");
  if (file.size > 2 * 1024 * 1024) throw new Error("Photo is too big. Maximum is 2MB.");
  const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${uid}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("vch").upload(path, file);
  if (error) throw error;
  return supabase.storage.from("vch").getPublicUrl(path).data.publicUrl;
}

export default function Dashboard() {
  const router = useRouter();
  const [v, setV] = useState(null);
  const [products, setProducts] = useState([]);
  const [cats, setCats] = useState([]);
  const [tab, setTab] = useState("products");
  const [editing, setEditing] = useState(null); // null | "new" | product
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push("/login");
    const { data: me } = await supabase.from("vendors").select("*").eq("id", user.id).single();
    setV(me);
    if (me) {
      const [p, c] = await Promise.all([
        supabase.from("products").select("*").eq("vendor_id", user.id).order("created_at", { ascending: false }),
        supabase.from("categories").select("name").order("name"),
      ]);
      setProducts(p.data || []); setCats(c.data || []);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function logout() { await supabase.auth.signOut(); router.push("/"); }

  async function saveShop(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const fd = new FormData(e.target);
      const num = waNumber(fd.get("whatsapp"));
      if (!/^\d{10,15}$/.test(num)) throw new Error("Enter a valid WhatsApp number.");
      const update = { business_name: fd.get("business_name").trim(), bio: fd.get("bio").trim(), whatsapp: num };
      const file = fd.get("photo");
      if (file && file.size > 0) update.photo_url = await uploadImage(file, v.id);
      const { error } = await supabase.from("vendors").update(update).eq("id", v.id);
      if (error) throw error;
      setMsg("Shop saved ✔"); await load();
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  }

  async function saveProduct(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const fd = new FormData(e.target);
      const price = Number(fd.get("price"));
      if (!(price >= 0)) throw new Error("Enter a valid price in Naira.");
      const row = { name: fd.get("name").trim(), price, description: fd.get("description").trim(), category: fd.get("category") || null };
      const file = fd.get("photo");
      if (file && file.size > 0) row.image_url = await uploadImage(file, v.id);
      const isNew = editing === "new";
      if (isNew && !row.image_url) throw new Error("Please add a product photo.");
      const { error } = isNew
        ? await supabase.from("products").insert({ ...row, vendor_id: v.id })
        : await supabase.from("products").update(row).eq("id", editing.id);
      if (error) throw new Error(error.message.includes("Limit") ? "You have used all 20 slots. Delete one to add a new product." : error.message);
      setEditing(null); setMsg("Product saved ✔"); await load();
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    setMsg(error ? "Could not delete." : "Product deleted."); await load();
  }

  if (loading) return <p className="py-10 text-center">Loading your shop...</p>;
  if (!v) return <p className="py-10 text-center">No shop found for this login. <Link className="underline" href="/join">Join VCH</Link></p>;
  if (v.status === "rejected") {
    const t = { pending: "Your shop is waiting for admin approval. Please check back soon.", rejected: "Your signup was not approved. Please contact VCH admin.", suspended: "Your shop is suspended. Please contact VCH admin." };
    return <div className="mx-auto max-w-md rounded-2xl bg-vch-cream p-6 text-center"><p>{t[v.status]}</p><button onClick={logout} className="btn-green mt-4">Log out</button></div>;
  }
  const used = products.length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-2xl font-extrabold">{v.business_name}</h1><p className="text-sm text-gray-600">VCH ID #{v.vch_id} · {v.state}</p></div>
        <div className="flex gap-2"><Link href={`/shop/${v.slug}`} className="btn border border-vch-green !py-2 text-vch-green">View my shop</Link><button onClick={logout} className="btn bg-gray-200 !py-2">Log out</button></div>
      </div>
      {v.status === "pending" && <p className="mt-3 rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800">⏳ Not Verified Yet. You can add products, but buyers cannot see them until admin verifies you.</p>}
      <div className="mt-4 flex gap-2">
        {["products", "orders", "shop"].map(t => <button key={t} onClick={() => { setTab(t); setMsg(""); setEditing(null); }} className={`btn !py-2 ${tab === t ? "bg-vch-green text-white" : "bg-gray-100"}`}>{t === "products" ? "My Products" : t === "orders" ? "Orders / Chats" : "Shop Settings"}</button>)}
      </div>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}

      {tab === "orders" && <Orders vendor={v} />}

      {tab === "shop" && (
        <form onSubmit={saveShop} className="mt-4 max-w-lg space-y-3">
          <label className="block text-sm font-semibold">Shop name<input name="business_name" required minLength={2} maxLength={60} defaultValue={v.business_name} className="input mt-1" /></label>
          <label className="block text-sm font-semibold">About your shop<textarea name="bio" maxLength={300} rows={3} defaultValue={v.bio || ""} className="input mt-1" /></label>
          <label className="block text-sm font-semibold">WhatsApp number<input name="whatsapp" required inputMode="tel" defaultValue={v.whatsapp} className="input mt-1" /></label>
          <label className="block text-sm font-semibold">Profile photo / logo{v.photo_url && <img src={v.photo_url} alt="" className="my-2 h-20 w-20 rounded-full object-cover" />}<input name="photo" type="file" accept="image/*" className="input mt-1" /></label>
          <button disabled={busy} className="btn-green w-full">{busy ? "Saving..." : "Save shop"}</button>
        </form>
      )}

      {tab === "products" && !editing && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold">You have used {used}/{MAX} slots</p>
            <button disabled={used >= MAX} onClick={() => { setEditing("new"); setMsg(""); }} className="btn-green !py-2 disabled:opacity-40">+ Add product</button>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"><div className="h-full bg-vch-gold" style={{ width: `${(used / MAX) * 100}%` }} /></div>
          {!used && <p className="mt-6 text-center text-gray-500">No products yet. Tap "Add product" to list your first item.</p>}
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {products.map(p => (
              <div key={p.id} className="overflow-hidden rounded-2xl border">
                <div className="aspect-square bg-gray-100">{p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}</div>
                <div className="p-2"><p className="truncate font-semibold">{p.name}</p><p className="text-sm font-bold text-vch-green">{naira(p.price)}</p>
                  <div className="mt-2 flex gap-2"><button onClick={() => { setEditing(p); setMsg(""); }} className="flex-1 rounded-lg bg-gray-100 py-1 text-sm">Edit</button><button onClick={() => remove(p)} className="flex-1 rounded-lg bg-red-50 py-1 text-sm text-red-600">Delete</button></div></div>
              </div>))}
          </div>
        </div>
      )}

      {tab === "products" && editing && (
        <form key={editing === "new" ? "new" : editing.id} onSubmit={saveProduct} className="mt-4 max-w-lg space-y-3">
          <h2 className="text-lg font-bold">{editing === "new" ? "Add a product" : "Edit product"}</h2>
          <input name="name" required minLength={2} maxLength={80} placeholder="Product name" defaultValue={editing.name} className="input" />
          <input name="price" required type="number" min="0" step="any" placeholder="Price in Naira (e.g. 5000)" defaultValue={editing.price} className="input" />
          <select name="category" defaultValue={editing.category || v.category} className="input">{cats.map(c => <option key={c.name}>{c.name}</option>)}</select>
          <textarea name="description" maxLength={1000} rows={4} placeholder="Describe your product (size, colour, delivery...)" defaultValue={editing.description || ""} className="input" />
          <label className="block text-sm font-semibold">Product photo (max 2MB){editing.image_url && <img src={editing.image_url} alt="" className="my-2 h-24 w-24 rounded-lg object-cover" />}<input name="photo" type="file" accept="image/*" className="input mt-1" /></label>
          <div className="flex gap-2"><button disabled={busy} className="btn-green flex-1">{busy ? "Saving..." : "Save product"}</button><button type="button" onClick={() => setEditing(null)} className="btn flex-1 bg-gray-200">Cancel</button></div>
        </form>
      )}
    </div>
  );
}

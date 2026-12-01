"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, waLink, naira } from "@/lib/supabase";

const COLOR = { pending: "bg-yellow-100 text-yellow-800", verified: "bg-green-100 text-green-800", rejected: "bg-red-100 text-red-700", suspended: "bg-gray-200 text-gray-700" };
const CSTAT = ["New", "In Progress", "Resolved"];

export default function Admin() {
  const r = useRouter();
  const [ok, setOk] = useState(false);
  const [tab, setTab] = useState("overview");
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [states, setStates] = useState([]);
  const [cats, setCats] = useState([]);
  const [priv, setPriv] = useState({});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");

  async function load() {
    const [v, p, c, s, k] = await Promise.all([
      supabase.from("vendors").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, vendors(business_name,vch_id)").order("created_at", { ascending: false }),
      supabase.from("complaints").select("*").order("created_at", { ascending: false }),
      supabase.from("states").select("name").order("name"),
      supabase.from("categories").select("name").order("name"),
    ]);
    setVendors(v.data || []); setProducts(p.data || []); setComplaints(c.data || []);
    setStates(s.data || []); setCats(k.data || []);
    const pr = await supabase.from("vendor_private").select("*");
    setPriv(Object.fromEntries((pr.data || []).map((x) => [x.vendor_id, x])));
  }
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return r.push("/login");
      const { data: a } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!a) return r.push("/dashboard");
      setOk(true); load();
    })();
  }, []);

  async function setStatus(v, status) {
    const { error } = await supabase.from("vendors").update({ status }).eq("id", v.id);
    setMsg(error ? "Failed: " + error.message : `${v.business_name} is now ${status}.`); load();
  }
  async function delProduct(p) {
    if (!confirm(`Delete product "${p.name}"?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    setMsg(error ? "Failed to delete." : "Product deleted."); load();
  }
  async function setComplaint(c, status) {
    await supabase.from("complaints").update({ status }).eq("id", c.id); load();
  }
  async function addItem(table, e) {
    e.preventDefault();
    const name = e.target.name.value.trim();
    if (!name) return;
    const { error } = await supabase.from(table).insert({ name });
    setMsg(error ? "Could not add (maybe it already exists)." : `Added ${name}.`); e.target.reset(); load();
  }
  async function delItem(table, name) {
    if (!confirm(`Remove "${name}"?`)) return;
    const { error } = await supabase.from(table).delete().eq("name", name);
    setMsg(error ? `Cannot remove "${name}" because vendors or products still use it.` : "Removed."); load();
  }
  async function viewPassport(path) {
    const { data, error } = await supabase.storage.from("passports").createSignedUrl(path, 60);
    if (error) setMsg("Could not open passport."); else window.open(data.signedUrl, "_blank");
  }
  async function logout() { await supabase.auth.signOut(); r.push("/"); }

  if (!ok) return <p className="py-10 text-center">Checking admin access...</p>;

  const count = (s) => vendors.filter((v) => v.status === s).length;
  const ql = q.toLowerCase();
  const vList = vendors.filter((v) => (filter === "all" || v.status === filter) && (`${v.business_name} ${v.owner_name} ${v.vch_id} ${v.state}`).toLowerCase().includes(ql));
  const pList = products.filter((p) => (`${p.name} ${p.vendors?.business_name}`).toLowerCase().includes(ql));
  const tabs = ["overview", "vendors", "products", "complaints", "settings"];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Super Admin</h1>
        <button onClick={logout} className="btn bg-gray-200 !py-2">Log out</button>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t} onClick={() => { setTab(t); setMsg(""); setQ(""); }} className={`btn shrink-0 !py-2 capitalize ${tab === t ? "bg-vch-green text-white" : "bg-gray-100"}`}>
            {t}{t === "vendors" && count("pending") > 0 ? ` (${count("pending")} new)` : ""}
          </button>
        ))}
      </div>
      {msg && <p className="mt-3 rounded-xl bg-vch-cream p-3 text-sm">{msg}</p>}

      {tab === "overview" && (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Total vendors", vendors.length], ["Waiting approval", count("pending")], ["Total products", products.length], ["Total complaints", complaints.length], ["Active shops", count("verified")], ["Suspended", count("suspended")], ["New complaints", complaints.filter((c) => c.status === "New").length], ["Resolved", complaints.filter((c) => c.status === "Resolved").length]].map(([l, n]) => (
            <div key={l} className="rounded-2xl border bg-vch-cream p-4"><p className="text-3xl font-black text-vch-green">{n}</p><p className="text-sm text-gray-600">{l}</p></div>
          ))}
        </div>
      )}

      {tab === "vendors" && (
        <div className="mt-4">
          <div className="grid gap-2 md:grid-cols-3">
            <input className="input md:col-span-2" placeholder="Search name, ID, state..." value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
              {["all", "pending", "verified", "rejected", "suspended"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="mt-3 space-y-2">
            {vList.map((v) => (
              <div key={v.id} className="rounded-2xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">{v.business_name} <span className="text-sm font-normal text-gray-500">#{v.vch_id}</span></p>
                    <p className="text-sm text-gray-600">{v.owner_name} · {v.state} · {v.category}</p>
                    <a className="text-sm text-green-700 underline" href={waLink(v.whatsapp, `Hello ${v.owner_name}, this is VCH admin.`)}>{v.whatsapp}</a>
                    {priv[v.id]?.email && <p className="text-sm text-gray-600">{priv[v.id].email}</p>}
                    {priv[v.id]?.passport_path && <button onClick={() => viewPassport(priv[v.id].passport_path)} className="text-sm text-blue-700 underline">View passport</button>}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${COLOR[v.status]}`}>{v.status}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(v.status === "pending" || v.status === "rejected") && <button onClick={() => setStatus(v, "verified")} className="btn-green !py-1 text-sm">Verify</button>}
                  {v.status === "pending" && <button onClick={() => setStatus(v, "rejected")} className="btn bg-red-50 !py-1 text-sm text-red-600">Reject</button>}
                  {v.status === "verified" && <button onClick={() => confirm("Remove verification? Their products will be hidden.") && setStatus(v, "pending")} className="btn bg-red-50 !py-1 text-sm text-red-600">Remove verification</button>}
                  {v.status === "suspended" && <button onClick={() => setStatus(v, "verified")} className="btn-green !py-1 text-sm">Activate</button>}
                </div>
              </div>
            ))}
            {!vList.length && <p className="py-6 text-center text-gray-500">No vendors found.</p>}
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="mt-4">
          <input className="input" placeholder="Search product or shop..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {pList.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-2xl border">
                <div className="aspect-square bg-gray-100">{p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}</div>
                <div className="p-2"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-sm font-bold text-vch-green">{naira(p.price)}</p>
                  <p className="truncate text-xs text-gray-500">{p.vendors?.business_name} #{p.vendors?.vch_id}</p>
                  <button onClick={() => delProduct(p)} className="mt-2 w-full rounded-lg bg-red-50 py-1 text-sm text-red-600">Delete</button></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "complaints" && (
        <div className="mt-4 space-y-2">
          {complaints.map((c) => (
            <div key={c.id} className="rounded-2xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold">{c.issue}</p><p className="text-sm text-gray-600">{c.customer_name} → {c.vendor_name} · {new Date(c.created_at).toLocaleDateString("en-NG")}</p></div>
                <select value={c.status} onChange={(e) => setComplaint(c, e.target.value)} className="rounded-lg border px-2 py-1 text-sm">{CSTAT.map((s) => <option key={s}>{s}</option>)}</select>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{c.message}</p>
            </div>
          ))}
          {!complaints.length && <p className="py-6 text-center text-gray-500">No complaints yet.</p>}
        </div>
      )}

      {tab === "settings" && (
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {[["states", "States", states], ["categories", "Categories", cats]].map(([table, title, list]) => (
            <div key={table}>
              <h2 className="mb-2 font-bold">{title}</h2>
              <form onSubmit={(e) => addItem(table, e)} className="flex gap-2"><input name="name" maxLength={40} className="input" placeholder={`New ${title.slice(0, -1).toLowerCase()}`} /><button className="btn-green !py-2">Add</button></form>
              <div className="mt-3 flex flex-wrap gap-2">
                {list.map((i) => <span key={i.name} className="flex items-center gap-2 rounded-full bg-vch-cream px-3 py-1 text-sm">{i.name}<button onClick={() => delItem(table, i.name)} className="text-red-600">×</button></span>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

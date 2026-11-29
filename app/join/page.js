"use client";
import { useEffect, useState } from "react";
import { supabase, slugify, authEmail, waNumber } from "@/lib/supabase";
export default function Join(){
  const [f,setF]=useState({business_name:"",owner_name:"",state:"",whatsapp:"",category:"",password:"",vch_id:""});
  const [lists,setLists]=useState({s:[],c:[]}); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{(async()=>{const [s,c]=await Promise.all([supabase.from("states").select("name"),supabase.from("categories").select("name")]);setLists({s:s.data||[],c:c.data||[]})})()},[]);
  const set=k=>e=>setF({...f,[k]:e.target.value});
  async function submit(e){e.preventDefault();setBusy(true);setMsg("");
    const num=waNumber(f.whatsapp);
    if(!/^\d{10,15}$/.test(num)){setMsg("Enter a valid WhatsApp number.");setBusy(false);return}
    const {data,error}=await supabase.auth.signUp({email:authEmail(num),password:f.password});
    if(error||!data.user){setMsg(error?.message||"Signup failed");setBusy(false);return}
    const {error:e2}=await supabase.from("vendors").insert({id:data.user.id,vch_id:Number(f.vch_id),business_name:f.business_name.trim(),
      slug:slugify(f.business_name)+"-"+f.vch_id,owner_name:f.owner_name.trim(),state:f.state,category:f.category,whatsapp:num});
    setBusy(false);
    setMsg(e2?"Could not save shop. Your VCH ID may already be used.":"Done! Your shop is waiting for admin approval. You can log in once approved.");}
  return(<div className="mx-auto max-w-lg"><h1 className="text-2xl font-extrabold">Join Vendors Connect Hub</h1>
    <p className="mb-4 text-gray-600">Open your own shop in the VCH market. Admin will approve you.</p>
    <form onSubmit={submit} className="space-y-3">
      <input required className="input" placeholder="Business name" maxLength={60} value={f.business_name} onChange={set("business_name")}/>
      <input required className="input" placeholder="Owner name" maxLength={60} value={f.owner_name} onChange={set("owner_name")}/>
      <select required className="input" value={f.state} onChange={set("state")}><option value="">State</option>{lists.s.map(x=><option key={x.name}>{x.name}</option>)}</select>
      <select required className="input" value={f.category} onChange={set("category")}><option value="">Category</option>{lists.c.map(x=><option key={x.name}>{x.name}</option>)}</select>
      <input required inputMode="tel" className="input" placeholder="WhatsApp number (0803...)" value={f.whatsapp} onChange={set("whatsapp")}/>
      <input required type="number" min="1" max="9999" className="input" placeholder="Your VCH ID number (e.g. 115)" value={f.vch_id} onChange={set("vch_id")}/>
      <input required type="password" minLength={8} className="input" placeholder="Password (min 8 characters)" value={f.password} onChange={set("password")}/>
      <button disabled={busy} className="btn-green w-full">{busy?"Please wait...":"Create my shop"}</button></form>
    {msg&&<p className="mt-3 rounded-xl bg-vch-cream p-3">{msg}</p>}</div>)}

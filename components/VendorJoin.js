"use client";
import { useEffect, useState } from "react";
import { supabase, slugify, authEmail, waNumber } from "@/lib/supabase";
export default function VendorJoin(){
  const [f,setF]=useState({business_name:"",owner_name:"",email:"",state:"",whatsapp:"",category:"",password:"",vch_id:""});
  const [passport,setPassport]=useState(null);
  const [lists,setLists]=useState({s:[],c:[]}); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{(async()=>{const [s,c]=await Promise.all([supabase.from("states").select("name"),supabase.from("categories").select("name")]);setLists({s:s.data||[],c:c.data||[]})})()},[]);
  const set=k=>e=>setF({...f,[k]:e.target.value});
  async function submit(e){e.preventDefault();setBusy(true);setMsg("");
    const num=waNumber(f.whatsapp);
    if(!/^\d{10,15}$/.test(num)){setMsg("Enter a valid WhatsApp number.");setBusy(false);return}
    if(!passport||!passport.type.startsWith("image/")){setMsg("Please upload your passport photo (JPG or PNG).");setBusy(false);return}
    if(passport.size>2*1024*1024){setMsg("Passport photo is too big. Maximum 2MB.");setBusy(false);return}
    const {data,error}=await supabase.auth.signUp({email:authEmail(num),password:f.password});
    if(error||!data.user){setMsg(error?.message||"Signup failed");setBusy(false);return}
    const uid=data.user.id;
    const ext=passport.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"");
    const path=`${uid}/passport-${Date.now()}.${ext}`;
    const up=await supabase.storage.from("passports").upload(path,passport);
    if(up.error){setMsg("Passport upload failed. Please try again.");setBusy(false);return}
    const {error:e2}=await supabase.from("vendors").insert({id:uid,vch_id:Number(f.vch_id),business_name:f.business_name.trim(),
      slug:slugify(f.business_name)+"-"+f.vch_id,owner_name:f.owner_name.trim(),state:f.state,category:f.category,whatsapp:num});
    if(e2){setMsg("Could not save shop. Your VCH ID may already be used.");setBusy(false);return}
    const {error:e3}=await supabase.from("vendor_private").insert({vendor_id:uid,email:f.email.trim(),passport_path:path});
    setBusy(false);
    setMsg(e3?"Shop saved but email/passport failed. Contact admin.":"Done! Your shop is pending verification. You can log in now and add products. They stay hidden until admin verifies you.");}
  return(<div className="mx-auto max-w-lg"><h1 className="text-2xl font-extrabold">Join Vendors Connect Hub</h1>
    <p className="mb-4 text-gray-600">Open your own shop in the VCH market. Admin will verify you.</p>
    <form onSubmit={submit} className="space-y-3">
      <input required className="input" placeholder="Business name" maxLength={60} value={f.business_name} onChange={set("business_name")}/>
      <input required className="input" placeholder="Owner name" maxLength={60} value={f.owner_name} onChange={set("owner_name")}/>
      <input required type="email" className="input" placeholder="Email address" maxLength={100} value={f.email} onChange={set("email")}/>
      <select required className="input" value={f.state} onChange={set("state")}><option value="">State</option>{lists.s.map(x=><option key={x.name}>{x.name}</option>)}</select>
      <select required className="input" value={f.category} onChange={set("category")}><option value="">Category</option>{lists.c.map(x=><option key={x.name}>{x.name}</option>)}</select>
      <input required inputMode="tel" className="input" placeholder="WhatsApp number (0803...)" value={f.whatsapp} onChange={set("whatsapp")}/>
      <input required type="number" min="1" max="9999" className="input" placeholder="Your VCH ID number (e.g. 115)" value={f.vch_id} onChange={set("vch_id")}/>
      <label className="block text-sm font-semibold">Passport photo (max 2MB)<input required type="file" accept="image/*" className="input mt-1" onChange={e=>setPassport(e.target.files[0])}/></label>
      <p className="text-xs text-gray-500">Your passport is private. Only VCH admin can see it. It is never shown publicly.</p>
      <input required type="password" minLength={8} className="input" placeholder="Password (min 8 characters)" value={f.password} onChange={set("password")}/>
      <button disabled={busy} className="btn-green w-full">{busy?"Please wait...":"Create my shop"}</button></form>
    {msg&&<p className="mt-3 rounded-xl bg-vch-cream p-3">{msg}</p>}</div>)}

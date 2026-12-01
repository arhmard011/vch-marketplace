"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, authEmail } from "@/lib/supabase";
export default function Login(){
  const r=useRouter(); const [w,setW]=useState(""); const [p,setP]=useState(""); const [err,setErr]=useState("");
  async function submit(e){e.preventDefault();setErr("");
    const {data,error}=await supabase.auth.signInWithPassword({email:w.includes("@")?w.trim():authEmail(w),password:p});
    if(error){setErr("Wrong number or password.");return}
    const {data:a}=await supabase.from("admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
    const {data:vr}=await supabase.from("vendors").select("id").eq("id",data.user.id).maybeSingle(); r.push(a?"/admin":vr?"/dashboard":"/")}
  return(<div className="mx-auto max-w-sm"><h1 className="mb-4 text-2xl font-extrabold">Login</h1>
    <form onSubmit={submit} className="space-y-3">
      <input required className="input" placeholder="Email or WhatsApp number" value={w} onChange={e=>setW(e.target.value)}/>
      <input required type="password" className="input" placeholder="Password" value={p} onChange={e=>setP(e.target.value)}/>
      <button className="btn-green w-full">Log in</button></form>
    {err&&<p className="mt-3 text-red-600">{err}</p>}</div>)}

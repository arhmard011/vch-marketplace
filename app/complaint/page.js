"use client";
import { SUPPORT_WHATSAPP, supportLink } from "@/lib/config";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
export default function Complaint(){
  const [f,setF]=useState({customer_name:"",vendor_name:"",issue:"",message:""});
  const [state,setState]=useState("");
  const set=k=>e=>setF({...f,[k]:e.target.value});
  async function submit(e){e.preventDefault();setState("sending");
    const {error}=await supabase.from("complaints").insert(f);
    setState(error?"error":"done");if(!error)setF({customer_name:"",vendor_name:"",issue:"",message:""})}
  const admin=SUPPORT_WHATSAPP;
  return(<div className="mx-auto max-w-lg"><h1 className="text-2xl font-extrabold">Report a problem</h1>
    <p className="mb-4 text-gray-600">Tell us what happened. VCH admin will look into it and settle it.</p>
    <form onSubmit={submit} className="space-y-3">
      <input required minLength={2} maxLength={80} className="input" placeholder="Your name" value={f.customer_name} onChange={set("customer_name")}/>
      <input required minLength={2} maxLength={80} className="input" placeholder="Vendor / shop name" value={f.vendor_name} onChange={set("vendor_name")}/>
      <input required minLength={3} maxLength={120} className="input" placeholder="Order issue (e.g. Paid but no delivery)" value={f.issue} onChange={set("issue")}/>
      <textarea required minLength={5} maxLength={2000} rows={5} className="input" placeholder="Explain what happened" value={f.message} onChange={set("message")}/>
      <button disabled={state==="sending"} className="btn-green w-full">Send complaint</button></form>
    {state==="done"&&<p className="mt-3 rounded-xl bg-green-50 p-3 text-green-800">Received. We will contact you soon.</p>}
    {state==="error"&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-red-700">Could not send. Check your details and try again.</p>}
    <a className="btn-wa mt-4 w-full" target="_blank" rel="noopener noreferrer" href={supportLink("Hello VCH Admin, I want to report a vendor.")}>Report to Admin on WhatsApp</a></div>)}

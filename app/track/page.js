"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Track() {
  const r = useRouter(); const [c, setC] = useState(""); const [w, setW] = useState("");
  function go(e) { e.preventDefault(); const code = c.trim().toUpperCase(); localStorage.setItem("vch_" + code, w); r.push("/track/" + code); }
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-extrabold">Track your order</h1>
      <p className="mb-4 text-gray-600">Enter your Order Code and the WhatsApp number you used. No password needed.</p>
      <form onSubmit={go} className="space-y-3">
        <input required className="input" placeholder="Order code (VCH-XXXX)" value={c} onChange={(e) => setC(e.target.value)} />
        <input required inputMode="tel" className="input" placeholder="WhatsApp number" value={w} onChange={(e) => setW(e.target.value)} />
        <button className="btn-green w-full">Track order</button>
      </form>
    </div>
  );
}

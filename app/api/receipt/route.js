import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export async function POST(req) {
  const { code, phone, name } = await req.json();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const { data: o } = await anon.rpc("get_order", { p_code: String(code), p_phone: String(phone) });
  if (!o) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const ext = String(name).split(".").pop().toLowerCase();
  if (!["jpg", "jpeg", "png", "pdf"].includes(ext)) return NextResponse.json({ error: "Only JPG, PNG or PDF allowed" }, { status: 400 });
  const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data, error } = await admin.storage.from("receipts").createSignedUploadUrl(`${o.order.id}/${Date.now()}.${ext}`);
  if (error) return NextResponse.json({ error: "Could not start upload" }, { status: 500 });
  return NextResponse.json({ path: data.path, token: data.token });
}

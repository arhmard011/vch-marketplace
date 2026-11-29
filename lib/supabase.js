import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
// 0803... -> 234803...
export function waNumber(n=""){let d=String(n).replace(/\D/g,"");if(d.startsWith("0"))d="234"+d.slice(1);return d}
export function waLink(n,text){return `https://wa.me/${waNumber(n)}?text=${encodeURIComponent(text)}`}
export const naira=(v)=>"₦"+Number(v).toLocaleString("en-NG");
export const slugify=(s)=>s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
// vendors may not have email: login = WhatsApp number
export const authEmail=(n)=>`${waNumber(n)}@vch.app`;

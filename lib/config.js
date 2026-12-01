// ONE place for support contact details
export const SUPPORT_WHATSAPP = "2349036549129";
export const SUPPORT_EMAIL = "earningsupdate@gmail.com";
export const ADMIN_EMAIL = "ahmadibrahimgetso555@gmail.com";
// 0803... -> 234803...
export function toIntl(n) { let d = String(n || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "234" + d.slice(1); return d; }
export function supportLink(text = "Hi VCH Support, I need help.") {
  return `https://wa.me/${toIntl(SUPPORT_WHATSAPP)}?text=${encodeURIComponent(text)}`;
}

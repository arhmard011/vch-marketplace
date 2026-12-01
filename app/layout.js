import { SUPPORT_WHATSAPP, supportLink } from "@/lib/config";
import "./globals.css";
import Link from "next/link";
import NavLinks from "@/components/NavLinks";
export const metadata = { title: "Vendors Connect Hub (VCH)", description: "Find verified Nigerian vendors in one place. Chat first, pay by transfer, upload your receipt." };
export default function RootLayout({ children }) {
  const admin = SUPPORT_WHATSAPP;
  return (
    <html lang="en"><body>
      <header className="sticky top-0 z-20 bg-vch-green text-white shadow">
        <div className="mx-auto max-w-6xl px-4 pt-3">
          <Link href="/" className="text-lg font-extrabold">VCH <span className="text-vch-gold">Hub</span></Link>
          <div className="mt-1"><NavLinks /></div>
        </div>
      </header>
      <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-6">{children}</main>
      <footer className="mt-10 bg-vch-green px-4 py-8 text-center text-sm text-white/90">
        <p className="font-bold text-vch-gold">Together We Promote, Together We Grow, Together We Succeed.</p>
        <p className="mt-2">Vendors Connect Hub · No payment on this site.</p>
        <div className="mt-3 flex flex-wrap justify-center gap-4 underline">
          <Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/complaint">Report a problem</Link>
          <a target="_blank" rel="noopener noreferrer" href={supportLink("Hi VCH Support, I need help.")}>WhatsApp support</a><a href="mailto:earningsupdate@gmail.com">earningsupdate@gmail.com</a>
        </div>
      </footer>
    </body></html>
  );
}

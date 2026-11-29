import "./globals.css";
import Link from "next/link";
export const metadata={title:"Vendors Connect Hub (VCH)",description:"Find trusted Nigerian vendors in one place. Order on WhatsApp."};
export default function RootLayout({children}){
  const admin=process.env.NEXT_PUBLIC_ADMIN_WHATSAPP;
  return(<html lang="en"><body>
    <header className="sticky top-0 z-20 bg-vch-green text-white shadow">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-extrabold">VCH <span className="text-vch-gold">Hub</span></Link>
        <nav className="flex gap-4 text-sm font-medium">
          <Link href="/products">Products</Link><Link href="/track">Track</Link><Link href="/join">Join</Link><Link href="/login">Login</Link>
        </nav></div></header>
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-6">{children}</main>
    <footer className="mt-10 bg-vch-green px-4 py-8 text-center text-sm text-white/90">
      <p className="font-bold text-vch-gold">Together We Promote, Together We Grow, Together We Succeed.</p>
      <p className="mt-2">Vendors Connect Hub · No payment on this site. Pay only after chatting with the vendor.</p>
      <div className="mt-3 flex flex-wrap justify-center gap-4 underline"><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/complaint">Report a problem</Link><a href={`https://wa.me/${admin}`}>WhatsApp admin</a><a href="mailto:earningsupdate@gmail.com">earningsupdate@gmail.com</a></div>
    </footer></body></html>)}

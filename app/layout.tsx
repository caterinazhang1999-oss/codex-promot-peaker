import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/catalog/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prompt Archive",
  description: "A minimal reference archive for image prompts, product moodboards, and visual direction."
};

const navItems = [
  { href: "/", label: "Index" },
  { href: "/projects", label: "Archive" }
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="app-shell">
          <header className="site-header sticky top-0 z-20">
            <div className="mx-auto flex max-w-[1500px] items-start justify-between px-6 py-5 lg:px-10">
              <div>
                <Link href="/" className="text-[28px] font-medium tracking-[-0.05em]">
                  Search: Prompt
                </Link>
                <p className="mt-2 max-w-xl text-[12px] leading-6 text-black/52">
                  A soft-industrial archive for references, prompt extracts, and grouped visual research.
                </p>
              </div>
              <nav className="flex gap-6 pt-1 text-[12px] uppercase tracking-[0.22em] text-black/55">
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href} className="transition hover:text-black">
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-[1500px] px-6 py-8 lg:px-10 lg:py-10">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}

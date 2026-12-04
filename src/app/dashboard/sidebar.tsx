"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NavIcon, type NavIconName } from "./nav-icon";

type SidebarBrand = { name: string; shortName: string; logoUrl: string | null };
type SidebarItem = { href: string; label: string; icon: NavIconName };

/** The emblem of the grand body, or a monogram while it has none. */
function BrandMark({ brand, size }: { brand: SidebarBrand; size: number }) {
  if (brand.logoUrl) return <Image src={brand.logoUrl} alt={brand.name} width={size} height={size} />;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      className="flex items-center justify-center rounded-full border border-gold font-serif font-semibold text-white"
    >
      {brand.shortName.charAt(0)}
    </span>
  );
}

export function Sidebar({
  items,
  userName,
  roleLabel,
  brand,
  lodgeBadges,
  children,
}: {
  items: SidebarItem[];
  userName: string;
  roleLabel: string;
  /** Name and emblem of the grand body the user belongs to (GLACH, Gran Logia de Marca...). */
  brand: SidebarBrand;
  /** The lodges the user belongs to, rendered by the server (emblem and name). */
  lodgeBadges: ReactNode[];
  /** Slot for the logout button (a server component). */
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-accent px-4 py-3 text-white md:hidden">
        <Link href="/dashboard" aria-label="Inicio">
          <BrandMark brand={brand} size={32} />
        </Link>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="main-nav"
          className="rounded-md border border-white/30 px-3 py-1.5 text-sm"
        >
          {open ? "Cerrar" : "Menú"}
        </button>
      </header>

      <aside
        id="main-nav"
        className={`${open ? "flex" : "hidden"} fixed inset-x-0 bottom-0 top-[56px] z-20 flex-col bg-accent text-white md:inset-y-0 md:right-auto md:top-0 md:flex md:w-64`}
      >
        <Link href="/dashboard" className="hidden flex-col items-center gap-3 px-6 pb-5 pt-8 md:flex" aria-label="Inicio">
          <BrandMark brand={brand} size={72} />
          <span className="text-center font-serif text-lg font-semibold tracking-wide">{brand.shortName}</span>
        </Link>
        <div className="mx-6 hidden h-px bg-gold md:block" aria-hidden />

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-5" aria-label="Principal">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-sm transition ${
                  active
                    ? "border-gold bg-white/10 font-medium"
                    : "border-transparent text-white/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col gap-3 border-t border-white/15 px-5 py-4">
          {lodgeBadges.length > 0 && <div className="flex flex-col gap-2.5">{lodgeBadges}</div>}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{userName}</p>
            <p className="truncate text-xs text-white/70">{roleLabel}</p>
          </div>
          {children}
        </div>
      </aside>
    </>
  );
}

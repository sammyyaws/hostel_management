"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FaBars, FaTimes } from "react-icons/fa";
import { homeFor } from "@/features/auth/authSlice";
import { useUser } from "@/lib/hooks";
import { LinkButton } from "../ui/Button";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const links = [
  { name: "Home", path: "/" },
  { name: "Rooms", path: "/rooms" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const user = useUser();
  const [open, setOpen] = useState(false);

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  const actions = user ? (
    <LinkButton href={homeFor(user.role)}>My portal</LinkButton>
  ) : (
    <>
      <LinkButton href="/login" variant="ghost">
        Sign in
      </LinkButton>
      <LinkButton href="/rooms">Book a room</LinkButton>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              aria-current={isActive(link.path) ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                isActive(link.path)
                  ? "bg-primary-fixed text-primary-ink"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-2 md:flex">{actions}</div>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-control text-xl md:hidden"
          >
            {open ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="border-t border-outline-variant bg-surface-container-lowest px-4 pb-5 pt-3 shadow-lift md:hidden"
          onClick={() => setOpen(false)}
        >
          <nav aria-label="Main" className="grid gap-1">
            {links.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className={`rounded-control px-4 py-3 font-semibold ${
                  isActive(link.path) ? "bg-primary-fixed text-primary-ink" : ""
                }`}
              >
                {link.name}
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid gap-2">{actions}</div>
        </div>
      )}
    </header>
  );
}

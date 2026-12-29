"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { FaBars, FaSignOutAlt, FaTimes } from "react-icons/fa";
import { homeFor, signedOut } from "@/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { baseApi } from "@/services/baseApi";
import Logo from "../layout/Logo";
import ThemeToggle from "../layout/ThemeToggle";
import { PageSkeleton } from "../ui/States";
import NotificationsMenu from "./NotificationsMenu";
import { portals, type PortalName } from "./navigation";

/**
 * Frame for every signed-in page. It keeps people out of portals that are not
 * theirs; the API checks the same roles again on every request.
 */
export default function PortalShell({
  portal,
  children,
}: {
  portal: PortalName;
  children: ReactNode;
}) {
  const { title, role, items } = portals[portal];
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { session, ready } = useAppSelector((state) => state.auth);
  const [open, setOpen] = useState(false);

  const user = session?.user;
  const allowed = user?.role === role;

  useEffect(() => {
    if (!ready || allowed) return;
    router.replace(
      user ? homeFor(user.role) : `/login?next=${encodeURIComponent(pathname)}`
    );
  }, [ready, allowed, user, pathname, router]);

  if (!user || !allowed) {
    return (
      <div className="mx-auto w-full max-w-7xl p-6">
        <PageSkeleton />
      </div>
    );
  }

  const base = items[0].href;
  const isActive = (href: string) =>
    href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`);

  const signOut = () => {
    dispatch(signedOut());
    dispatch(baseApi.util.resetApiState());
    router.replace("/login");
  };

  return (
    <div className="min-h-dvh flex-1 lg:pl-64">
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-primary-container text-on-primary-container transition-transform duration-200 lg:visible lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-18 items-center justify-between px-5">
          <Logo inverse />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center lg:hidden"
          >
            <FaTimes />
          </button>
        </div>

        <nav aria-label={`${title} portal`} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={isActive(href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-control px-4 py-3 text-sm font-semibold transition ${
                isActive(href)
                  ? "bg-on-primary-container text-primary-container"
                  : "opacity-80 hover:bg-on-primary-container/10 hover:opacity-100"
              }`}
            >
              <Icon aria-hidden /> {name}
            </Link>
          ))}
        </nav>

        <div className="border-t border-on-primary-container/15 p-3">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-control px-4 py-3 text-sm font-semibold opacity-80 hover:bg-on-primary-container/10 hover:opacity-100"
          >
            <FaSignOutAlt aria-hidden /> Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-18 items-center justify-between gap-4 border-b border-outline-variant bg-surface-container-lowest/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-control border border-outline-variant lg:hidden"
          >
            <FaBars />
          </button>
          <span className="font-bold">{title} portal</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <NotificationsMenu />
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-on-primary"
          >
            {(user.full_name || user.email).charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-44 truncate text-sm font-semibold sm:block">
            {user.full_name || user.email}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}

import Image from "next/image";
import { Suspense, type ReactNode } from "react";
import Logo from "@/app/components/layout/Logo";
import ThemeToggle from "@/app/components/layout/ThemeToggle";
import { brand } from "@/config/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden lg:block">
        <Image
          src={brand.home.image}
          alt=""
          fill
          preload
          sizes="55vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
        <div className="sticky top-0 flex h-dvh flex-col justify-end p-12 text-white">
          <p className="max-w-md text-3xl font-extrabold leading-tight tracking-tight">
            {brand.home.title}
          </p>
          <p className="mt-3 max-w-md text-white/85">{brand.tagline}</p>
        </div>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Suspense>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}

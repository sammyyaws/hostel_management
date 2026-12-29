import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";

export default function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label={`${brand.name} home`}>
      {brand.logo ? (
        <Image src={brand.logo} alt="" width={36} height={36} className="h-9 w-auto" />
      ) : (
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-control bg-secondary text-lg font-extrabold text-on-secondary"
        >
          {brand.shortName.charAt(0)}
        </span>
      )}
      <span
        className={`text-lg font-extrabold tracking-tight ${
          inverse ? "text-on-primary-container" : "text-on-surface"
        }`}
      >
        {brand.name}
      </span>
    </Link>
  );
}

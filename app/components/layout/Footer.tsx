import Link from "next/link";
import { brand } from "@/config/brand";
import Logo from "./Logo";

const columns = [
  {
    title: "Explore",
    links: [
      ["Rooms", "/rooms"],
      ["About", "/about"],
      ["Contact", "/contact"],
    ],
  },
  {
    title: "Account",
    links: [
      ["Sign in", "/login"],
      ["Create account", "/signup"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-primary-container text-on-primary-container">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
        <div>
          <Logo inverse />
          <p className="mt-4 max-w-xs text-sm opacity-80">{brand.description}</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-bold">{column.title}</h2>
            <ul className="mt-3 space-y-2.5 text-sm">
              {column.links.map(([name, path]) => (
                <li key={path}>
                  <Link href={path} className="opacity-80 hover:underline hover:opacity-100">
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="text-sm">
          <h2 className="font-bold">Visit us</h2>
          <address className="mt-3 space-y-1 not-italic opacity-80">
            {brand.contact.address.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="pt-2">{brand.contact.phone}</p>
            <p className="break-words">{brand.contact.email}</p>
          </address>
        </div>
      </div>
      <p className="border-t border-on-primary-container/15 px-4 py-5 text-center text-xs opacity-75">
        © {new Date().getFullYear()} {brand.name}. All rights reserved.
      </p>
    </footer>
  );
}

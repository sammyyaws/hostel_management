import { LinkButton } from "./components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm font-bold text-primary-ink">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 max-w-sm text-on-surface-variant">
        The page may have moved, or the link may be incorrect.
      </p>
      <LinkButton href="/" className="mt-7">
        Go to the homepage
      </LinkButton>
    </main>
  );
}

import Image from "next/image";
import { FaBed } from "react-icons/fa";

/**
 * Fills its parent (which must be `relative`). Uploaded photos live on the
 * client's own backend, so they are served as they are instead of resized here.
 */
export default function Photo({ src, alt }: { src?: string | null; alt: string }) {
  if (!src) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-primary-fixed text-primary-ink">
        <FaBed className="text-4xl" aria-hidden />
        <span className="text-xs font-semibold">Photos coming soon</span>
      </div>
    );
  }
  return <Image src={src} alt={alt} fill unoptimized className="object-cover" />;
}

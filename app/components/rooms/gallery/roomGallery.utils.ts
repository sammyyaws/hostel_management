import type { Room } from "@/types/api";
import type { GalleryCategory, GallerySlide } from "./roomGallery.types";

export function buildRoomGallery(room: Room): GallerySlide[] {
  const photos = (urls: string[], category: GalleryCategory): GallerySlide[] =>
    urls.map((src, index) => ({
      id: `${category}-${index}`,
      src,
      type: "image",
      category,
      title: `${room.room_code} ${category.toLowerCase()} photo ${index + 1}`,
    }));

  return [
    ...photos(room.bedroom_photos, "Bedroom"),
    ...photos(room.kitchen_photos, "Kitchen"),
    ...photos(room.washroom_photos, "Washroom"),
    ...(room.room_video
      ? [
          {
            id: "video",
            src: room.room_video,
            type: "video" as const,
            category: "Video Tour" as const,
            title: `${room.room_code} video tour`,
          },
        ]
      : []),
  ];
}

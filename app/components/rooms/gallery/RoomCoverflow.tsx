"use client";

import { EffectCoverflow, Keyboard, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/navigation";
import type { GallerySlide } from "./roomGallery.types";

export default function RoomCoverflow({ slides }: { slides: GallerySlide[] }) {
  return (
    <div className="overflow-hidden">
      <Swiper
        modules={[EffectCoverflow, Navigation, Keyboard]}
        effect="coverflow"
        centeredSlides
        slidesPerView="auto"
        grabCursor
        navigation
        keyboard={{ enabled: true }}
        coverflowEffect={{ rotate: 30, stretch: 0, depth: 160, modifier: 1, slideShadows: false }}
        className="room-coverflow"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id} className="room-coverflow-slide">
            {slide.type === "video" ? (
              <video src={slide.src} controls playsInline preload="metadata" aria-label={slide.title} />
            ) : (
              // Photos are hosted by each client's own backend.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={slide.src} alt={slide.title} draggable={false} />
            )}
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

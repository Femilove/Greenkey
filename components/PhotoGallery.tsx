"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * The listing's photos with previous/next arrows. The first photo is shown first.
 * If the owner added a video, it is the last item: guests reach it by pressing the next arrow
 * after the final photo.
 */
export default function PhotoGallery({
  images,
  alt,
  videoSources,
  poster,
}: {
  images: string[];
  alt: string;
  videoSources?: { src: string; type: string }[]; // ways to play the video, best first
  poster?: string; // still picture shown before it plays
}) {
  const [index, setIndex] = useState(0);
  const count = images.length + (videoSources?.length ? 1 : 0);
  const onVideo = !!videoSources?.length && index === images.length;
  const src = images[index] ?? images[0];
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  return (
    <div className="photo-gallery">
      {onVideo ? (
        <video
          key="listing-video"
          className="photo-gallery-video"
          poster={poster}
          controls
          playsInline
          preload="metadata"
        >
          {videoSources?.map((s) => (
            <source key={s.src} src={s.src} type={s.type} />
          ))}
        </video>
      ) : (
        <Image
          key={src}
          unoptimized={src.endsWith(".gif")}
          src={src}
          alt={alt}
          width={900}
          height={480}
          priority={index === 0}
          className="photo-gallery-image"
        />
      )}
      {count > 1 && (
        <>
          <button
            type="button"
            className="photo-gallery-arrow photo-gallery-prev"
            aria-label="Previous"
            onClick={() => go(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="photo-gallery-arrow photo-gallery-next"
            aria-label="Next"
            onClick={() => go(1)}
          >
            ›
          </button>
          <span
            className={`photo-gallery-count${onVideo ? " photo-gallery-count-top" : ""}`}
            aria-live="polite"
          >
            {onVideo ? "Video" : `${index + 1} / ${count}`}
          </span>
        </>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [activeImage, setActiveImage] = useState(0);

  return (
    <div className="product-gallery">
      <div className="product-gallery-main">
        <Image
          src={images[activeImage]}
          alt={`${title} view ${activeImage + 1}`}
          fill
          priority
          unoptimized
          sizes="(max-width: 800px) calc(100vw - 40px), 620px"
        />
      </div>

      {images.length > 1 && (
        <div className="product-gallery-thumbnails" aria-label={`${title} image gallery`}>
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={index === activeImage ? "is-active" : ""}
              aria-label={`Show ${title} view ${index + 1}`}
              aria-pressed={index === activeImage}
              onClick={() => setActiveImage(index)}
            >
              <Image
                src={image}
                alt=""
                fill
                unoptimized
                sizes="72px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

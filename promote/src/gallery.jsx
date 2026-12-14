import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
} from "lucide-react";
import { Modal } from "./lib";
import { Tilt } from "./ui";
export function PortfolioGallery({ business }) {
  const images = (business.gallery || []).filter((image) => image.url),
    [selected, setSelected] = useState(null),
    touch = useRef(null);
  const move = (direction) =>
    setSelected((index) => (index + direction + images.length) % images.length);
  useEffect(() => {
    if (selected === null || !images.length) return;
    const key = (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setSelected((index) => (index + 1) % images.length);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSelected((index) => (index - 1 + images.length) % images.length);
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [selected, images.length]);
  if (!images.length) return null;
  const image = selected === null ? null : images[selected % images.length];
  return (
    <>
      <div className="gallery-grid">
        {images.map((item, index) => (
          <Tilt as="figure" max={5} key={item.url + "-" + index}>
            <button
              className="portfolio-image"
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`View ${item.caption || "portfolio image " + (index + 1)}`}
            >
              <img
                src={item.url}
                alt={
                  item.caption ||
                  `${business.name} portfolio image ${index + 1}`
                }
                loading="lazy"
                onError={(event) =>
                  event.currentTarget.parentElement.classList.add(
                    "image-failed",
                  )
                }
              />
              <span className="portfolio-image-error">
                <ImageIcon size={27} />
                Image unavailable
              </span>
              <span className="portfolio-caption">
                {item.caption || "A moment worth sharing"}
                <ArrowUpRight size={17} />
              </span>
            </button>
          </Tilt>
        ))}
      </div>
      {image && (
        <Modal
          title={image.caption || "A closer look"}
          wide
          onClose={() => setSelected(null)}
        >
          <div className="portfolio-lightbox">
            <div
              className="portfolio-lightbox-stage"
              onTouchStart={(event) =>
                (touch.current = event.touches[0].clientX)
              }
              onTouchEnd={(event) => {
                if (touch.current === null) return;
                const delta = event.changedTouches[0].clientX - touch.current;
                if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
                touch.current = null;
              }}
            >
              <img src={image.url} alt={image.caption || "Portfolio image"} />
            </div>
            <div className="portfolio-lightbox-controls">
              <button
                onClick={() => move(-1)}
                disabled={images.length === 1}
                aria-label="Previous photo"
              >
                <ChevronLeft size={20} />
              </button>
              <span>
                {(selected % images.length) + 1} / {images.length}
                <small>Swipe or use the arrow keys</small>
              </span>
              <button
                onClick={() => move(1)}
                disabled={images.length === 1}
                aria-label="Next photo"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

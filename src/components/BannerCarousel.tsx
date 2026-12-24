import {useEffect, useState} from 'react';
import {ArrowRight, ChevronLeft, ChevronRight} from 'lucide-react';
import {BannerSlide, ProductCategory} from '../types';
import {ProductImage} from './ProductImage';

interface BannerCarouselProps {
  slides: BannerSlide[];
  onSelectCategory: (category: ProductCategory) => void;
}

const AUTO_INTERVAL_MS = 4000;

export function BannerCarousel({slides, onSelectCategory}: BannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const current = slides[activeIndex];

  return (
    <div
      className="relative w-full max-w-[620px] aspect-[620/340] overflow-hidden rounded-xl bg-neutral-900 select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured NNN collections"
    >
      {slides.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <ProductImage
              src={slide.image}
              alt={slide.title}
              className="h-full w-full"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-medium text-white/85">
                  {slide.eyebrow}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-white/75">
                  {String(idx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
              </div>

              <div className="max-w-[68%] sm:max-w-[60%]">
                <h2 className="font-display text-xl sm:text-3xl font-semibold leading-[1.1] tracking-tight text-white [text-wrap:balance]">
                  {slide.title}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-white/85 leading-snug line-clamp-2">
                  {slide.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectCategory(slide.category)}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-semibold text-neutral-900 hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>{slide.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="h-3" aria-hidden="true" />
            </div>
          </div>
        );
      })}

      {/* Controls */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous banner"
        className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Next banner"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Slide indicators */}
      <div className="absolute bottom-3.5 left-5 sm:left-7 right-5 sm:right-7 z-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Select banner slide">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show banner ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>

        <span className="hidden sm:inline font-mono text-[10px] tabular-nums text-white/75">
          {current?.category} · Auto
        </span>
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";

import { ENABLE_TRY_ON_STUDIO } from "../tryon/tryOnFlags";
import { SF_ASSETS, SF_HERO_PICTURE } from "./storefront-assets";

/**
 * Editorial hero. The Figma frame is 1440x858; the height tracks that ratio and
 * is capped to the viewport. The photograph is centred, so on narrow portrait
 * screens the three models stay in frame.
 */
export function StorefrontHero() {
  return (
    <section
      aria-label="GVRZE collection"
      className="sf-hero relative isolate h-[clamp(520px,59.58vw,100svh)] overflow-hidden bg-[#d4d4d4]"
    >
      <h1 className="sr-only">Gstore — premium streetwear</h1>

      <picture className="absolute inset-0 -z-10 block h-full w-full">
        <source type="image/avif" srcSet={SF_HERO_PICTURE.srcSetAvif} sizes={SF_HERO_PICTURE.sizes} />
        <source type="image/webp" srcSet={SF_HERO_PICTURE.srcSetWebp} sizes={SF_HERO_PICTURE.sizes} />
        <img
          src={SF_ASSETS.hero.src}
          srcSet={SF_HERO_PICTURE.srcSetJpg}
          sizes={SF_HERO_PICTURE.sizes}
          width={SF_ASSETS.hero.width}
          height={SF_ASSETS.hero.height}
          alt="Three models in GVRZE graphic tees: sky-blue wave design, dusty rose back print, and cream chest wordmark"
          fetchPriority="high"
          decoding="async"
          loading="eager"
          className="sf-hero-photo mx-auto block h-full w-full max-w-full object-cover object-center"
        />
      </picture>

      <img
        src={SF_ASSETS.heroFade.src}
        width={SF_ASSETS.heroFade.width}
        height={SF_ASSETS.heroFade.height}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[16%] min-h-24 w-full object-cover"
      />

      {/* CTA row — Shop Now; Try-On Studio is gated until launch. */}
      <div className="absolute bottom-[clamp(20px,2.8vw,40px)] left-1/2 flex -translate-x-1/2 items-end gap-6">
        <Link
          to="/geostore/browse"
          className="group/shop inline-flex min-h-11 flex-col items-center justify-center gap-1.5 text-[16px] font-semibold text-white"
        >
          <span>Shop Now</span>
          <img
            src={SF_ASSETS.heroUnderline.src}
            width={SF_ASSETS.heroUnderline.width}
            height={SF_ASSETS.heroUnderline.height}
            alt=""
            aria-hidden="true"
            className="h-px w-[83px] transition-[width] duration-300 group-hover/shop:w-[110px] motion-reduce:transition-none"
          />
        </Link>

        {ENABLE_TRY_ON_STUDIO ? (
          <>
            <span className="mb-1.5 inline-block h-5 w-px bg-white/30" aria-hidden="true" />
            <Link
              to="/geostore/try-on"
              className="group/tryon inline-flex min-h-11 flex-col items-center justify-center gap-1.5 text-[16px] font-semibold text-white"
              aria-label="Open Try-On Studio"
            >
              <span>Try-On Studio</span>
              <img
                src={SF_ASSETS.heroUnderline.src}
                width={SF_ASSETS.heroUnderline.width}
                height={SF_ASSETS.heroUnderline.height}
                alt=""
                aria-hidden="true"
                className="h-px w-[110px] transition-[width] duration-300 group-hover/tryon:w-[140px] motion-reduce:transition-none"
              />
            </Link>
          </>
        ) : null}
      </div>
    </section>
  );
}

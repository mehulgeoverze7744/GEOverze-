import cartographerCap from "@/assets/geostore/cartographer-cap.jpg";
import celestialMeridianMug from "@/assets/geostore/celestial-meridian-mug-studio-main.jpg";
import continentStickerSet from "@/assets/geostore/continent-sticker-set.jpg";
import crystalEarthGlobe from "@/assets/geostore/crystal-earth-globe-studio.jpg";
import deskGlobeMini from "@/assets/geostore/desk-globe-mini.jpg";
import atlasEncyclopedia from "@/assets/geostore/atlas-encyclopedia.jpg";
import blueOceanGlobe from "@/assets/geostore/blue-ocean-globe-studio.jpg";
import differentByDefault from "@/assets/geostore/different-by-default.jpg";
import expeditionEnamelMug from "@/assets/geostore/expedition-enamel-mug.jpg";
import flagStickerPack from "@/assets/geostore/flag-sticker-pack.jpg";
import goldenAtlasMug from "@/assets/geostore/golden-atlas-mug-studio-main.jpg";
import hoodieExploreTheUnknown from "@/assets/geostore/hoodie-explore-the-unknown.jpg";
import mainCharacterEnergy from "@/assets/geostore/main-character-energy.jpg";
import offTheMap from "@/assets/geostore/off-the-map.jpg";
import oldWorldMug from "@/assets/geostore/old-world-mug.jpg";
import orbitalHorizonMug from "@/assets/geostore/orbital-horizon-mug-studio-front.jpg";
import polarBeanie from "@/assets/geostore/polar-beanie.jpg";
import rewardAstronomerAvatar from "@/assets/geostore/reward-astronomer-avatar.jpg";
import rewardDeepSpaceTheme from "@/assets/geostore/reward-deep-space-theme.jpg";
import rewardGtaVi from "@/assets/geostore/reward-gta-vi.jpg";
import rewardIphoneDuo from "@/assets/geostore/reward-iphone-duo.jpg";
import rewardNavigatorAvatar from "@/assets/geostore/reward-navigator-avatar.jpg";
import rewardPs5 from "@/assets/geostore/reward-ps5.jpg";
import rewardSandstoneTheme from "@/assets/geostore/reward-sandstone-theme.jpg";
import terraContourMug from "@/assets/geostore/terra-contour-mug-studio-main.jpg";
import theRandomArchive from "@/assets/geostore/the-random-archive.jpg";
import vintageWorldGlobe from "@/assets/geostore/vintage-world-globe-studio.jpg";

import { merchProductById } from "@/features/marketing/data/geostoreMerch";

import { parentSlugFromColorVariant } from "../storefront/storefront-basics-color-variants.ts";
import { storefrontTeeById } from "../storefront/storefront-product-data";

/** Product photography overrides for Gstore cards (slug-keyed). */
export type ProductImage = {
  src: string;
  alt: string;
  /** When true, catalogue cards cover the frame instead of letterboxing. */
  fillFrame?: boolean;
  objectPosition?: string;
};

export const GLOBE_PRODUCT_SLUGS = [
  "crystal-earth-globe",
  "vintage-world-globe",
  "blue-ocean-globe",
] as const;

export function isGlobeProductSlug(slug: string): boolean {
  return (GLOBE_PRODUCT_SLUGS as readonly string[]).includes(slug);
}

const PRODUCT_IMAGES: Readonly<Record<string, ProductImage>> = {
  "cartographer-cap": {
    src: cartographerCap,
    alt: "GVRZE Cartographer Cap — charcoal six-panel cap with bronze compass emblem",
  },
  "polar-beanie": {
    src: polarBeanie,
    alt: "GVRZE Polar Beanie — black ribbed wool beanie with bronze emblem",
  },
  "old-world-mug": {
    src: oldWorldMug,
    alt: "GVRZE Old World Mug — glazed ceramic with antique world map projection",
  },
  "expedition-enamel-mug": {
    src: expeditionEnamelMug,
    alt: "GVRZE Expedition Enamel Mug — camp-grade enamel with bronze rim",
  },
  "orbital-horizon-mug": {
    src: orbitalHorizonMug,
    alt: "GVRZE Orbital Horizon Mug — deep charcoal ceramic with a planetary arc and orbital lines",
    fillFrame: true,
  },
  "celestial-meridian-mug": {
    src: celestialMeridianMug,
    alt: "GVRZE Celestial Meridian Mug — charcoal ceramic with sweeping orbital lines and a star motif",
    fillFrame: true,
  },
  "terra-contour-mug": {
    src: terraContourMug,
    alt: "GVRZE Terra Contour Mug — dark ceramic with topographic contour lines and bronze detailing",
    fillFrame: true,
  },
  "golden-atlas-mug": {
    src: goldenAtlasMug,
    alt: "GVRZE Golden Atlas Mug — bronze world map on deep charcoal ceramic",
    fillFrame: true,
  },
  "flag-sticker-pack": {
    src: flagStickerPack,
    alt: "GVRZE Flag Sticker Pack — fifty die-cut weatherproof vinyl flag stickers",
    fillFrame: true,
  },
  "continent-sticker-set": {
    src: continentStickerSet,
    alt: "GVRZE Continent Sticker Set — seven matte-finish landmass stickers",
    fillFrame: true,
  },
  "different-by-default": {
    src: differentByDefault,
    alt: "GVRZE DIFFERENT BY DEFAULT sticker collection — full die-cut sheet on white",
  },
  "off-the-map": {
    src: offTheMap,
    alt: "GVRZE OFF THE MAP sticker collection — full travel and exploration sheet on white",
  },
  "main-character-energy": {
    src: mainCharacterEnergy,
    alt: "GVRZE MAIN CHARACTER ENERGY sticker collection — full expressive sheet on white",
  },
  "the-random-archive": {
    src: theRandomArchive,
    alt: "GVRZE THE RANDOM ARCHIVE sticker collection — full lifestyle sheet on white",
  },
  "field-notebook": {
    src: atlasEncyclopedia,
    alt: "GVRZE Atlas Encyclopedia — black hardcover atlas with gold world map",
  },
  "desk-globe-mini": {
    src: deskGlobeMini,
    alt: "GVRZE Mini Desk Globe — 12 cm desk globe with a bronze meridian",
  },
  "crystal-earth-globe": {
    src: crystalEarthGlobe,
    alt: "GVRZE Crystal Earth Globe — acrylic globe with detailed world map and golden meridian",
    fillFrame: true,
    objectPosition: "50% 50%",
  },
  "vintage-world-globe": {
    src: vintageWorldGlobe,
    alt: "GVRZE Vintage World Globe — classic political globe with wooden base",
    fillFrame: true,
    objectPosition: "50% 50%",
  },
  "blue-ocean-globe": {
    src: blueOceanGlobe,
    alt: "GVRZE Blue Ocean Globe — modern blue ocean globe with wooden base",
    fillFrame: true,
    objectPosition: "50% 50%",
  },
  "explore-the-unknown": {
    src: hoodieExploreTheUnknown,
    alt: "GVRZE Explore The Unknown Hoodie — black hoodie with world map and compass artwork",
  },
  "gta-vi": {
    src: rewardGtaVi,
    alt: "Grand Theft Auto VI — official Jason and Lucia rooftop artwork from Rockstar Games",
    fillFrame: true,
  },
};

/** Artwork for the Gstore Rewards shelf cards only. */
const REWARD_SHELF_IMAGES: Readonly<Record<string, ProductImage>> = {
  "avatar-navigator": {
    src: rewardNavigatorAvatar,
    alt: "Navigator Avatar — astronaut on a rocky ridge watching Earth rise at sunset",
    fillFrame: true,
  },
  "avatar-astronomer": {
    src: rewardAstronomerAvatar,
    alt: "Astronomer Avatar — astronaut beneath the Milky Way above a sea of clouds",
    fillFrame: true,
  },
  "theme-deep-space": {
    src: rewardDeepSpaceTheme,
    alt: "Deep Space Theme — night-side Earth, moon and asteroid field against the Milky Way",
    fillFrame: true,
  },
  "theme-sandstone": {
    src: rewardSandstoneTheme,
    alt: "Sandstone Theme — desert rock spires glowing in warm sunset light",
    fillFrame: true,
  },
  "iphone-duo": {
    src: rewardIphoneDuo,
    alt: "iPhone Duo — paired midnight devices against a concrete studio wall",
    fillFrame: true,
    objectPosition: "50% 50%",
  },
  ps5: {
    src: rewardPs5,
    alt: "PS5 Black Edition — console and DualSense in a bronze-lit studio field",
    fillFrame: true,
    objectPosition: "68% 50%",
  },
  // Official Jason and Lucia rooftop key art from https://www.rockstargames.com/VI/media/artwork-wallpapers
  "gta-vi": {
    src: rewardGtaVi,
    alt: "Grand Theft Auto VI — official Jason and Lucia rooftop artwork from Rockstar Games",
    fillFrame: true,
    objectPosition: "50% 42%",
  },
};

export function rewardShelfImageForSlug(slug: string): ProductImage | undefined {
  return REWARD_SHELF_IMAGES[slug];
}

function storefrontSignatureCardImage(slug: string): ProductImage | undefined {
  const tee = storefrontTeeById(slug);
  if (!tee) return undefined;
  const isBasicsColourVariant = Boolean(parentSlugFromColorVariant(slug));
  return {
    src: tee.image.src,
    alt: tee.image.alt,
    fillFrame: true,
    objectPosition: isBasicsColourVariant ? "center top" : undefined,
  };
}

export function productImageForSlug(slug: string): ProductImage | undefined {
  const mapped = PRODUCT_IMAGES[slug];
  if (mapped) return mapped;
  const merch = merchProductById(slug);
  if (merch) return { src: merch.image, alt: merch.alt, fillFrame: true };
  return storefrontSignatureCardImage(slug);
}
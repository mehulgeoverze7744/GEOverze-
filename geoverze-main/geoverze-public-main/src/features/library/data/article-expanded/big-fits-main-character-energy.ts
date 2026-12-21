import type { ArticleBlock } from "@/features/library/data/articles";
import { FASHION_IMG } from "../fashion-images";

export const BLOCKS: readonly ArticleBlock[] = [
  {
    kind: "paragraph",
    text: "The current street uniform is not trying to disappear into the crowd. It is trying to occupy space on purpose. Boxy tees that hang off the shoulder, denim that pools at the trainer, jackets cut like they were borrowed from someone two sizes up — this is the silhouette that has quietly replaced the skinny-everything decade. Call it main-character energy if you want. The more useful way to read it is proportion. Oversized clothing is a design language: volume, drape, and the gap between the body and the cloth. When that language is spoken well, the fit looks intentional. When it is spoken badly, it looks like laundry day.",
  },
  {
    kind: "paragraph",
    text: "This is not a brand-new idea. Hip-hop in the 1990s made roomy tees, baggy jeans and team jerseys a public uniform. Skate culture needed fabric that could survive a fall. Japanese street labels such as A Bathing Ape and Undercover treated oversized graphics as architecture, not decoration. What changed in the 2010s was the luxury translation. Demna’s Vetements collections, then Balenciaga, took the slouch of a souvenir hoodie and put it on a runway. Fear of God stretched the American church-hoodie into eveningwear. Yeezy made the empty, heavy tee a global default. By the time TikTok started calling every loose outfit “the fit,” the silhouette had already been through subculture, luxury, and the high street.",
  },
  { kind: "heading", id: "how-oversized-evolved", text: "How oversized fashion actually evolved" },
  {
    kind: "paragraph",
    text: "Oversized clothing keeps returning because it solves a problem fitted clothing cannot: it lets the wearer control how much of themselves they show. A skinny jean announces the body. A wide-leg jean announces the stance. That difference matters in cities, on campuses, and on camera. Streetwear has always been as much about how you stand still as how you move. The 2014–2017 Vetements moment mattered because it made that stance expensive. Suddenly a hoodie that looked two sizes too big was not a mistake; it was a cut. High-street copies followed, as they always do, and the silhouette leaked into school uniforms, office-casual Fridays, and airport outfits.",
  },
  {
    kind: "list",
    items: [
      "1990s hip-hop and skatewear treated volume as attitude and function, not sloppiness.",
      "Japanese street labels made oversized graphics a composition problem: where does the print sit on a big canvas?",
      "2010s luxury (Vetements, Balenciaga, Fear of God) industrialised the slouch.",
      "2020s streetwear absorbed that cut as default: boxy tees, carpenter jeans, and trainers that can hold the hem.",
    ],
  },
  {
    kind: "image",
    art: "fashion-boxy-tee",
    caption:
      "A relaxed hoodie against a city grid — volume first, branding second. The oversized top works when the rest of the outfit has an edge.",
    externalSrc: FASHION_IMG.body.boxyTee,
    credit: "Tyler Nix / Pexels",
  },
  { kind: "heading", id: "proportion-and-style", text: "Proportion is the whole outfit" },
  {
    kind: "paragraph",
    text: "Personal style in oversized clothing is not about buying the largest size on the rack. It is about one tight measurement and one loose one. If the tee is huge, the shoe needs presence — a chunky sneaker, a boot with a welt, something the eye can land on. If the jeans are wide, the jacket can be shorter, or the waist can be cinched. Stylists talk about “balance” because the camera, and the pavement, punish two big volumes stacked with no break. The people who look unstructured are usually wearing three oversized pieces and no structure at all: no shoe, no belt, no defined shoulder.",
  },
  {
    kind: "callout",
    variant: "key-idea",
    text: "Pick one hero volume. If the jeans are the story, keep the top simpler. If the tee is the story, give the hem somewhere to stop — a boot, a stacked sock, a visible shoe.",
  },
  {
    kind: "paragraph",
    text: "There is also a cultural reason the silhouette stuck. After a decade of performance bodies and stretch denim, a lot of people wanted clothes that did not require a body to justify them. Oversized pieces are more forgiving in heat, in transit, and in photographs taken from a high angle on a phone. They photograph as attitude even when the wearer is standing still. That is the main-character trick: the clothes do some of the posing for you.",
  },
  { kind: "heading", id: "baggy-denim-tees", text: "Baggy denim, boxy tees, relaxed silhouettes" },
  {
    kind: "paragraph",
    text: "Baggy denim in 2026 is not the same as 2003 JNCO cosplay, even when the internet pretends it is. The current cut is usually a straight or slight taper from a dropped crotch or a carpenter workwear pattern — think Levi’s 568 Stay Loose, Dickies 874s worn long, or Japanese wide-leg selvedge rather than a costume triangle. The wash matters as much as the width. A clean indigo wide-leg reads editorial. A whiskered, destroyed pair reads costume unless the rest of the outfit is extremely quiet.",
  },
  {
    kind: "image",
    art: "fashion-oversized-denim",
    caption:
      "Denim is still the backbone of the uniform. Width, wash and rise do more work than logos.",
    externalSrc: FASHION_IMG.body.oversizedDenim,
    credit: "Pixabay / Pexels",
  },
  {
    kind: "paragraph",
    text: "The boxy tee is the other half of the uniform. A good one has a square shoulder, a short-to-regular length (not a dress), and a neckline that does not collapse. Heavyweight cotton — 220gsm and up — is why some ₹1,500 tees look like sleepwear and some ₹2,000 tees look like design. Print placement is the other tell. A small chest mark sits on a boxy tee like a stamp. A huge back graphic needs the extra canvas. That is why so many contemporary street labels, including GVRZE’s own graphic programme, design for the back: oversized clothing is a billboard you wear while walking away.",
  },
  {
    kind: "facts",
    title: "A practical oversized kit",
    facts: [
      { label: "Tee", value: "Boxy, heavyweight, hem at hip — not mid-thigh" },
      { label: "Denim", value: "Straight or wide, break at the shoe, belt optional but useful" },
      { label: "Outer", value: "One structured piece: coach jacket, cropped bomber, or chore coat" },
      { label: "Shoe", value: "Chunky sneaker or boot so the hem has a destination" },
    ],
  },
  { kind: "heading", id: "layering", text: "Layering without looking like a pile" },
  {
    kind: "paragraph",
    text: "Layering oversized clothes is a density problem. Two heavy pieces fight. The working formula is thin-under-thick or short-over-long. A fitted long-sleeve under a boxy tee. A mesh vest over a hoodie. A cropped jacket over a long tee so the hip still shows. Japanese street style has been doing this for decades: the inner layer defines the body, the outer layer defines the outline. Western streetwear often skips the inner layer and wonders why the outline looks accidental.",
  },
  {
    kind: "list",
    items: [
      "Keep one layer close to the body so the big piece has a reference point.",
      "Crop or tuck something — a jacket hem, a tee corner, a visible belt — so the waist is not a mystery.",
      "Avoid stacking three hoodies. That is not layering; that is insulation.",
      "Let colour do work: a muted base with one loud graphic reads cleaner than four competing prints.",
    ],
  },
  { kind: "heading", id: "identity", text: "Streetwear as identity, not costume" },
  {
    kind: "paragraph",
    text: "Clothes this large are easy to hide in, which is why some people treat oversized fashion as a refusal to be seen. The more interesting use is the opposite. A graphic tee is a public sentence. A pair of wide cargos says you are willing to look a little extra on a Tuesday. Streetwear has always been a membership card — to a scene, a city, a soundtrack. The current uniform just happens to be roomy. That is why forcing slang into every outfit caption misses the point. The identity is in the cut, the shoe, and whether the clothes look like they belong to you.",
  },
  {
    kind: "quote",
    text: "The fit is not the size on the label. The fit is whether the silhouette still has a decision in it.",
    attribution: "GVRZE Studio",
  },
  { kind: "heading", id: "balanced-outfits", text: "How to keep the uniform from falling apart" },
  {
    kind: "paragraph",
    text: "Start with the shoe. If the sneaker is flat and skinny, wide trousers will swallow it and the whole look sinks. Then set the rise of the trouser — a higher rise with a tucked or half-tucked tee will look more “styled” than a low, sliding waistband. Then pick the tee length. If it covers the entire pocket of the jean, size down or get it shortened. Tailoring an oversized piece is not a contradiction; it is how luxury customers already wear them. Finally, add one sharp object: glasses, a ring, a bag with a hard line. Soft clothes need a hard accent.",
  },
  {
    kind: "dualCompare",
    title: "Unstructured vs. composed",
    leftTitle: "Looks accidental",
    leftItems: [
      "Three oversized layers, no shoe presence",
      "Hem covering the entire trainer",
      "Belt loops empty and waist sliding",
      "Every print competing at once",
    ],
    rightTitle: "Looks composed",
    rightItems: [
      "One hero volume, one defined edge",
      "Hem breaking on the shoe",
      "Waist implied by a belt, tuck, or cropped jacket",
      "One graphic, everything else quieter",
    ],
  },
  {
    kind: "paragraph",
    text: "Heat changes the brief. An oversized tee in a dry winter city is easy. The same tee in a humid afternoon needs a fabric that does not cling and a length that still moves air. That is why heavyweight cotton is not automatically better, even if it photographs better. A 180gsm boxy tee with a strong shoulder can beat a 280gsm sleepshirt in real weather. Streetwear that only works in an air-conditioned mall is not streetwear. It is a fitting-room illusion. Try the fit standing, walking, and sitting on a low stool — the three poses the clothes will actually live in.",
  },
  { kind: "heading", id: "conclusion", text: "The uniform is a tool" },
  {
    kind: "paragraph",
    text: "Oversized streetwear survived because it is useful, photogenic, and culturally loaded — not because a single season declared baggy jeans “back.” The new street uniform is a set of proportions you can tune: more volume on top, more volume below, or a clean break in the middle. Main-character energy is just what it looks like when those decisions are visible. Wear the space. Just do not forget the outline.",
  },
  {
    kind: "callout",
    variant: "key-idea",
    text: "If the outfit could be explained in one sentence — “wide jean, boxy tee, heavy shoe” — you are already ahead of most of the timeline.",
  },
];

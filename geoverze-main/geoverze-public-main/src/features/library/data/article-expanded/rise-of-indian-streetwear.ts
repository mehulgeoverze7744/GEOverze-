import type { ArticleBlock } from "@/features/library/data/articles";
import { FASHION_IMG } from "../fashion-images";

export const BLOCKS: readonly ArticleBlock[] = [
  {
    kind: "paragraph",
    text: "Indian streetwear is not a delayed copy of New York in 1994, and it is not a moodboard of palaces and paisley. It is a set of independent labels, city scenes and online communities that have spent the last decade and a half proving you can build a graphic language here — in Delhi, Mumbai, Bengaluru, and a hundred smaller internets — without waiting for a Western stamp. The clothes look like streetwear because the problems are the same: how to be seen in a crowd, how to belong to a music scene, how to make a tee that does not feel like uniform merchandise. The references are local even when the silhouette is global.",
  },
  {
    kind: "paragraph",
    text: "That distinction matters, because coverage of “Indian fashion” still slides too easily toward couture weeks or bridal tropes. Those industries exist and they are serious. They are not this story. This story is Huemn in Delhi, NorBlack NorWhite’s print world, Almost Gods in Mumbai, Urban Monkey’s caps, VegNonVeg’s sneaker culture, Bonkers Corner’s internet-native graphics, Bloni’s material experiments. Named rooms, not a vibe. The next wave is already wearing them on metro platforms and in Discord servers at the same time.",
  },
  { kind: "heading", id: "how-it-grew", text: "How the scene actually grew" },
  {
    kind: "paragraph",
    text: "Huemn, founded in Delhi in 2012 by Pranav Mishra and Shyma Shetty, is a useful origin point because it treated Indian streetwear as design, not as novelty export. The brand’s shows and campaigns argued that a hoodie could carry the same cultural weight as a more “traditional” garment without quoting either as costume. NorBlack NorWhite, started by Sandeep Alawadi and Mriga Kapadiya, built a different lane: art-led prints and community, with one foot in Mumbai and another in a global indie circuit. These were not the only beginnings, but they are checkable ones. They also predate the moment when every campus had a drop-culture group chat.",
  },
  {
    kind: "paragraph",
    text: "Sneaker culture gave the clothes a hangout. VegNonVeg, which opened in Delhi in 2015, became a physical node — a place where limited shoes, tees and conversation occupied the same room. Urban Monkey, founded in Mumbai in 2012, turned caps and accessories into a youth default. Online, The Souled Store industrialised licensed pop-culture graphics for a mass audience; that is a different business from independent design, but it trained a huge customer base to want character-led tees. By the late 2010s you could see the stack: indie labels, sneaker retail, licensed mass, and Instagram as the showroom.",
  },
  {
    kind: "image",
    art: "fashion-india-street",
    caption:
      "A hoodie on a night street — the most ordinary Indian streetwear photograph, and still the most accurate.",
    externalSrc: FASHION_IMG.body.indiaStreet,
    credit: "Akash Pal Creation / Pexels",
  },
  { kind: "heading", id: "youth-culture", text: "Youth culture writes the brief" },
  {
    kind: "paragraph",
    text: "The styling is not mysterious if you listen to the music. Indian hip-hop’s last decade — from Gully Boy’s mainstream splash in 2019 to a much wider independent map in Punjabi, Tamil, Hindi and English — gave streetwear a soundtrack and a set of regional accents. Skate crews in Mumbai and Bengaluru needed durable cloth and documented it. Sneaker groups treated restocks like sports. College fests became unofficial lookbooks. None of this requires a statistic about “the size of the market.” It requires eyes. You can see the clothes in the crowd.",
  },
  {
    kind: "list",
    items: [
      "Hip-hop and indie scenes made graphic tees a public language, not only a tourist product.",
      "Skate and sneaker groups demanded cloth that could be worn hard.",
      "Campus and metro styling mixed oversized silhouettes with local jewellery, sandals, and tailoring leftovers.",
      "The internet collapsed city scenes into one feed without erasing the cities.",
    ],
  },
  { kind: "heading", id: "labels", text: "Independent labels, not a single aesthetic" },
  {
    kind: "paragraph",
    text: "Almost Gods built a Mumbai-facing mythos — dark, graphic, a little cinematic. Bonkers Corner leaned into loud, internet-native humour and dropped like a content company that also sews. Bloni, under Akshat Bansal, sits closer to experimental material and tech-leaning fashion than to a basic boxy tee, which is useful: a healthy scene needs more than one silhouette. Antar-Agni, designed by Ujjawal Dubey, is not a streetwear label in the hoodie sense, but its language of drape and Indian construction has influenced how younger designers think about volume. Put those names in one paragraph and the point is obvious. There is no single “Indian streetwear look.” There is a field.",
  },
  {
    kind: "image",
    art: "fashion-india-youth",
    caption:
      "Street casting against a painted wall — Hindi in the frame, contemporary cut on the body.",
    externalSrc: FASHION_IMG.body.indiaYouth,
    credit: "Harsh Raj Gond / Pexels",
  },
  {
    kind: "facts",
    title: "Names you can verify",
    facts: [
      { label: "Huemn", value: "Delhi, 2012 — Pranav Mishra and Shyma Shetty" },
      { label: "NorBlack NorWhite", value: "Sandeep Alawadi and Mriga Kapadiya, art-led prints" },
      { label: "VegNonVeg", value: "Delhi sneaker and street culture space, opened 2015" },
      { label: "Urban Monkey", value: "Mumbai, 2012 — caps and youth accessories" },
    ],
  },
  { kind: "heading", id: "graphics", text: "Type, graphics, and not quoting a temple as a logo" },
  {
    kind: "paragraph",
    text: "The strongest Indian street graphics do not treat the country as a sticker pack. They treat language as material: Devanagari and other scripts used as type, not as exotic texture; film stills and gully posters; cricket kits sampled the way American streetwear sampled college football; jokes that only work if you have been in the group chat. Huemn and Almost Gods, in different registers, showed that you can be specific without being a souvenir. The lazy version — a random god motif on a cheap fleece — still exists. It is easy to spot because it is trying to sell India to someone who is not in the room.",
  },
  {
    kind: "paragraph",
    text: "Global references are in the mix on purpose. A Delhi brand can love Arc’teryx and still print a line in Hindi. A Bengaluru skater can wear Dickies and a local graphic on the same day. That is not confusion. That is how youth culture works in a connected country. The test is whether the local layer is doing any work. If you cover the logo and the garment could have been made anywhere, the brief is unfinished.",
  },
  { kind: "heading", id: "local-global", text: "Local creativity, global silhouette" },
  {
    kind: "paragraph",
    text: "The oversized tee and the wide cargo arrived here the same way they arrived everywhere: through the internet, through travel, through luxury images, through Korean and Japanese street photography as much as through New York. Indian labels then had to solve Indian production — mills, embroidery clusters, dyeing, quality control, the gap between a sample and a thousand-piece run. That industrial reality is the unglamorous half of the story. A beautiful campaign does not ship sizes. The brands that last are the ones that treat factories as collaborators, not as a hidden cost.",
  },
  {
    kind: "dualCompare",
    title: "Two temptations",
    leftTitle: "Costume",
    leftItems: [
      "Random heritage motifs as stickers",
      "One silhouette copied from a US lookbook",
      "Campaigns shot only for export",
      "No size or climate honesty",
    ],
    rightTitle: "Scene",
    rightItems: [
      "Type and jokes that need local context",
      "Silhouettes adapted to heat, transit, and real bodies",
      "Casting from the cities that wear the clothes",
      "Production that can repeat a drop without falling apart",
    ],
  },
  {
    kind: "paragraph",
    text: "Music is the other factory. Independent hip-hop in Indian languages did not need a fashion week to put oversized tees on a stage. Videos, cyphers and campus shows did that work. The clothes in those frames are often a mix: a local graphic, a global sneaker, jewellery that did not come from a streetwear lookbook. That mix is the actual Indian uniform. Brands that photograph only in empty studios miss it. Brands that cast the same cities they sell to — Delhi winter, Mumbai humidity, Bengaluru nightlife — tend to make pieces people keep.",
  },
  { kind: "heading", id: "pressure", text: "Opportunities, and the boring problems" },
  {
    kind: "paragraph",
    text: "The opportunity is obvious: a young audience that already understands drops, a craft base that can embroider and dye at a level most countries would hire, and cities dense enough to make a scene visible. The problems are also obvious, and they are not romantic. Quality control across small runs. Copying. Payment and return logistics. The gravitational pull of licensed cartoon tees, which pay the bills and flatten the design conversation. Climate — a 400gsm hoodie is a different product in Chennai than in Delhi winter. Anyone selling a single “India hoodie” as a year-round uniform has not left the studio.",
  },
  {
    kind: "paragraph",
    text: "Copying is the tax every visible graphic pays. A drop that travels on Instagram will be cloned in a week in a different fabric. Independent labels cannot out-lawyer every stall. They can out-fit, out-cotton, and out-community. That is not a slogan. It is why some names survive a bad season and others vanish after a viral reel. The customer who returns is buying a cut they trust, not a screenshot. For a scene still young in retail terms, that trust is the actual moat — more than a campaign filmed to look like Brooklyn.",
  },
  { kind: "heading", id: "where-next", text: "Where it could go next" },
  {
    kind: "paragraph",
    text: "The next chapter is less likely to be one breakout name that “makes it abroad” and more likely to be a thicker middle: better cuts, better cotton, more regional language, fewer souvenir graphics. Export will happen — it already does — but a scene that only feels successful when Paris notices it is still asking for permission. The more interesting metric is whether a teenager in Pune or Kochi can find a tee that feels like it was made for their street, at a price that is not a luxury joke, in a size that fits. Streetwear that cannot pass that test is just content.",
  },
  {
    kind: "quote",
    text: "Made in India is a production line. Worn everywhere is a design argument. The clothes have to win both.",
    attribution: "GVRZE Studio",
  },
  { kind: "heading", id: "conclusion", text: "Stay in the room" },
  {
    kind: "paragraph",
    text: "Indian streetwear does not need a myth of sudden explosion. It needs the thing it already has: independent labels, sneaker rooms, music, and people who will argue about a graphic on a Tuesday. Wear the local tee with the global jean. Ignore the souvenir. Support the boring parts — fit, fabric, factories — because that is how a scene becomes an industry without becoming generic. The culture is not coming. It is already on the platform, waiting for the metro, in a hoodie that did not need to explain itself.",
  },
  {
    kind: "callout",
    variant: "key-idea",
    text: "If the graphic still makes sense when you hide the word India, the designer was making clothes. If it does not, they were making a postcard.",
  },
];

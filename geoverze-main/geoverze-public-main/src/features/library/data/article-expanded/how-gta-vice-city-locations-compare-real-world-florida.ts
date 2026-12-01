import type { ArticleBlock } from "@/features/library/data/articles";

const IMG = {
  oceanDrive:
    "/assets/geolibrary/body/vice-city-ocean-drive-south-beach.jpg",
  artDeco: "/assets/geolibrary/body/vice-city-miami-art-deco-hotels.jpg",
  littleHavana:
    "/assets/geolibrary/body/vice-city-little-havana-calle-ocho.jpg",
  starIsland: "/assets/geolibrary/body/vice-city-star-island-miami.jpg",
  downtown:
    "/assets/geolibrary/body/vice-city-downtown-miami-skyline.jpg",
  port: "/assets/geolibrary/body/vice-city-portmiami-cruise.jpg",
  airport:
    "/assets/geolibrary/body/vice-city-miami-international-airport.jpg",
  coast: "/assets/geolibrary/body/vice-city-florida-coast-causeway.jpg",
} as const;

export const BLOCKS: readonly ArticleBlock[] = [
  {
    kind: "paragraph",
    text: "Grand Theft Auto: Vice City transported players into a colourful world of neon lights, palm-lined roads, beachfront hotels, luxury mansions, and a soundtrack that captured the spirit of the 1980s. Released in 2002 and set in 1986, Vice City was inspired heavily by Miami and South Florida. Its fictional streets, neighbourhoods, and landmarks drew from recognisable elements of the real region — compressed, stylised, and rearranged into a playground built for speedboats, sunsets, and cinematic crime fiction.",
  },
  {
    kind: "paragraph",
    text: "But how much of Vice City actually exists in Florida? The short answer is that Rockstar Games never attempted a one-to-one recreation. Instead, the studio distilled the look, sound, and feel of Miami Beach, Biscayne Bay, and the city's Caribbean neighbourhoods into a map that reads instantly as 'Florida' even when individual blocks do not match a real address. Let's explore the real-world locations behind some of the game's most memorable places — and what geography can teach us about why the illusion works.",
  },

  {
    kind: "heading",
    id: "ocean-beach",
    text: "Ocean Beach vs South Beach, Miami Beach",
  },
  {
    kind: "paragraph",
    text: "Ocean Beach is one of Vice City's most recognisable areas. Its Art Deco architecture, beachfront hotels, palm trees, neon signs, and busy nightlife closely resemble South Beach in Miami Beach — the narrow oceanfront strip between the Atlantic and Biscayne Bay that became synonymous with 1980s Miami glamour. In the game, the wide promenade, pastel hotels, and row of lifeguard towers echo Lummus Park and the beachfront fronting Ocean Drive, where tourists and locals have mixed since the resort boom of the early twentieth century.",
  },
  {
    kind: "list",
    items: [
      "South Beach — the dense resort district on Miami Beach's eastern shore",
      "Ocean Drive — the iconic Art Deco hotel corridor facing the sand",
      "Miami Beach's Art Deco Historic District — protected pastel architecture",
      "Lummus Park — the public beach park linking hotels to the Atlantic",
    ],
  },
  {
    kind: "image",
    art: "vice-city-ocean-drive",
    externalSrc: IMG.oceanDrive,
    caption:
      "Ocean Drive in Miami Beach: the real-world atmosphere that shaped Vice City's Ocean Beach — neon, palms, and Art Deco geometry along the sand.",
    credit: "P. Hughes / Wikimedia Commons / CC BY 4.0",
  },
  {
    kind: "callout",
    variant: "key-idea",
    text: "Vice City's beachfront identity comes less from copying single buildings than from repeating South Beach's visual recipe: low-rise pastel hotels, palm silhouettes, chrome neon, and a flat horizon where ocean meets sky.",
  },

  {
    kind: "heading",
    id: "art-deco",
    text: "Ocean Drive and the Art Deco influence",
  },
  {
    kind: "paragraph",
    text: "Miami Beach's Art Deco Historic District — largely built between the 1920s and 1940s — gave Vice City its signature colour palette. Hotels such as the Colony and the Clevelander (among dozens of protected structures) use stepped parapets, rounded corners, ribbon windows, and nautical motifs. Rockstar's artists exaggerated those traits: sharper pastels, taller neon, and wider streets than reality allows, but the grammar is unmistakable.",
  },
  {
    kind: "list",
    items: [
      "Pastel-coloured building façades in mint, coral, and butter-yellow",
      "Geometric bas-relief and ziggurat rooflines",
      "Neon hotel marquees visible from the beachfront",
      "Outdoor cafés spilling onto sidewalks",
      "Royal palms and coconut palms framing the street grid",
      "Historic architecture layered with modern nightlife and tourism",
    ],
  },
  {
    kind: "paragraph",
    text: "The game's architecture is a stylised interpretation rather than an exact recreation of individual hotels. Walking Ocean Drive today, you recognise Vice City immediately — even when no single in-game façade maps to a named property.",
  },
  {
    kind: "image",
    art: "vice-city-art-deco",
    externalSrc: IMG.artDeco,
    caption:
      "Neon and streamlined façades on Miami Beach — the architectural language Rockstar translated into Vice City's Ocean Beach hotels.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "little-havana-haiti",
    text: "Little Havana and Little Haiti",
  },
  {
    kind: "paragraph",
    text: "Away from the beach, Vice City splits into neighbourhood districts that mirror Miami's cultural geography. Little Havana in the game parallels the real Little Havana centred on Calle Ocho (Southwest 8th Street), where Cuban exile communities reshaped the streetscape from the 1960s onward. Spanish-language signage, open-front cafés, domino parks, and murals are as important to the atmosphere as the buildings themselves.",
  },
  {
    kind: "paragraph",
    text: "Little Haiti in Vice City evokes the real neighbourhood north of downtown Miami — historically a hub for Haitian immigration and Caribbean culture. In both the game and the city, these districts feel denser, grittier, and more residential than the resort strip, grounding Vice City's fiction in everyday South Florida life rather than postcard glamour alone.",
  },
  {
    kind: "dualCompare",
    title: "Neighbourhood character in Miami and Vice City",
    leftTitle: "Real Miami",
    leftItems: [
      "Cuban coffee counters and bakeries on Calle Ocho",
      "Creole and French-Caribbean influence in Little Haiti",
      "Street life, murals, and local businesses",
      "Distinct architecture: bungalows, strip malls, storefront churches",
    ],
    rightTitle: "Vice City (fictional)",
    rightItems: [
      "Little Havana missions and Cuban cultural cues",
      "Little Haiti as a separate district with its own street texture",
      "Spanish and Caribbean ambience in signage and ambient audio",
      "Stylised blocks that suggest density without matching real lots",
    ],
  },
  {
    kind: "image",
    art: "vice-city-little-havana",
    externalSrc: IMG.littleHavana,
    caption:
      "Little Havana, Miami — street-level culture and colour that informed Vice City's Cuban-influenced districts.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "starfish-island",
    text: "Starfish Island vs Star Island",
  },
  {
    kind: "paragraph",
    text: "Starfish Island is Vice City's gated fantasy of wealth: mansions, docks, speedboats, and the Vercetti Estate overlooking the water. In Miami Beach, Star Island is a real residential island in Biscayne Bay, connected by the MacArthur Causeway and famous for waterfront estates and celebrity homes. The geography rhymes — narrow causeway, private island, yachts in the basin — even though the Vercetti Estate is entirely fictional and no single game mansion copies a named Star Island property.",
  },
  {
    kind: "list",
    items: [
      "Waterfront luxury properties with private docks",
      "Gated residential islands in Biscayne Bay",
      "High-value mansions visible from sightseeing boat routes",
      "Yacht and powerboat culture along the Intracoastal Waterway",
      "Causeway access separating island privacy from mainland traffic",
    ],
  },
  {
    kind: "image",
    art: "vice-city-star-island",
    externalSrc: IMG.starIsland,
    caption:
      "Palm Island, Star Island, and Miami Beach seen from the air — the island geography behind Vice City's Starfish Island.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "downtown-vice-city",
    text: "Downtown Vice City vs Downtown Miami",
  },
  {
    kind: "paragraph",
    text: "Downtown Vice City's glass towers and waterfront expressways echo Downtown Miami and the Brickell financial district across Biscayne Bay. The real skyline grew rapidly from the 1980s onward, with condominium towers, the Metromover people mover, and bayfront museums creating a coastal metropolis profile that the game exaggerates for drama. Bridges and elevated roads in Vice City recall the MacArthur and Venetian causeways — thin threads of asphalt linking beach, islands, and mainland.",
  },
  {
    kind: "image",
    art: "vice-city-downtown",
    externalSrc: IMG.downtown,
    caption:
      "Downtown Miami's skyline — high-rises and bayfront density that inspired Vice City's commercial core.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "viceport",
    text: "Viceport vs PortMiami",
  },
  {
    kind: "paragraph",
    text: "Viceport channels the industrial energy of PortMiami — one of the busiest cruise and cargo gateways in the United States. Container cranes, freight yards, and cruise terminals sit beside turquoise water, reminding players that Miami is a working port city, not only a resort. Maritime trade links South Florida to the Caribbean and Latin America; Viceport makes that economic reality part of the game's urban identity.",
  },
  {
    kind: "image",
    art: "vice-city-portmiami",
    externalSrc: IMG.port,
    caption:
      "A cruise ship at PortMiami — cargo, tourism, and waterfront infrastructure echoed in Vice City's Viceport.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "escobar-airport",
    text: "Escobar International Airport vs Miami International Airport",
  },
  {
    kind: "paragraph",
    text: "Escobar International Airport is Vice City's fictional gateway — a tongue-in-cheek name that plays on Miami's reputation as a hub for Latin American and Caribbean travel. Miami International Airport (MIA) is one of the largest international passenger airports in the United States, with dense terminal complexes and constant aviation traffic connecting South Florida to the world. The in-game airport captures that scale and connectivity without reproducing MIA's real layout.",
  },
  {
    kind: "image",
    art: "vice-city-mia",
    externalSrc: IMG.airport,
    caption:
      "Miami International Airport from the air — the real aviation hub behind Vice City's fictional Escobar International.",
    credit: "Wikimedia Commons contributors (see file page)",
  },

  {
    kind: "heading",
    id: "florida-atmosphere",
    text: "Bridges, beaches, and the Florida atmosphere",
  },
  {
    kind: "paragraph",
    text: "Beyond named districts, Vice City sells a feeling: humid air, sudden showers, mangrove edges, causeways skimming the bay, and highways stitched between islands and mainland. Biscayne Bay's shallow turquoise water, the Everglades pressing in from the west, and the flat subtropical horizon all signal South Florida. These environmental cues matter as much as landmark buildings — they convince the player the map is a place, not a mission select screen.",
  },
  {
    kind: "image",
    art: "vice-city-causeway",
    externalSrc: IMG.coast,
    caption:
      "The MacArthur Causeway linking Miami and Miami Beach — causeways, waterways, and coastal roads that define the region's geography.",
    credit: "Wikimedia Commons contributors (see file page)",
  },
  {
    kind: "callout",
    variant: "geography-note",
    text: "South Florida's urban form is unusually horizontal: water bodies fragment the land, causeways replace long inland drives, and the subtropical climate keeps vegetation lush year-round. Vice City's map borrows that coastal logic even where street names and distances are invented.",
  },

  {
    kind: "heading",
    id: "rockstar-accuracy",
    text: "How accurate was Rockstar's recreation?",
  },
  {
    kind: "paragraph",
    text: "Vice City is not a geographically accurate copy of Miami. Rockstar compressed neighbourhoods, rotated the coastline for gameplay flow, and renamed districts to fit a crime saga rather than a tourist brochure. Comparisons with the real city are best understood by layer:",
  },
  {
    kind: "table",
    title: "Game map vs real Miami",
    columns: ["Layer", "Similarity", "Notes"],
    rows: [
      [
        "Architecture",
        "Strong visual echoes",
        "Art Deco beachfront and 1980s tower aesthetics are immediately recognisable.",
      ],
      [
        "Neighbourhood identity",
        "High cultural inspiration",
        "Little Havana, Little Haiti, and the beach resort strip read as Miami analogues.",
      ],
      [
        "Geography",
        "Fictionalised and compressed",
        "Bay layout, island positions, and distances are rearranged for driving and missions.",
      ],
      [
        "Landmarks",
        "Inspired, not duplicated",
        "Specific buildings and estates evoke real types of places rather than named copies.",
      ],
      [
        "Atmosphere",
        "Nostalgic interpretation",
        "The game amplifies 1986 glamour, neon, and excess beyond any single moment in time.",
      ],
    ],
  },
  {
    kind: "callout",
    variant: "did-you-know",
    text: "Grand Theft Auto: Vice City shares DNA with Rockstar North's earlier work on a Miami-inspired map for the original GTA, but the 2002 release was the first time the studio rendered that fantasy in full 3D with a period soundtrack and voiced narrative.",
  },

  {
    kind: "heading",
    id: "conclusion",
    text: "More than just a game map",
  },
  {
    kind: "paragraph",
    text: "Vice City remains memorable because it feels like a place with a real identity. Its beaches, neon-lit hotels, luxury islands, neighbourhoods, and waterfront districts capture the spirit of Miami and South Florida while creating a fictional world of their own. The next time you cruise Ocean Beach in Vice City, remember that somewhere in Miami, the pastel hotels, bay crossings, and neighbourhood streets that inspired the map are still there — waiting for anyone curious enough to compare the game with the geography on the ground.",
  },
  {
    kind: "quote",
    text: "The best open-world cities in games do not copy maps — they borrow atmospheres. Vice City is Miami remembered through neon, distance, and play.",
    attribution: "GVRZE Library editorial",
  },
  {
    kind: "callout",
    variant: "key-idea",
    text: "Treat in-game districts as cultural and architectural inspirations — not as substitutes for maps, navigation, or real-world travel planning.",
  },
  {
    kind: "didYouKnow",
    text: "Figures and place names in this feature align with GVRZE Library datasets used in Let's Play Americas questions — reading here sharpens map and quiz accuracy.",
  },

  {
    kind: "heading",
    id: "further-reading",
    text: "Further reading",
  },
  {
    kind: "crossLinks",
    title: "Sources and exploration",
    links: [
      {
        label: "Pixel Pilgrimage — Vice City location tour",
        href: "https://pixelpilgrimage.com/grand-theft-auto-vice-city/",
        description: "Photo-led comparisons between Vice City districts and Miami-area places.",
      },
      {
        label: "GTAIntel — 1986 map tour",
        href: "https://gtaintel.com/news/vice-city-the-1986-map-tour",
        description: "District-by-district notes on Vice City's fictional geography.",
      },
      {
        label: "VGKami — Miami district guide",
        href: "https://vgkami.com/how-gta-vice-city-reimagines-miami-a-district-by-district-location-guide/",
        description: "Editorial walkthrough linking game areas to real neighbourhoods.",
      },
      {
        label: "National Park Service — Art Deco Miami Beach",
        href: "https://www.nps.gov/articles/miami-art-deco.htm",
        description: "Official context on the historic district that shaped the beachfront look.",
      },
    ],
  },
];
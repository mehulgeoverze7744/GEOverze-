import type { PartyWordCategory, PartyWordDifficulty } from "./partyWordCategories.ts";

export type DrawPrompt = {
  category: PartyWordCategory;
  difficulty: PartyWordDifficulty;
  word: string;
  aliases: readonly string[];
};

export type ImpWordPair = {
  category: PartyWordCategory;
  difficulty: PartyWordDifficulty;
  actualWord: string;
  imposterWord: string;
  actualClues: readonly string[];
  imposterClues: readonly string[];
};

function d(
  category: PartyWordCategory,
  difficulty: PartyWordDifficulty,
  word: string,
  aliases: readonly string[] = [],
): DrawPrompt {
  return { category, difficulty, word, aliases };
}

function p(
  category: PartyWordCategory,
  difficulty: PartyWordDifficulty,
  actualWord: string,
  imposterWord: string,
  actualClues: readonly string[],
  imposterClues: readonly string[],
): ImpWordPair {
  return {
    category,
    difficulty,
    actualWord,
    imposterWord,
    actualClues,
    imposterClues,
  };
}

/** New Draw & Guess prompts. Legacy geography/space rows stay in `draw_words`. */
export const DRAW_PROMPTS: readonly DrawPrompt[] = [
  d("everyday_objects", "easy", "Smartphone", ["phone", "mobile", "cell phone"]),
  d("everyday_objects", "easy", "Toothbrush"),
  d("everyday_objects", "easy", "Sunglasses", ["shades", "sun glasses"]),
  d("everyday_objects", "easy", "Backpack", ["rucksack"]),
  d("everyday_objects", "easy", "Umbrella"),
  d("everyday_objects", "easy", "Wallet"),
  d("everyday_objects", "medium", "Refrigerator", ["fridge"]),
  d("everyday_objects", "medium", "Headphones"),
  d("everyday_objects", "medium", "Camera"),
  d("everyday_objects", "medium", "Mirror"),
  d("everyday_objects", "medium", "Alarm Clock", ["clock"]),
  d("everyday_objects", "medium", "Suitcase", ["luggage"]),
  d("everyday_objects", "hard", "Hourglass"),
  d("everyday_objects", "hard", "Corkscrew"),
  d("everyday_objects", "hard", "Thermos"),
  d("everyday_objects", "hard", "Paperclip"),
  d("everyday_objects", "hard", "Harmonica"),
  d("everyday_objects", "hard", "Kaleidoscope"),

  d("food_drinks", "easy", "Pizza"),
  d("food_drinks", "easy", "Sushi"),
  d("food_drinks", "easy", "Burger", ["hamburger", "cheeseburger"]),
  d("food_drinks", "easy", "Ice Cream", ["icecream"]),
  d("food_drinks", "easy", "Pancakes", ["pancake"]),
  d("food_drinks", "easy", "Coffee"),
  d("food_drinks", "medium", "Popcorn"),
  d("food_drinks", "medium", "Watermelon"),
  d("food_drinks", "medium", "Noodles"),
  d("food_drinks", "medium", "Chocolate"),
  d("food_drinks", "medium", "Tacos", ["taco"]),
  d("food_drinks", "medium", "Milkshake"),
  d("food_drinks", "hard", "Souffle", ["soufflé"]),
  d("food_drinks", "hard", "Ceviche"),
  d("food_drinks", "hard", "Matcha"),
  d("food_drinks", "hard", "Fondue"),
  d("food_drinks", "hard", "Baklava"),
  d("food_drinks", "hard", "Espresso Martini"),

  d("animals_nature", "easy", "Penguin"),
  d("animals_nature", "easy", "Flamingo"),
  d("animals_nature", "easy", "Dolphin"),
  d("animals_nature", "easy", "Elephant"),
  d("animals_nature", "easy", "Butterfly"),
  d("animals_nature", "easy", "Cactus"),
  d("animals_nature", "medium", "Octopus"),
  d("animals_nature", "medium", "Chameleon"),
  d("animals_nature", "medium", "Crocodile", ["alligator"]),
  d("animals_nature", "medium", "Sunflower"),
  d("animals_nature", "medium", "Owl"),
  d("animals_nature", "medium", "Jellyfish"),
  d("animals_nature", "hard", "Axolotl"),
  d("animals_nature", "hard", "Narwhal"),
  d("animals_nature", "hard", "Pangolin"),
  d("animals_nature", "hard", "Venus Flytrap"),
  d("animals_nature", "hard", "Bonsai"),
  d("animals_nature", "hard", "Platypus"),

  d("entertainment_pop", "easy", "Superhero"),
  d("entertainment_pop", "easy", "DJ", ["disc jockey", "deejay"]),
  d("entertainment_pop", "easy", "Karaoke"),
  d("entertainment_pop", "easy", "Video Game", ["videogame", "game"]),
  d("entertainment_pop", "easy", "Movie Theatre", ["movie theater", "cinema"]),
  d("entertainment_pop", "easy", "Comic Book", ["comic"]),
  d("entertainment_pop", "medium", "Detective"),
  d("entertainment_pop", "medium", "Rockstar", ["rock star"]),
  d("entertainment_pop", "medium", "Reality Show", ["reality tv"]),
  d("entertainment_pop", "medium", "Movie Director", ["director"]),
  d("entertainment_pop", "medium", "Red Carpet"),
  d("entertainment_pop", "medium", "Talent Show"),
  d("entertainment_pop", "hard", "Method Acting"),
  d("entertainment_pop", "hard", "Plot Armor"),
  d("entertainment_pop", "hard", "Cliffhanger"),
  d("entertainment_pop", "hard", "Cameo"),
  d("entertainment_pop", "hard", "Directors Cut", ["director's cut"]),
  d("entertainment_pop", "hard", "Bloopers"),

  d("lifestyle_activities", "easy", "Shopping"),
  d("lifestyle_activities", "easy", "Cooking"),
  d("lifestyle_activities", "easy", "Gym"),
  d("lifestyle_activities", "easy", "Dancing"),
  d("lifestyle_activities", "easy", "Camping"),
  d("lifestyle_activities", "easy", "Birthday Party"),
  d("lifestyle_activities", "medium", "Photography"),
  d("lifestyle_activities", "medium", "Road Trip"),
  d("lifestyle_activities", "medium", "Treasure Hunt"),
  d("lifestyle_activities", "medium", "Sleepwalking"),
  d("lifestyle_activities", "medium", "Picnic"),
  d("lifestyle_activities", "medium", "Yoga"),
  d("lifestyle_activities", "hard", "Speed Dating"),
  d("lifestyle_activities", "hard", "Escape Room"),
  d("lifestyle_activities", "hard", "Bungee Jumping"),
  d("lifestyle_activities", "hard", "Stargazing"),
  d("lifestyle_activities", "hard", "Pottery"),
  d("lifestyle_activities", "hard", "Orienteering"),

  d("professions_people", "easy", "Chef"),
  d("professions_people", "easy", "Pilot"),
  d("professions_people", "easy", "Firefighter", ["fireman", "fire fighter"]),
  d("professions_people", "easy", "Astronaut"),
  d("professions_people", "easy", "Footballer", ["soccer player", "football player"]),
  d("professions_people", "easy", "Teacher"),
  d("professions_people", "medium", "Photographer"),
  d("professions_people", "medium", "Magician"),
  d("professions_people", "medium", "Barber"),
  d("professions_people", "medium", "Scientist"),
  d("professions_people", "medium", "Fashion Designer"),
  d("professions_people", "medium", "Journalist"),
  d("professions_people", "hard", "Archaeologist"),
  d("professions_people", "hard", "Cartographer"),
  d("professions_people", "hard", "Sommelier"),
  d("professions_people", "hard", "Puppeteer"),
  d("professions_people", "hard", "Locksmith"),
  d("professions_people", "hard", "Ventriloquist"),

  d("technology_gaming", "easy", "Robot"),
  d("technology_gaming", "easy", "Keyboard"),
  d("technology_gaming", "easy", "Drone"),
  d("technology_gaming", "easy", "Password"),
  d("technology_gaming", "easy", "Streaming"),
  d("technology_gaming", "easy", "Gamepad", ["controller", "gaming controller"]),
  d("technology_gaming", "medium", "Virtual Reality", ["vr"]),
  d("technology_gaming", "medium", "Arcade Machine", ["arcade"]),
  d("technology_gaming", "medium", "Hologram"),
  d("technology_gaming", "medium", "Artificial Intelligence", ["ai"]),
  d("technology_gaming", "medium", "Smartphone App", ["app"]),
  d("technology_gaming", "medium", "Wifi Router", ["router", "wifi"]),
  d("technology_gaming", "hard", "Captcha"),
  d("technology_gaming", "hard", "Firewall"),
  d("technology_gaming", "hard", "Algorithm"),
  d("technology_gaming", "hard", "Quantum Computer"),
  d("technology_gaming", "hard", "Blockchain"),
  d("technology_gaming", "hard", "Lag Spike"),

  d("funny_concepts", "easy", "Midnight Snack"),
  d("funny_concepts", "easy", "Bad Haircut"),
  d("funny_concepts", "easy", "Broken Alarm"),
  d("funny_concepts", "easy", "High Five"),
  d("funny_concepts", "easy", "Selfie"),
  d("funny_concepts", "easy", "Brain Freeze"),
  d("funny_concepts", "medium", "Monday Morning"),
  d("funny_concepts", "medium", "Awkward Silence"),
  d("funny_concepts", "medium", "Secret Admirer"),
  d("funny_concepts", "medium", "Unexpected Guest"),
  d("funny_concepts", "medium", "Plot Twist"),
  d("funny_concepts", "medium", "Stage Fright"),
  d("funny_concepts", "hard", "Procrastination"),
  d("funny_concepts", "hard", "Invisible Friend"),
  d("funny_concepts", "hard", "Deja Vu", ["déjà vu"]),
  d("funny_concepts", "hard", "Existential Crisis"),
  d("funny_concepts", "hard", "Butterflies In Stomach"),
  d("funny_concepts", "hard", "Inner Monologue"),

  // Extra geography / space prompts so those categories stay drawable in mixed play.
  d("geography_countries", "easy", "Italy"),
  d("geography_countries", "easy", "Japan"),
  d("geography_countries", "medium", "Iceland"),
  d("geography_countries", "hard", "Bhutan"),
  d("capitals_flags", "easy", "New York"),
  d("capitals_flags", "medium", "Singapore"),
  d("capitals_flags", "hard", "Tbilisi"),
  d("landmarks_monuments", "easy", "Mount Rushmore"),
  d("landmarks_monuments", "medium", "Golden Gate Bridge"),
  d("landmarks_monuments", "hard", "Sagrada Familia"),
  d("maps_physical", "easy", "Rainbow"),
  d("maps_physical", "medium", "Mount Everest", ["everest"]),
  d("maps_physical", "hard", "Delta"),
  d("space_astronomy", "easy", "Rocket"),
  d("space_astronomy", "medium", "Spaceship", ["space ship"]),
  d("space_astronomy", "hard", "Spacewalk"),
  d("planets_universe", "easy", "Alien"),
  d("planets_universe", "medium", "Telescope"),
  d("planets_universe", "hard", "Big Bang"),
];

/** GeoSus secret-word pairs: related decoys plus per-word clue hints. */
export const IMP_WORD_PAIRS: readonly ImpWordPair[] = [
  p("everyday_objects", "easy", "SUNGLASSES", "HAT", ["Summer", "Shade", "Fashion", "Outdoors"], ["Brim", "Head", "Style", "Sun"]),
  p("everyday_objects", "easy", "MIRROR", "WINDOW", ["Reflection", "Bathroom", "Glass", "Selfie"], ["View", "Frame", "Light", "Curtain"]),
  p("everyday_objects", "easy", "BACKPACK", "SUITCASE", ["School", "Straps", "Hiking", "Books"], ["Travel", "Wheels", "Airport", "Packing"]),
  p("everyday_objects", "medium", "UMBRELLA", "RAINCOAT", ["Rain", "Canopy", "Handle", "Puddle"], ["Waterproof", "Hood", "Storm", "Jacket"]),
  p("everyday_objects", "medium", "CAMERA", "BINOCULARS", ["Lens", "Photo", "Flash", "Snapshot"], ["Zoom", "Birdwatching", "Distance", "Pair"]),
  p("everyday_objects", "medium", "WALLET", "PURSE", ["Cards", "Cash", "Pocket", "Bills"], ["Shoulder", "Clutch", "Handbag", "Zip"]),
  p("everyday_objects", "hard", "HOURGLASS", "STOPWATCH", ["Sand", "Time", "Turn", "Grains"], ["Lap", "Button", "Seconds", "Race"]),
  p("everyday_objects", "hard", "KALEIDOSCOPE", "TELESCOPE", ["Patterns", "Colors", "Twist", "Shards"], ["Stars", "Lens", "Night", "Far"]),
  p("everyday_objects", "hard", "CORKSCREW", "BOTTLE OPENER", ["Wine", "Spiral", "Cork", "Twist"], ["Cap", "Beer", "Lever", "Fizz"]),

  p("food_drinks", "easy", "PIZZA", "BURGER", ["Cheesy", "Slice", "Oven", "Delivery"], ["Patty", "Bun", "Grill", "Fries"]),
  p("food_drinks", "easy", "SUSHI", "TACO", ["Rice", "Raw", "Roll", "Soy"], ["Shell", "Salsa", "Spicy", "Street"]),
  p("food_drinks", "easy", "ICE CREAM", "MILKSHAKE", ["Cone", "Scoop", "Cold", "Sprinkles"], ["Straw", "Blended", "Creamy", "Diner"]),
  p("food_drinks", "medium", "POPCORN", "PRETZEL", ["Movie", "Kernel", "Butter", "Bucket"], ["Salty", "Twist", "Snack", "Mall"]),
  p("food_drinks", "medium", "PANCAKES", "WAFFLES", ["Syrup", "Breakfast", "Stack", "Fluffy"], ["Grid", "Crispy", "Iron", "Squares"]),
  p("food_drinks", "medium", "NOODLES", "DUMPLINGS", ["Slurp", "Broth", "Chopsticks", "Bowl"], ["Folded", "Steam", "Filling", "Dough"]),
  p("food_drinks", "hard", "SOUFFLE", "FONDUE", ["Rise", "Egg", "Oven", "Fragile"], ["Melt", "Dip", "Cheese", "Pot"]),
  p("food_drinks", "hard", "CEVICHE", "TARTARE", ["Citrus", "Raw", "Seafood", "Marinate"], ["Chopped", "Raw", "Seasoned", "Beef"]),
  p("food_drinks", "hard", "MATCHA", "ESPRESSO", ["Green", "Whisk", "Ceremonial", "Powder"], ["Shot", "Crema", "Bitter", "Machine"]),

  p("animals_nature", "easy", "PENGUIN", "SEAL", ["Antarctica", "Waddle", "Feathers", "Ice"], ["Flippers", "Bark", "Beach", "Blubber"]),
  p("animals_nature", "easy", "FLAMINGO", "PEACOCK", ["Pink", "One-leg", "Wetland", "Beak"], ["Fan", "Feathers", "Display", "Pride"]),
  p("animals_nature", "easy", "DOLPHIN", "SHARK", ["Click", "Jump", "Ocean", "Smart"], ["Fin", "Teeth", "Hunt", "Fear"]),
  p("animals_nature", "medium", "OCTOPUS", "SQUID", ["Tentacles", "Ink", "Smart", "Suction"], ["Calamari", "Jet", "Pen", "School"]),
  p("animals_nature", "medium", "CHAMELEON", "GECKO", ["Color", "Camouflage", "Tongue", "Eyes"], ["Sticky", "Walls", "Chirp", "Tail"]),
  p("animals_nature", "medium", "SUNFLOWER", "CACTUS", ["Yellow", "Seeds", "Tall", "Follow"], ["Spines", "Desert", "Water", "Bloom"]),
  p("animals_nature", "hard", "AXOLOTL", "SALAMANDER", ["Gills", "Smile", "Regen", "Pink"], ["Tail", "Damp", "Lizard-like", "Forest"]),
  p("animals_nature", "hard", "NARWHAL", "WALRUS", ["Tusk", "Arctic", "Unicorn", "Ivory"], ["Tusks", "Whiskers", "Ice", "Heavy"]),
  p("animals_nature", "hard", "PANGOLIN", "ARMADILLO", ["Scales", "Curl", "Nocturnal", "Ants"], ["Armor", "Roll", "Shell", "Dig"]),

  p("entertainment_pop", "easy", "SUPERHERO", "VILLAIN", ["Cape", "Rescue", "Powers", "Mask"], ["Lair", "Plot", "Nemesis", "Evil"]),
  p("entertainment_pop", "easy", "KARAOKE", "CONCERT", ["Microphone", "Lyrics", "Off-key", "Booth"], ["Stage", "Crowd", "Tour", "Amps"]),
  p("entertainment_pop", "easy", "VIDEO GAME", "BOARD GAME", ["Controller", "Level", "Pixels", "Save"], ["Dice", "Table", "Pieces", "Turn"]),
  p("entertainment_pop", "medium", "DETECTIVE", "SPY", ["Mystery", "Evidence", "Investigation", "Suspicion"], ["Alias", "Gadget", "Cover", "Secret"]),
  p("entertainment_pop", "medium", "ROCKSTAR", "DJ", ["Guitar", "Tour", "Crowd", "Riff"], ["Turntable", "Mix", "Club", "Beat"]),
  p("entertainment_pop", "medium", "REALITY SHOW", "TALK SHOW", ["Vote", "Drama", "Camera", "Confession"], ["Couch", "Host", "Interview", "Audience"]),
  p("entertainment_pop", "hard", "CLIFFHANGER", "PLOT TWIST", ["Unfinished", "Next-episode", "Tension", "Edge"], ["Reveal", "Shock", "Turn", "Secret"]),
  p("entertainment_pop", "hard", "METHOD ACTING", "IMPROV", ["Stay-in-character", "Research", "Intense", "Role"], ["Make-up", "Scene", "Yes-and", "Spontaneous"]),
  p("entertainment_pop", "hard", "CAMEO", "EASTER EGG", ["Brief", "Famous-face", "Blink", "Credit"], ["Hidden", "Reference", "Find", "Secret"]),

  p("lifestyle_activities", "easy", "CAMPING", "HIKING", ["Tent", "Fire", "Sleeping-bag", "Outdoors"], ["Trail", "Boots", "Climb", "Backpack"]),
  p("lifestyle_activities", "easy", "SHOPPING", "COOKING", ["Cart", "Bags", "Sale", "Mall"], ["Recipe", "Pan", "Chop", "Kitchen"]),
  p("lifestyle_activities", "easy", "DANCING", "SINGING", ["Rhythm", "Moves", "Floor", "Beat"], ["Melody", "Voice", "Lyrics", "Chorus"]),
  p("lifestyle_activities", "medium", "PHOTOGRAPHY", "PAINTING", ["Lens", "Capture", "Shutter", "Frame"], ["Brush", "Canvas", "Color", "Stroke"]),
  p("lifestyle_activities", "medium", "ROAD TRIP", "CRUISE", ["Highway", "Playlist", "Miles", "Snacks"], ["Deck", "Ocean", "Cabin", "Port"]),
  p("lifestyle_activities", "medium", "TREASURE HUNT", "SCAVENGER HUNT", ["Map", "X-marks", "Chest", "Clues"], ["List", "Find", "Items", "Race"]),
  p("lifestyle_activities", "hard", "SLEEPWALKING", "INSOMNIA", ["Night", "Unconscious", "Wander", "Dream"], ["Awake", "Toss", "Tired", "Clock"]),
  p("lifestyle_activities", "hard", "SPEED DATING", "BLIND DATE", ["Timer", "Table", "Rotate", "First-impression"], ["Stranger", "Setup", "Nervous", "Dinner"]),
  p("lifestyle_activities", "hard", "ESCAPE ROOM", "HAUNTED HOUSE", ["Puzzle", "Timer", "Lock", "Team"], ["Jump-scare", "Dark", "Ghost", "Scream"]),

  p("professions_people", "easy", "CHEF", "BAKER", ["Kitchen", "Knife", "Recipe", "Taste"], ["Oven", "Dough", "Bread", "Flour"]),
  p("professions_people", "easy", "PILOT", "FLIGHT ATTENDANT", ["Cockpit", "Takeoff", "Controls", "Altitude"], ["Cabin", "Safety", "Cart", "Smile"]),
  p("professions_people", "easy", "FIREFIGHTER", "PARAMEDIC", ["Hose", "Ladder", "Rescue", "Helmet"], ["Ambulance", "First-aid", "Pulse", "Siren"]),
  p("professions_people", "medium", "MAGICIAN", "CLOWN", ["Illusion", "Hat", "Trick", "Vanish"], ["Makeup", "Circus", "Joke", "Balloon"]),
  p("professions_people", "medium", "PHOTOGRAPHER", "PAINTER", ["Studio", "Portrait", "Lens", "Shoot"], ["Easel", "Palette", "Gallery", "Oil"]),
  p("professions_people", "medium", "SCIENTIST", "INVENTOR", ["Lab", "Experiment", "Hypothesis", "Coat"], ["Patent", "Gadget", "Workshop", "Prototype"]),
  p("professions_people", "hard", "SOMMELIER", "BARISTA", ["Vintage", "Tasting", "Cellar", "Pairing"], ["Espresso", "Foam", "Cafe", "Grind"]),
  p("professions_people", "hard", "CARTOGRAPHER", "ARCHITECT", ["Maps", "Scale", "Survey", "Atlas"], ["Blueprint", "Building", "Design", "Structure"]),
  p("professions_people", "hard", "VENTRILOQUIST", "PUPPETEER", ["Dummy", "Voice", "Lap", "Throw"], ["Strings", "Stage", "Marionette", "Hands"]),

  p("technology_gaming", "easy", "ROBOT", "DRONE", ["Metal", "Beep", "Android", "Circuit"], ["Fly", "Camera", "Remote", "Hover"]),
  p("technology_gaming", "easy", "KEYBOARD", "MOUSE", ["Keys", "Type", "Qwerty", "Click"], ["Pointer", "Scroll", "Click", "Pad"]),
  p("technology_gaming", "easy", "PASSWORD", "USERNAME", ["Secret", "Login", "Stars", "Reset"], ["Handle", "Profile", "Unique", "Account"]),
  p("technology_gaming", "medium", "VIRTUAL REALITY", "AUGMENTED REALITY", ["Headset", "Immerse", "World", "Goggles"], ["Overlay", "Phone", "Filter", "Real-world"]),
  p("technology_gaming", "medium", "HOLOGRAM", "PROJECTION", ["3D", "Ghostly", "Light", "Floating"], ["Screen", "Beam", "Movie", "Wall"]),
  p("technology_gaming", "medium", "ARCADE MACHINE", "PINBALL", ["Joystick", "Tokens", "Cabinet", "High-score"], ["Flippers", "Ball", "Bumpers", "Tilt"]),
  p("technology_gaming", "hard", "CAPTCHA", "TWO FACTOR AUTH", ["Robots", "Tiles", "Prove", "Traffic-lights"], ["Code", "Phone", "Extra-step", "App"]),
  p("technology_gaming", "hard", "ALGORITHM", "FIREWALL", ["Steps", "Sort", "Recipe", "Logic"], ["Block", "Shield", "Network", "Filter"]),
  p("technology_gaming", "hard", "QUANTUM COMPUTER", "SUPERCOMPUTER", ["Qubit", "Entangle", "Weird", "Lab"], ["Huge", "Cluster", "Simulate", "Cooling"]),

  p("funny_concepts", "easy", "MIDNIGHT SNACK", "BREAKFAST IN BED", ["Late", "Fridge", "Guilty", "Crumbs"], ["Tray", "Morning", "Lazy", "Toast"]),
  p("funny_concepts", "easy", "BAD HAIRCUT", "BAD HAIR DAY", ["Salon", "Regret", "Uneven", "Hat"], ["Frizz", "Wind", "Mirror", "Messy"]),
  p("funny_concepts", "easy", "BROKEN ALARM", "SNOOZE BUTTON", ["Late", "Silence", "Oversleep", "Beep"], ["Delay", "Nine-more", "Drowsy", "Repeat"]),
  p("funny_concepts", "medium", "MONDAY MORNING", "SUNDAY SCARIES", ["Coffee", "Commute", "Groan", "Week"], ["Dread", "Tomorrow", "Anxious", "Weekend-over"]),
  p("funny_concepts", "medium", "AWKWARD SILENCE", "SMALL TALK", ["Pause", "Stare", "Cough", "Elevator"], ["Weather", "Chat", "Filler", "Polite"]),
  p("funny_concepts", "medium", "SECRET ADMIRER", "CRUSH", ["Note", "Anonymous", "Blush", "Mystery"], ["Butterflies", "Stare", "Nervous", "Like"]),
  p("funny_concepts", "hard", "PROCRASTINATION", "BURNOUT", ["Later", "Deadline", "Scroll", "Avoid"], ["Exhausted", "Empty", "Overwork", "Crash"]),
  p("funny_concepts", "hard", "INVISIBLE FRIEND", "IMAGINARY AUDIENCE", ["Childhood", "Talk", "Unseen", "Play"], ["Spotlight", "Watchers", "Ego", "Stage"]),
  p("funny_concepts", "hard", "DEJA VU", "BRAIN FREEZE", ["Repeat", "Familiar", "Glitch", "Before"], ["Ice-cream", "Forehead", "Cold", "Ouch"]),

  // Geography & space remain first-class, with unique clues (not cloned templates).
  p("geography_countries", "easy", "BRAZIL", "ARGENTINA", ["Carnival", "Amazon", "Samba", "Football"], ["Tango", "Steak", "Pampas", "Mate"]),
  p("geography_countries", "easy", "CANADA", "UNITED STATES", ["Maple", "Hockey", "Mounties", "Sorry"], ["Stars-and-stripes", "Capitol", "Eagle", "Dollar"]),
  p("geography_countries", "easy", "EGYPT", "LIBYA", ["Pyramids", "Nile", "Pharaoh", "Desert"], ["Sahara", "Oil", "Mediterranean", "Tripoli"]),
  p("geography_countries", "medium", "ICELAND", "GREENLAND", ["Geysers", "Sagas", "Reykjavik", "Volcano"], ["Ice-sheet", "Inuit", "Arctic", "Sparse"]),
  p("geography_countries", "medium", "JAPAN", "SOUTH KOREA", ["Sushi", "Shinkansen", "Cherry", "Islands"], ["K-pop", "Seoul", "Kimchi", "Peninsula"]),
  p("geography_countries", "hard", "BHUTAN", "NEPAL", ["Happiness", "Dzong", "Himalaya", "Dragon"], ["Everest", "Kathmandu", "Gurkha", "Temples"]),
  p("geography_countries", "hard", "KYRGYZSTAN", "TAJIKISTAN", ["Yurts", "Nomads", "Tian-Shan", "Horses"], ["Pamirs", "Persian", "Dushanbe", "Peaks"]),

  p("capitals_flags", "easy", "PARIS", "BERLIN", ["Eiffel", "Baguette", "Seine", "Romance"], ["Wall", "Brats", "Gate", "History"]),
  p("capitals_flags", "easy", "TOKYO", "BEIJING", ["Shibuya", "Sushi", "Neon", "Cherry"], ["Forbidden", "Pandas", "Hutongs", "Wall"]),
  p("capitals_flags", "easy", "CAIRO", "NAIROBI", ["Nile", "Pyramids", "Sphinx", "Bazaar"], ["Safari", "Highlands", "Traffic", "Park"]),
  p("capitals_flags", "medium", "REYKJAVIK", "OSLO", ["Hot-springs", "Colorful", "North", "Hallgrimskirkja"], ["Fjords", "Viking", "Nobel", "Forest"]),
  p("capitals_flags", "medium", "SINGAPORE", "HONG KONG", ["Merlion", "Hawker", "Garden-city", "Fine"], ["Harbor", "Peak", "Neon", "Ferries"]),
  p("capitals_flags", "hard", "TBILISI", "YEREVAN", ["Wine", "Old-town", "Sulfur", "Caucasus"], ["Apricot", "Cascade", "Ararat", "Brandy"]),
  p("capitals_flags", "hard", "VADUZ", "ANDORRA LA VELLA", ["Castle", "Tiny", "Alpine", "Stamps"], ["Pyrenees", "Duty-free", "Ski", "Microstate"]),

  p("landmarks_monuments", "easy", "EIFFEL TOWER", "LEANING TOWER OF PISA", ["Iron", "Paris", "Sparkle", "Lattice"], ["Tilt", "Italy", "Bells", "Marble"]),
  p("landmarks_monuments", "easy", "STATUE OF LIBERTY", "CHRIST THE REDEEMER", ["Torch", "Harbor", "Crown", "Gift"], ["Arms", "Rio", "Hill", "Blessing"]),
  p("landmarks_monuments", "easy", "PYRAMIDS OF GIZA", "COLOSSEUM", ["Pharaohs", "Sand", "Tombs", "Triangle"], ["Gladiators", "Rome", "Arena", "Arches"]),
  p("landmarks_monuments", "medium", "TAJ MAHAL", "RED FORT", ["Marble", "Love", "Dome", "Agra"], ["Delhi", "Mughal", "Sandstone", "Walls"]),
  p("landmarks_monuments", "medium", "MACHU PICCHU", "CHICHEN ITZA", ["Andes", "Inca", "Terraces", "Mist"], ["Maya", "Pyramid", "Equinox", "Yucatan"]),
  p("landmarks_monuments", "hard", "PETRA", "PERSEPOLIS", ["Rose-rock", "Treasury", "Siq", "Jordan"], ["Columns", "Persia", "Reliefs", "Iran"]),
  p("landmarks_monuments", "hard", "ANGKOR WAT", "BOROBUDUR", ["Towers", "Khmer", "Jungle", "Moat"], ["Stupa", "Java", "Buddhist", "Stone"]),

  p("maps_physical", "easy", "AMAZON RIVER", "NILE RIVER", ["Rainforest", "Longest-volume", "Anaconda", "Basin"], ["Egypt", "Delta", "Flood", "Crocodile"]),
  p("maps_physical", "easy", "SAHARA DESERT", "GOBI DESERT", ["Dunes", "Camels", "Hottest", "Africa"], ["Mongolia", "Cold", "Steppe", "Dust"]),
  p("maps_physical", "easy", "HIMALAYAS", "ANDES", ["Everest", "Asia", "Snow", "Range"], ["South-America", "Condor", "Long", "Spine"]),
  p("maps_physical", "medium", "MOUNT EVEREST", "K2", ["Highest", "Nepal", "Sherpa", "Summit"], ["Pakistan", "Savage", "Karakoram", "Steep"]),
  p("maps_physical", "medium", "GREAT BARRIER REEF", "BELIZE BARRIER REEF", ["Coral", "Australia", "Bleach", "Dive"], ["Caribbean", "Atoll", "Blue-hole", "Cay"]),
  p("maps_physical", "hard", "FJORD", "ATOLL", ["Norway", "Glacier-cut", "Steep", "Inlet"], ["Ring", "Lagoon", "Coral", "Island"]),
  p("maps_physical", "hard", "TECTONIC PLATE", "FAULT LINE", ["Drift", "Crust", "Collide", "Mantle"], ["Quake", "Crack", "Slip", "San-Andreas"]),

  p("space_astronomy", "easy", "SATURN", "JUPITER", ["Rings", "Pale", "Moons", "Gas"], ["Largest", "Spot", "Storm", "King"]),
  p("space_astronomy", "easy", "COMET", "ASTEROID", ["Tail", "Ice", "Visit", "Dirty-snowball"], ["Rock", "Belt", "Craters", "Orbit"]),
  p("space_astronomy", "easy", "ROCKET", "SATELLITE", ["Launch", "Fuel", "Countdown", "Thrust"], ["Orbit", "Signal", "Dish", "Beep"]),
  p("space_astronomy", "medium", "BLACK HOLE", "NEUTRON STAR", ["Swallow", "Horizon", "Gravity", "Dark"], ["Dense", "Pulse", "Spin", "Leftover"]),
  p("space_astronomy", "medium", "MILKY WAY", "ANDROMEDA", ["Our-galaxy", "Spiral", "Band", "Home"], ["Neighbor", "Collision-bound", "Spiral", "M31"]),
  p("space_astronomy", "hard", "WORMHOLE", "WARP DRIVE", ["Shortcut", "Tunnel", "Sci-fi", "Bridge"], ["Faster", "Fold", "Starship", "Fiction"]),
  p("space_astronomy", "hard", "PULSAR", "QUASAR", ["Lighthouse", "Spin", "Beam", "Dead-star"], ["Bright", "Distant", "Black-hole-engine", "Jet"]),

  p("planets_universe", "easy", "MARS", "VENUS", ["Red", "Rover", "Dust", "Neighbor"], ["Hottest", "Clouds", "Twin", "Morning-star"]),
  p("planets_universe", "easy", "MOON", "EUROPA", ["Tide", "Craters", "Night", "Cheese-joke"], ["Ice", "Jupiter", "Ocean", "Crack"]),
  p("planets_universe", "easy", "ALIEN", "ASTRONAUT", ["UFO", "Green", "Visit", "Abduct"], ["Suit", "Helmet", "NASA", "Float"]),
  p("planets_universe", "medium", "GALAXY", "NEBULA", ["Spiral", "Stars", "Billions", "Island"], ["Cloud", "Birth", "Color", "Gas"]),
  p("planets_universe", "medium", "SPACE STATION", "SPACE SHUTTLE", ["Modules", "Crew", "Orbit", "Lab"], ["Wings", "Reusable", "Landing", "Cargo"]),
  p("planets_universe", "hard", "BIG BANG", "HEAT DEATH", ["Origin", "Expand", "Start", "Echo"], ["End", "Entropy", "Cold", "Fade"]),
  p("planets_universe", "hard", "PARALLAX", "REDSHIFT", ["Shift", "Distance", "Nearby", "Angle"], ["Away", "Stretch", "Doppler", "Expand"]),
];

export function sqlQuote(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function sqlTextArray(values: readonly string[]): string {
  if (values.length === 0) return "'{}'::text[]";
  return `ARRAY[${values.map(sqlQuote).join(", ")}]::text[]`;
}

export function drawPromptsInsertSql(): string {
  const rows = DRAW_PROMPTS.map(
    (word) =>
      `(${sqlQuote(word.category)}, ${sqlQuote(word.difficulty)}, ${sqlQuote(word.word)}, ${sqlTextArray(word.aliases)})`,
  );
  return `insert into public.draw_words (category, difficulty, word, aliases) values\n  ${rows.join(",\n  ")}\non conflict (word) do nothing;`;
}

export function impPairsInsertSql(): string {
  const rows = IMP_WORD_PAIRS.map(
    (pair) =>
      `(${sqlQuote(pair.category)}, ${sqlQuote(pair.difficulty)}, ${sqlQuote(pair.actualWord)}, ${sqlQuote(pair.imposterWord)}, ${sqlTextArray(pair.actualClues)}, ${sqlTextArray(pair.imposterClues)})`,
  );
  return `insert into public.imp_word_pairs (category, difficulty, actual_word, imposter_word, actual_clues, imposter_clues) values\n  ${rows.join(",\n  ")}\non conflict (actual_word, imposter_word) do update set\n    category = excluded.category,\n    difficulty = excluded.difficulty,\n    actual_clues = excluded.actual_clues,\n    imposter_clues = excluded.imposter_clues;`;
}

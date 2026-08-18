/**
 * **The emoji set — curated, and inserted as plain text.**
 *
 * Two decisions here, and the second is the one that matters for phase 7.
 *
 * **1. An emoji is TEXT, not a node.** There is no schema addition, no atom, no NodeView and no
 * upstream extension: choosing a row inserts the Unicode character itself. Everything follows from
 * that — a stored document needs no parser to render, copies into any other application intact,
 * survives a plain-text export, and `jz-prose` has nothing to paint. The alternative (a node holding a
 * shortcode, rendered as an image) is what editors do when they need custom emoji; we do not, and it
 * would make every consumer's stored HTML depend on our stylesheet to be legible.
 *
 * **2. The list is CURATED, not the Unicode catalogue.** Full emoji data with keywords is ~2,000
 * entries and hundreds of kilobytes, and it would sit in the bundle of every page that imports the
 * editor. This is the set people actually reach for while writing prose — a few hundred, hand-picked,
 * with the aliases that make them findable. The honest cost is stated rather than hidden: a rarer
 * glyph is not in the menu, and the answer is the operating system's own picker, which every platform
 * ships and binds to a key.
 *
 * Written as tuples rather than objects because at this length the object syntax IS the file: `["🎉",
 * "party popper", "tada", "celebrate"]` reads as data, and `{ char: …, name: …, keywords: […] }`
 * repeated three hundred times reads as a schema.
 */

/** `[character, name, ...aliases]`. The name is what the row shows; the aliases are only matched. */
type EmojiTuple = readonly [char: string, name: string, ...keywords: string[]];

export interface EmojiEntry {
  /** Doubles as the row id — a character is unique in this list by construction. */
  char: string;
  name: string;
  keywords: readonly string[];
}

const EMOJI_DATA: readonly EmojiTuple[] = [
  /* ---------------------------------------------------------------- smileys */
  ["😀", "grinning face", "smile", "smiley", "happy"],
  ["😃", "grinning face with big eyes", "smile", "happy"],
  ["😄", "grinning face with smiling eyes", "smile", "happy"],
  ["😁", "beaming face", "grin"],
  ["😆", "grinning squinting face", "laugh", "haha"],
  ["😅", "grinning face with sweat", "phew", "relief"],
  ["🤣", "rolling on the floor laughing", "rofl", "lol"],
  ["😂", "face with tears of joy", "joy", "lol", "crying"],
  ["🙂", "slightly smiling face", "smile", "smiley"],
  ["🙃", "upside down face", "sarcasm", "irony"],
  ["😉", "winking face", "wink"],
  ["😊", "smiling face with smiling eyes", "blush", "smiley", "happy"],
  ["😇", "smiling face with halo", "angel", "innocent"],
  ["😍", "smiling face with heart eyes", "love", "crush"],
  ["🥰", "smiling face with hearts", "love", "adore"],
  ["😘", "face blowing a kiss", "kiss", "love"],
  ["😗", "kissing face", "kiss"],
  ["🤗", "hugging face", "hug"],
  ["🤩", "star struck", "starry", "excited", "wow"],
  ["🤔", "thinking face", "hmm", "think"],
  ["🤨", "face with raised eyebrow", "skeptical", "suspicious"],
  ["😐", "neutral face", "meh"],
  ["😑", "expressionless face", "blank"],
  ["😶", "face without mouth", "silent", "speechless"],
  ["🙄", "face with rolling eyes", "eyeroll", "whatever"],
  ["😏", "smirking face", "smirk", "smug"],
  ["😒", "unamused face", "unimpressed", "meh"],
  ["😞", "disappointed face", "sad"],
  ["😔", "pensive face", "sad", "thoughtful"],
  ["😴", "sleeping face", "sleep", "zzz", "tired"],
  ["🤤", "drooling face", "hungry"],
  ["😪", "sleepy face", "tired"],
  ["😵", "face with crossed out eyes", "dizzy", "dead"],
  ["🤐", "zipper mouth face", "quiet", "secret"],
  ["🥴", "woozy face", "drunk", "confused"],
  ["🤑", "money mouth face", "rich", "cash"],
  ["🤯", "exploding head", "mindblown", "shocked"],
  ["😳", "flushed face", "embarrassed", "surprised"],
  ["🥺", "pleading face", "puppy", "please"],
  ["😢", "crying face", "sad", "tear"],
  ["😭", "loudly crying face", "sob", "sad"],
  ["😤", "face with steam from nose", "triumph", "frustrated"],
  ["😠", "angry face", "mad"],
  ["😡", "pouting face", "rage", "angry"],
  ["🤬", "face with symbols on mouth", "swearing", "cursing"],
  ["😱", "face screaming in fear", "scream", "shock"],
  ["😨", "fearful face", "scared"],
  ["😰", "anxious face with sweat", "nervous", "worried"],
  ["😥", "sad but relieved face", "phew"],
  ["🤢", "nauseated face", "sick", "gross"],
  ["🤮", "face vomiting", "sick", "gross"],
  ["🤧", "sneezing face", "sick", "cold"],
  ["🥵", "hot face", "heat", "sweating"],
  ["🥶", "cold face", "freezing"],
  ["😷", "face with medical mask", "sick", "mask"],
  ["🤒", "face with thermometer", "sick", "fever"],
  ["🤕", "face with head bandage", "hurt", "injured"],
  ["🤠", "cowboy hat face", "cowboy", "yeehaw"],
  ["🥳", "partying face", "party", "celebrate", "birthday"],
  ["😎", "smiling face with sunglasses", "cool", "sunglasses"],
  ["🤓", "nerd face", "nerd", "geek", "glasses"],
  ["🧐", "face with monocle", "inspect", "scrutiny"],
  ["😬", "grimacing face", "awkward", "eek"],
  ["🙈", "see no evil monkey", "monkey", "hide"],
  ["🙉", "hear no evil monkey", "monkey"],
  ["🙊", "speak no evil monkey", "monkey", "quiet"],
  ["💀", "skull", "dead", "danger"],
  ["👻", "ghost", "halloween", "boo"],
  ["👽", "alien", "ufo", "space"],
  ["🤖", "robot", "bot", "ai", "automation"],
  ["💩", "pile of poo", "poop", "crap"],
  ["🤡", "clown face", "clown"],

  /* ---------------------------------------------------------------- gestures + people */
  ["👍", "thumbs up", "+1", "yes", "approve", "lgtm"],
  ["👎", "thumbs down", "-1", "no", "reject"],
  ["👌", "ok hand", "ok", "perfect"],
  ["🤌", "pinched fingers", "italian"],
  ["✌️", "victory hand", "peace", "v"],
  ["🤞", "crossed fingers", "luck", "hope"],
  ["🤟", "love you gesture", "ily"],
  ["🤘", "sign of the horns", "rock"],
  ["🤙", "call me hand", "shaka", "hangloose"],
  ["👈", "backhand index pointing left", "left", "point"],
  ["👉", "backhand index pointing right", "right", "point"],
  ["👆", "backhand index pointing up", "up", "point"],
  ["👇", "backhand index pointing down", "down", "point"],
  ["☝️", "index pointing up", "point", "one"],
  ["✋", "raised hand", "stop", "high five"],
  ["🖐️", "hand with fingers splayed", "five"],
  ["🖖", "vulcan salute", "spock", "star trek"],
  ["👋", "waving hand", "wave", "hello", "bye"],
  ["🤝", "handshake", "deal", "agreement"],
  ["🙏", "folded hands", "please", "thanks", "pray"],
  ["✍️", "writing hand", "write", "sign"],
  ["💪", "flexed biceps", "strong", "muscle"],
  ["🦾", "mechanical arm", "prosthetic", "strong"],
  ["👏", "clapping hands", "clap", "applause", "bravo"],
  ["🙌", "raising hands", "celebrate", "praise", "hooray"],
  ["🫶", "heart hands", "love"],
  ["🤲", "palms up together", "please", "offer"],
  ["🫡", "saluting face", "salute", "yes sir"],
  ["🤦", "person facepalming", "facepalm", "smh"],
  ["🤷", "person shrugging", "shrug", "idk"],
  ["🙋", "person raising hand", "question", "volunteer"],
  ["🧑‍💻", "technologist", "developer", "coder", "programmer"],
  ["👀", "eyes", "look", "watching", "review"],
  ["👁️", "eye", "look", "see"],
  ["🧠", "brain", "smart", "mind"],
  ["🦻", "ear with hearing aid", "listen", "accessibility"],

  /* ---------------------------------------------------------------- hearts + symbols */
  ["❤️", "red heart", "love", "heart"],
  ["🧡", "orange heart", "love"],
  ["💛", "yellow heart", "love"],
  ["💚", "green heart", "love"],
  ["💙", "blue heart", "love"],
  ["💜", "purple heart", "love"],
  ["🖤", "black heart", "love"],
  ["🤍", "white heart", "love"],
  ["💔", "broken heart", "heartbreak", "sad"],
  ["💕", "two hearts", "love"],
  ["💯", "hundred points", "100", "perfect", "score"],
  ["💥", "collision", "boom", "explosion"],
  ["💫", "dizzy", "stars"],
  ["⭐", "star", "favourite", "favorite"],
  ["🌟", "glowing star", "sparkle", "shine"],
  ["✨", "sparkles", "magic", "shiny", "new"],
  ["⚡", "high voltage", "lightning", "fast", "zap"],
  ["🔥", "fire", "hot", "lit", "flame"],
  ["🎉", "party popper", "tada", "celebrate", "launch", "ship"],
  ["🎊", "confetti ball", "celebrate", "party"],
  ["🎈", "balloon", "party", "birthday"],
  ["🎁", "wrapped gift", "present", "birthday"],
  ["🏆", "trophy", "win", "award", "champion"],
  ["🥇", "1st place medal", "gold", "first", "win"],
  ["🎯", "bullseye", "target", "goal", "accurate"],
  ["🚀", "rocket", "launch", "ship", "fast", "deploy"],
  ["💡", "light bulb", "idea", "insight", "tip"],
  ["✅", "check mark button", "done", "yes", "complete", "pass"],
  ["☑️", "check box with check", "done", "checked"],
  ["✔️", "check mark", "done", "yes"],
  ["❌", "cross mark", "no", "wrong", "fail", "error"],
  ["⛔", "no entry", "forbidden", "stop"],
  ["🚫", "prohibited", "no", "ban"],
  ["⚠️", "warning", "caution", "alert"],
  ["❗", "exclamation mark", "important", "warning"],
  ["❓", "question mark", "question", "help"],
  ["ℹ️", "information", "info"],
  ["🔴", "red circle", "record", "stop", "blocked"],
  ["🟠", "orange circle", "warning"],
  ["🟡", "yellow circle", "pending"],
  ["🟢", "green circle", "go", "ok", "healthy"],
  ["🔵", "blue circle", "info"],
  ["⚪", "white circle", "empty"],
  ["⚫", "black circle", "filled"],
  ["🔺", "red triangle pointing up", "increase", "up"],
  ["🔻", "red triangle pointing down", "decrease", "down"],
  ["🔒", "locked", "secure", "private"],
  ["🔓", "unlocked", "open", "public"],
  ["🔑", "key", "password", "access"],
  ["🔍", "magnifying glass", "search", "find", "zoom"],
  ["🔗", "link", "url", "chain"],
  ["📌", "pushpin", "pin", "important"],
  ["📎", "paperclip", "attachment", "attach"],
  ["♻️", "recycling", "recycle", "refactor"],
  ["🆕", "new button", "new"],
  ["🆗", "ok button", "ok"],
  ["🔝", "top arrow", "top", "up"],
  ["➡️", "right arrow", "next", "right"],
  ["⬅️", "left arrow", "back", "left"],
  ["⬆️", "up arrow", "up"],
  ["⬇️", "down arrow", "down"],
  ["🔄", "counterclockwise arrows", "refresh", "sync", "retry"],
  ["♾️", "infinity", "endless"],

  /* ---------------------------------------------------------------- work + objects */
  ["💻", "laptop", "computer", "code", "work"],
  ["🖥️", "desktop computer", "monitor", "screen"],
  ["⌨️", "keyboard", "type", "input"],
  ["🖱️", "computer mouse", "click"],
  ["📱", "mobile phone", "phone", "mobile"],
  ["🖨️", "printer", "print"],
  ["💾", "floppy disk", "save", "disk"],
  ["💿", "optical disk", "cd", "disc"],
  ["🔌", "electric plug", "power", "connect"],
  ["🔋", "battery", "power", "charge"],
  ["📷", "camera", "photo", "picture"],
  ["🎥", "movie camera", "video", "film"],
  ["🎬", "clapper board", "action", "film"],
  ["🎤", "microphone", "mic", "sing", "podcast"],
  ["🎧", "headphone", "music", "listen"],
  ["🔔", "bell", "notification", "alert"],
  ["🔕", "bell with slash", "mute", "silent"],
  ["📣", "megaphone", "announce", "shout"],
  ["📢", "loudspeaker", "announce", "broadcast"],
  ["📅", "calendar", "date", "schedule"],
  ["📆", "tear off calendar", "date", "schedule"],
  ["⏰", "alarm clock", "time", "reminder"],
  ["⏳", "hourglass not done", "waiting", "loading", "time"],
  ["⌛", "hourglass done", "time up", "finished"],
  ["📈", "chart increasing", "growth", "up", "metrics"],
  ["📉", "chart decreasing", "loss", "down", "metrics"],
  ["📊", "bar chart", "stats", "analytics", "data"],
  ["📋", "clipboard", "copy", "paste", "tasks"],
  ["📝", "memo", "note", "write", "edit"],
  ["📄", "page facing up", "document", "file"],
  ["📁", "file folder", "folder", "directory"],
  ["📦", "package", "box", "release", "shipping"],
  ["📮", "postbox", "mail", "send"],
  ["✉️", "envelope", "email", "mail", "message"],
  ["📧", "e-mail", "email", "mail"],
  ["💬", "speech balloon", "comment", "chat", "message"],
  ["🗨️", "left speech bubble", "comment", "quote"],
  ["💭", "thought balloon", "think", "idea"],
  ["🗒️", "spiral notepad", "notes", "todo"],
  ["📚", "books", "docs", "read", "library"],
  ["📖", "open book", "read", "docs"],
  ["🔖", "bookmark", "save", "tag"],
  ["🏷️", "label", "tag"],
  ["✏️", "pencil", "write", "edit"],
  ["🖊️", "pen", "write", "sign"],
  ["🧹", "broom", "clean", "cleanup", "sweep"],
  ["🧪", "test tube", "test", "experiment", "lab"],
  ["🔬", "microscope", "research", "inspect", "science"],
  ["🔭", "telescope", "look ahead", "vision"],
  ["🧭", "compass", "direction", "navigate"],
  ["🛠️", "hammer and wrench", "tools", "build", "fix"],
  ["🔧", "wrench", "fix", "config", "tool"],
  ["🔨", "hammer", "build", "fix"],
  ["🪛", "screwdriver", "fix", "tool"],
  ["⚙️", "gear", "settings", "config", "cog"],
  ["🧱", "brick", "wall", "build", "blocker"],
  ["🧩", "puzzle piece", "plugin", "extension", "piece"],
  ["🏗️", "building construction", "wip", "under construction"],
  ["🚧", "construction", "wip", "roadblock", "blocked"],
  ["🩹", "adhesive bandage", "patch", "hotfix", "bandaid"],
  ["🐛", "bug", "defect", "issue", "error"],
  ["🐞", "lady beetle", "bug", "ladybug"],
  ["🕷️", "spider", "crawler", "web"],
  ["🌐", "globe with meridians", "web", "internet", "world", "i18n"],
  ["🗺️", "world map", "map", "roadmap"],
  ["🏠", "house", "home"],
  ["🏢", "office building", "company", "work"],
  ["🏦", "bank", "money", "finance"],
  ["💰", "money bag", "cash", "budget", "revenue"],
  ["💳", "credit card", "payment", "billing"],
  ["🧾", "receipt", "invoice", "billing"],
  ["⚖️", "balance scale", "legal", "license", "fair"],
  ["🛡️", "shield", "security", "protect", "defence"],
  ["🚨", "police car light", "alert", "incident", "emergency"],
  ["🧯", "fire extinguisher", "incident", "put out"],
  ["🛑", "stop sign", "stop", "halt"],
  ["🚦", "traffic light", "status", "signal"],
  ["🗑️", "wastebasket", "delete", "trash", "remove"],
  ["🪄", "magic wand", "magic", "auto", "generate"],
  ["🧊", "ice", "cold", "frozen", "freeze"],
  ["⏸️", "pause button", "pause", "hold"],
  ["▶️", "play button", "play", "start", "resume"],
  ["⏹️", "stop button", "stop"],
  ["⏭️", "next track button", "skip", "next"],

  /* ---------------------------------------------------------------- nature + food + travel */
  ["☀️", "sun", "sunny", "weather"],
  ["🌤️", "sun behind small cloud", "weather"],
  ["☁️", "cloud", "weather", "cloudy"],
  ["🌧️", "cloud with rain", "rain", "weather"],
  ["⛈️", "cloud with lightning and rain", "storm", "weather"],
  ["❄️", "snowflake", "snow", "cold", "winter"],
  ["🌈", "rainbow", "pride", "colours", "colors"],
  ["🌊", "water wave", "ocean", "sea", "wave"],
  ["🌙", "crescent moon", "night", "moon", "dark mode"],
  ["🌞", "sun with face", "day", "light mode"],
  ["🌍", "globe showing europe africa", "earth", "world"],
  ["🌱", "seedling", "growth", "new", "plant"],
  ["🌳", "deciduous tree", "tree", "nature"],
  ["🌵", "cactus", "desert", "dry"],
  ["🌸", "cherry blossom", "flower", "spring", "sakura"],
  ["🌹", "rose", "flower", "love"],
  ["🍀", "four leaf clover", "luck", "lucky"],
  ["🍁", "maple leaf", "autumn", "canada"],
  ["🐶", "dog face", "dog", "puppy", "pet"],
  ["🐱", "cat face", "cat", "kitten", "pet"],
  ["🐭", "mouse face", "mouse"],
  ["🦊", "fox", "firefox"],
  ["🐻", "bear", "animal"],
  ["🐼", "panda", "animal"],
  ["🐧", "penguin", "linux", "animal"],
  ["🐦", "bird", "tweet", "animal"],
  ["🦉", "owl", "night", "wise"],
  ["🐢", "turtle", "slow", "tortoise"],
  ["🐍", "snake", "python"],
  ["🦄", "unicorn", "magic", "rare"],
  ["🐙", "octopus", "git", "animal"],
  ["🐳", "spouting whale", "docker", "whale"],
  ["☕", "hot beverage", "coffee", "tea", "break"],
  ["🍵", "teacup", "tea", "matcha"],
  ["🍺", "beer mug", "beer", "drinks", "cheers"],
  ["🥂", "clinking glasses", "cheers", "celebrate", "toast"],
  ["🍕", "pizza", "food", "lunch"],
  ["🍔", "hamburger", "burger", "food"],
  ["🍜", "steaming bowl", "noodles", "ramen", "food"],
  ["🍣", "sushi", "food", "japanese"],
  ["🍰", "shortcake", "cake", "dessert", "birthday"],
  ["🎂", "birthday cake", "birthday", "cake"],
  ["🍪", "cookie", "biscuit", "snack"],
  ["🍎", "red apple", "fruit", "apple"],
  ["🍌", "banana", "fruit"],
  ["🍓", "strawberry", "fruit"],
  ["🥑", "avocado", "fruit", "toast"],
  ["🌶️", "hot pepper", "spicy", "chili"],
  ["🧂", "salt", "seasoning"],
  ["✈️", "airplane", "flight", "travel"],
  ["🚗", "car", "drive", "travel"],
  ["🚲", "bicycle", "bike", "cycling"],
  ["🚂", "locomotive", "train", "travel"],
  ["🚢", "ship", "boat", "release"],
  ["🗓️", "spiral calendar", "planning", "schedule"],
  ["🏝️", "desert island", "holiday", "vacation", "beach"],
  ["⛺", "tent", "camping", "outdoors"],
  ["🎒", "backpack", "school", "travel"],
  ["🧳", "luggage", "travel", "trip"],
  ["🎮", "video game", "game", "gaming", "play"],
  ["🎲", "game die", "random", "dice", "chance"],
  ["🧸", "teddy bear", "toy", "cute"],
  ["🎨", "artist palette", "design", "art", "colours", "colors"],
  ["🎵", "musical note", "music", "song"],
  ["⚽", "soccer ball", "football", "sport"],
  ["🏀", "basketball", "sport"],
  ["🏃", "person running", "run", "sport", "fast"],
  ["🧘", "person in lotus position", "meditate", "calm", "yoga"],
  ["😺", "grinning cat", "cat", "happy"],
  ["🫠", "melting face", "melting", "overwhelmed"],
  ["🫥", "dotted line face", "invisible", "hidden"],
];

/** The set, as objects. Built once at module load — a `.map()` per keystroke would be the one
 *  genuinely hot path in this file. */
export const EMOJI: readonly EmojiEntry[] = EMOJI_DATA.map(([char, name, ...keywords]) => ({ char, name, keywords }));

/**
 * How many characters must follow the `:` before the menu appears.
 *
 * **Two, and it is the difference between a feature and an annoyance.** A lone `:` after a space is
 * ordinary punctuation — a time, a ratio, a label ("Note: …" only escapes because the colon is glued to
 * a word) — so opening a 300-row list on it would put a menu over the document several times a
 * paragraph. One character is not enough either: `:a` still matches a hundred rows and tells the user
 * nothing. The slash menu has no such floor because a bare `/` at a word boundary is already rare, and
 * a mention has none because showing the directory immediately is the whole point.
 */
export const EMOJI_MIN_QUERY = 2;

/**
 * The rows matching what has been typed after the `:`.
 *
 * **Name matches rank above alias matches, and a prefix above a mid-word hit.** With three hundred rows
 * an unranked `includes` puts "grinning face with sweat" above "smile" for `smi`, which reads as the
 * list being random. The comparison is cheap (one pass, one sort of the survivors) and the ordering is
 * what makes the first row usually right — which matters more here than anywhere else, because Enter
 * takes the first row.
 *
 * Under {@link EMOJI_MIN_QUERY} characters it returns NOTHING rather than everything. That is what
 * keeps the surface shut on a bare colon — and it is the ONE state that may show no rows and no menu.
 * Past the floor an empty result is an ANSWER and the menu says so; see `EmojiMenu`.
 *
 * **The needle is matched TOKEN BY TOKEN, and every token must hit.** A single contiguous match is
 * what made the surface feel broken: the names in this list are two and three words long, so
 * `:smiling face` matched nothing at all — "smiling face" is not a substring of "smiling face with
 * smiling eyes" only by luck, and "face smiling" never was. Per token, word order stops mattering,
 * `:red heart` finds the heart, and an entry's rank is its WORST token, so a row that prefix-matches
 * everything still sorts above one that scrapes a mid-word hit.
 */
export function filterEmoji(query: string): readonly EmojiEntry[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < EMOJI_MIN_QUERY) return [];
  const tokens = needle.split(/\s+/).filter((token) => token !== "");
  if (tokens.length === 0) return [];
  const scored: { entry: EmojiEntry; rank: number }[] = [];
  for (const entry of EMOJI) {
    const rank = rankEmoji(entry, tokens);
    if (rank !== null) scored.push({ entry, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.entry.name.length - b.entry.name.length);
  return scored.map((row) => row.entry);
}

/** The whole needle: every token has to match somewhere, and the entry is ranked by its worst one.
 *  `null` the moment a token misses — an AND, not a best-effort OR, because a query that keeps matching
 *  as you type words that are not there is a list that never narrows. */
function rankEmoji(entry: EmojiEntry, tokens: readonly string[]): number | null {
  let worst = 0;
  for (const token of tokens) {
    const rank = rankToken(entry, token);
    if (rank === null) return null;
    worst = Math.max(worst, rank);
  }
  return worst;
}

/** Lower is better; `null` means no match. The four tiers are name-prefix, alias-prefix, name-anywhere,
 *  alias-anywhere — in the order a person scanning the list would expect them. */
function rankToken(entry: EmojiEntry, needle: string): number | null {
  if (entry.name.startsWith(needle)) return 0;
  if (entry.keywords.some((keyword) => keyword.startsWith(needle))) return 1;
  if (entry.name.includes(needle)) return 2;
  if (entry.keywords.some((keyword) => keyword.includes(needle))) return 3;
  return null;
}

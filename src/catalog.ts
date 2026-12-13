export const zones = [
  {
    en: "Savanna",
    zh: "草原乐园",
    color: "#db8128",
    ids: [1, 5, 6, 2, 4, 7, 8, 10, 11, 14, 15, 60, 61],
  },
  {
    en: "Forest",
    zh: "森林乐园",
    color: "#2b864a",
    ids: [
      17, 19, 23, 13, 18, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 36, 38,
      39, 40, 48,
    ],
  },
  {
    en: "Polar World",
    zh: "极地乐园",
    color: "#4489bf",
    ids: [49, 58, 43, 45, 54, 56, 57, 72],
  },
  {
    en: "Wetlands",
    zh: "河岸乐园",
    color: "#17837b",
    ids: [9, 3, 46, 47, 37, 50, 63, 64, 73, 74],
  },
  {
    en: "Bird Garden",
    zh: "飞鸟乐园",
    color: "#9b56ad",
    ids: [35, 33, 55, 32, 34, 12, 16],
  },
  {
    en: "Ocean Bay",
    zh: "海洋乐园",
    color: "#1768bb",
    ids: [51, 67, 59, 52, 53, 41, 42, 44, 62, 65, 66, 68, 69, 70, 71, 75, 76],
  },
];
export type Habitat =
  | "bamboo"
  | "whale"
  | "grass"
  | "jungle"
  | "bank"
  | "rocks"
  | "snow"
  | "ocean"
  | "beach"
  | "river"
  | "branch"
  | "outback"
  | "hills"
  | "lake";
export interface Animal {
  id: number;
  key: string;
  en: string;
  zh: string;
  habitat: Habitat;
}
export const animals: Record<number, Animal> = {
  1: {
    id: 1,
    key: "african-lion",
    en: "African lion",
    zh: "非洲狮",
    habitat: "grass",
  },
  2: {
    id: 2,
    key: "white-rhino",
    en: "White rhino",
    zh: "白犀牛",
    habitat: "grass",
  },
  3: {
    id: 3,
    key: "hippopotamus",
    en: "Hippopotamus",
    zh: "河马",
    habitat: "bank",
  },
  4: { id: 4, key: "oryx", en: "Oryx", zh: "剑羚", habitat: "grass" },
  5: { id: 5, key: "giraffe", en: "Giraffe", zh: "长颈鹿", habitat: "grass" },
  6: { id: 6, key: "zebra", en: "Zebra", zh: "斑马", habitat: "grass" },
  7: { id: 7, key: "ostrich", en: "Ostrich", zh: "非洲鸵鸟", habitat: "grass" },
  8: { id: 8, key: "meerkat", en: "Meerkat", zh: "细尾獴", habitat: "grass" },
  9: {
    id: 9,
    key: "asian-elephant",
    en: "Asian elephant",
    zh: "亚洲象",
    habitat: "bank",
  },
  10: {
    id: 10,
    key: "red-kangaroo",
    en: "Red kangaroo",
    zh: "大赤袋鼠",
    habitat: "outback",
  },
  11: { id: 11, key: "emu", en: "Emu", zh: "鸸鹋", habitat: "outback" },
  12: {
    id: 12,
    key: "black-swan",
    en: "Black swan",
    zh: "黑天鹅",
    habitat: "lake",
  },
  13: { id: 13, key: "koala", en: "Koala", zh: "考拉", habitat: "outback" },
  14: { id: 14, key: "rhea", en: "Rhea", zh: "美洲鸵鸟", habitat: "grass" },
  15: { id: 15, key: "llama", en: "Llama", zh: "驼羊", habitat: "grass" },
  16: {
    id: 16,
    key: "black-necked-swan",
    en: "Black-necked swan",
    zh: "黑颈天鹅",
    habitat: "lake",
  },
  17: {
    id: 17,
    key: "giant-panda",
    en: "Giant panda",
    zh: "大熊猫",
    habitat: "bamboo",
  },
  18: {
    id: 18,
    key: "golden-takin",
    en: "Golden takin",
    zh: "金毛羚牛",
    habitat: "hills",
  },
  19: {
    id: 19,
    key: "bengal-tiger",
    en: "Bengal tiger",
    zh: "孟加拉虎",
    habitat: "jungle",
  },
  20: {
    id: 20,
    key: "amur-tiger",
    en: "Amur tiger",
    zh: "东北虎",
    habitat: "hills",
  },
  21: {
    id: 21,
    key: "south-china-tiger",
    en: "South China tiger",
    zh: "华南虎",
    habitat: "jungle",
  },
  22: {
    id: 22,
    key: "white-tiger",
    en: "White tiger",
    zh: "白虎",
    habitat: "jungle",
  },
  23: {
    id: 23,
    key: "golden-snub-nosed-monkey",
    en: "Golden snub-nosed monkey",
    zh: "川金丝猴",
    habitat: "hills",
  },
  24: {
    id: 24,
    key: "francois-langur",
    en: "François’ langur",
    zh: "黑叶猴",
    habitat: "jungle",
  },
  25: {
    id: 25,
    key: "proboscis-monkey",
    en: "Proboscis monkey",
    zh: "长鼻猴",
    habitat: "jungle",
  },
  26: {
    id: 26,
    key: "chimpanzee",
    en: "Chimpanzee",
    zh: "黑猩猩",
    habitat: "jungle",
  },
  27: {
    id: 27,
    key: "mandrill",
    en: "Mandrill",
    zh: "山魈",
    habitat: "jungle",
  },
  28: {
    id: 28,
    key: "giant-anteater",
    en: "Giant anteater",
    zh: "大食蚁兽",
    habitat: "jungle",
  },
  29: {
    id: 29,
    key: "marmoset",
    en: "Marmoset",
    zh: "绒猴",
    habitat: "jungle",
  },
  30: { id: 30, key: "gibbon", en: "Gibbon", zh: "长臂猿", habitat: "jungle" },
  31: {
    id: 31,
    key: "siamang",
    en: "Siamang",
    zh: "合趾猿",
    habitat: "jungle",
  },
  32: {
    id: 32,
    key: "hornbill",
    en: "Hornbill",
    zh: "犀鸟",
    habitat: "branch",
  },
  33: {
    id: 33,
    key: "sun-conure",
    en: "Sun conure",
    zh: "太阳锥尾鹦鹉",
    habitat: "branch",
  },
  34: {
    id: 34,
    key: "lorikeet",
    en: "Lorikeet",
    zh: "吸蜜鹦鹉",
    habitat: "branch",
  },
  35: { id: 35, key: "toucan", en: "Toucan", zh: "巨嘴鸟", habitat: "branch" },
  36: {
    id: 36,
    key: "komodo-dragon",
    en: "Komodo dragon",
    zh: "科莫多巨蜥",
    habitat: "rocks",
  },
  37: {
    id: 37,
    key: "anaconda",
    en: "Anaconda",
    zh: "南美水蚺",
    habitat: "river",
  },
  38: {
    id: 38,
    key: "corn-snake",
    en: "Corn snake",
    zh: "玉米蛇",
    habitat: "rocks",
  },
  39: {
    id: 39,
    key: "rainbow-boa",
    en: "Rainbow boa",
    zh: "彩虹蟒",
    habitat: "rocks",
  },
  40: {
    id: 40,
    key: "albino-python",
    en: "Albino python",
    zh: "黄金蟒",
    habitat: "rocks",
  },
  41: {
    id: 41,
    key: "south-american-sea-lion",
    en: "South American sea lion",
    zh: "南美海狮",
    habitat: "beach",
  },
  42: {
    id: 42,
    key: "spotted-seal",
    en: "Spotted seal",
    zh: "斑海豹",
    habitat: "beach",
  },
  43: { id: 43, key: "walrus", en: "Walrus", zh: "海象", habitat: "snow" },
  44: {
    id: 44,
    key: "south-american-fur-seal",
    en: "South American fur seal",
    zh: "南美毛皮海狮",
    habitat: "beach",
  },
  45: {
    id: 45,
    key: "arctic-wolf",
    en: "Arctic wolf",
    zh: "北极狼",
    habitat: "snow",
  },
  46: { id: 46, key: "capybara", en: "Capybara", zh: "水豚", habitat: "bank" },
  47: {
    id: 47,
    key: "asian-small-clawed-otter",
    en: "Asian small-clawed otter",
    zh: "亚洲小爪水獭",
    habitat: "bank",
  },
  48: {
    id: 48,
    key: "brown-bear",
    en: "Brown bear",
    zh: "棕熊",
    habitat: "hills",
  },
  49: {
    id: 49,
    key: "polar-bear",
    en: "Polar bear",
    zh: "北极熊",
    habitat: "snow",
  },
  50: {
    id: 50,
    key: "african-manatee",
    en: "African manatee",
    zh: "西非海牛",
    habitat: "river",
  },
  51: {
    id: 51,
    key: "beluga-whale",
    en: "Beluga whale",
    zh: "白鲸",
    habitat: "whale",
  },
  52: {
    id: 52,
    key: "pacific-white-sided-dolphin",
    en: "Pacific white-sided dolphin",
    zh: "太平洋白边海豚",
    habitat: "ocean",
  },
  53: {
    id: 53,
    key: "indo-pacific-bottlenose-dolphin",
    en: "Indo-Pacific bottlenose dolphin",
    zh: "印太瓶鼻海豚",
    habitat: "ocean",
  },
  54: {
    id: 54,
    key: "chinstrap-penguin",
    en: "Chinstrap penguin",
    zh: "帽带企鹅",
    habitat: "snow",
  },
  55: {
    id: 55,
    key: "great-white-pelican",
    en: "Great white pelican",
    zh: "白鹈鹕",
    habitat: "bank",
  },
  56: {
    id: 56,
    key: "gentoo-penguin",
    en: "Gentoo penguin",
    zh: "巴布亚企鹅",
    habitat: "snow",
  },
  57: {
    id: 57,
    key: "adelie-penguin",
    en: "Adélie penguin",
    zh: "阿德利企鹅",
    habitat: "snow",
  },
  58: {
    id: 58,
    key: "emperor-penguin",
    en: "Emperor penguin",
    zh: "帝企鹅",
    habitat: "snow",
  },
  59: {
    id: 59,
    key: "green-sea-turtle",
    en: "Green sea turtle",
    zh: "绿海龟",
    habitat: "ocean",
  },
  60: {
    id: 60,
    key: "african-spurred-tortoise",
    en: "African spurred tortoise",
    zh: "苏卡达象龟",
    habitat: "grass",
  },
  61: {
    id: 61,
    key: "aldabra-giant-tortoise",
    en: "Aldabra giant tortoise",
    zh: "亚达伯拉象龟",
    habitat: "rocks",
  },
  62: {
    id: 62,
    key: "spotted-garden-eel",
    en: "Spotted garden eel",
    zh: "哈氏异康吉鳗",
    habitat: "ocean",
  },
  63: {
    id: 63,
    key: "alligator-gar",
    en: "Alligator gar",
    zh: "鳄雀鳝",
    habitat: "river",
  },
  64: {
    id: 64,
    key: "arapaima",
    en: "Arapaima",
    zh: "海象鱼",
    habitat: "river",
  },
  65: {
    id: 65,
    key: "scalloped-hammerhead",
    en: "Scalloped hammerhead",
    zh: "路氏双髻鲨",
    habitat: "ocean",
  },
  66: {
    id: 66,
    key: "reef-manta-ray",
    en: "Reef manta ray",
    zh: "阿氏前口蝠鲼",
    habitat: "ocean",
  },
  67: {
    id: 67,
    key: "whale-shark",
    en: "Whale shark",
    zh: "鲸鲨",
    habitat: "ocean",
  },
  68: {
    id: 68,
    key: "japanese-spider-crab",
    en: "Japanese spider crab",
    zh: "日本蜘蛛蟹",
    habitat: "ocean",
  },
  69: {
    id: 69,
    key: "horned-sea-star",
    en: "Horned sea star",
    zh: "原瘤海星",
    habitat: "ocean",
  },
  70: {
    id: 70,
    key: "moon-jelly",
    en: "Moon jelly",
    zh: "海月水母",
    habitat: "ocean",
  },
  71: {
    id: 71,
    key: "giant-pacific-octopus",
    en: "Giant Pacific octopus",
    zh: "北太平洋巨型章鱼",
    habitat: "ocean",
  },
  72: {
    id: 72,
    key: "arctic-fox",
    en: "Arctic fox",
    zh: "北极狐",
    habitat: "snow",
  },
  73: {
    id: 73,
    key: "chinese-sturgeon",
    en: "Chinese sturgeon",
    zh: "中华鲟",
    habitat: "river",
  },
  74: {
    id: 74,
    key: "giant-salamander",
    en: "Giant salamander",
    zh: "大鲵",
    habitat: "river",
  },
  75: {
    id: 75,
    key: "sea-urchin",
    en: "Sea urchin",
    zh: "海胆",
    habitat: "ocean",
  },
  76: { id: 76, key: "ray", en: "Ray", zh: "鳐鱼", habitat: "ocean" },
};
const files = import.meta.glob<string>(
  "../public/assets/images/*-{512,1024}.webp",
  { eager: true, import: "default", query: "?url" },
);
export function photo(id: number, large = false) {
  return files[
    "../public/assets/images/" +
      animals[id].key +
      "-" +
      (large ? 1024 : 512) +
      ".webp"
  ];
}
export function region(id: number) {
  return zones.find((z) => z.ids.includes(id))!;
}
export function exhibit(id: number, cn: boolean) {
  if (id === 17) return cn ? "熊猫竹林" : "Panda Bamboo Grove";
  if (id === 51) return cn ? "白鲸馆" : "Beluga Hall";
  if (id === 67) return cn ? "鲸鲨馆" : "Whale Shark Aquarium";
  const a = animals[id];
  return cn ? a.zh + "展区" : a.en + " Habitat";
}

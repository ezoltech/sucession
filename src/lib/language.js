const RING_NAMES = {
  "፲፪ቱ ሃዋርያት ቅዱሳን": "The 12 Holy Apostles",
  "፴፮ቱ ቅዱሳት አንስት": "The 36 Holy Women",
  "፸፪ቱ አርድዕት": "The 72 Disciples",
  "፫፻፲፰ቱ ርቱዐነ ሃይማኖት": "The 318 Orthodox Fathers",
  "ቅዱሳን ነቢያት አበዊነ": "Holy Prophets",
  "እግዝእትነ ቅድስት በክልኤ ማርያም ወላዲተ አምላክ": "The Virgin Mary, Mother of God",
  "ርዕሰ መነኮሳት አባ እንጦንስ ገዳማዊ": "Anthony the Great",
  "ሊቀ ሰማዕታት ማር ቅዱስ ጊዮርጊስ": "Saint George",
};

const ARM_NAMES = {
  Top: "Prophets",
  Right: "Virgin Mary",
  Bottom: "Monastic Fathers",
  Left: "Martyrs",
  "Top centre": "Prophets",
  "Right centre": "Virgin Mary",
  "Bottom centre": "Monastic Fathers",
  "Left centre": "Martyrs",
};

const UI = {
  amharic: {
    overview: "አጠቃላይ",
    replay: "እንደገና አሳይ",
    fullscreen: "ሙሉ ማያ",
    centre: "መሃል",
    groups: "ቡድኖች",
    search: "ክበቦችንና ቡድኖችን ፈልግ",
    notes: "ማስታወሻዎች",
    circles: "ክበቦች",
    group: "ቡድን",
    layer: "ሽፋን",
    position: "ቦታ",
    circlesInGroup: "በዚህ ቡድን ውስጥ ያሉ ክበቦች",
    star: "በGitHub ኮከብ ጨምር",
    light: "ብርሃን",
    dark: "ጨለማ",
  },
  english: {
    overview: "Overview",
    replay: "Replay",
    fullscreen: "Fullscreen",
    centre: "Centre",
    groups: "Groups",
    search: "Search circles and groups",
    notes: "Notes",
    circles: "Circles",
    group: "Group",
    layer: "Layer",
    position: "Position",
    circlesInGroup: "Circles in this group",
    star: "Star on GitHub",
    light: "Light",
    dark: "Dark",
  },
  geez: {
    overview: "አጠቃላይ",
    replay: "እንደገና",
    fullscreen: "ሙሉ ማያ",
    centre: "መካከል",
    groups: "ቡድኖች",
    search: "ፈትሽ",
    notes: "ነገረ ታሪክ",
    circles: "ክበቦች",
    group: "ቡድን",
    layer: "ሽፋን",
    position: "ቦታ",
    circlesInGroup: "ክበቦች",
    star: "Star on GitHub",
    light: "Light",
    dark: "Dark",
  },
};

export function uiText(lang, key) {
  return UI[lang]?.[key] ?? UI.english[key] ?? key;
}

export function ringName(name, lang, nameEnglish) {
  if (lang !== "english") return name;
  return nameEnglish || RING_NAMES[name] || name;
}

export function groupName(name, lang) {
  if (lang !== "english") return name;
  return ARM_NAMES[name] || name;
}

function titleFromImage(image) {
  if (typeof image !== "string") return null;
  const file = image
    .split("/")
    .pop()
    ?.replace(/\.[^.]+$/, "");
  if (!file) return null;
  return file
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function localizedNodeData(data, lang, node) {
  if (!data) return data;
  if (lang === "english") {
    const fallbackTitle =
      data.titleEnglish ||
      titleFromImage(data.image) ||
      (!data.isPlaceholder && node
        ? `Circle ${node.layer}.${node.index + 1}`
        : "Untitled");
    return {
      ...data,
      title: fallbackTitle,
      subtitle: data.subtitleEnglish || "",
      subtitleLabel: data.subtitleLabelEnglish || "",
      description: data.descriptionEnglish?.length
        ? data.descriptionEnglish
        : data.isPlaceholder
          ? []
          : [],
      details: data.detailsEnglish || [],
    };
  }
  if (lang === "amharic") {
    return {
      ...data,
      title: data.titleAmharic || data.title,
      subtitle: data.subtitleAmharic || data.subtitle,
      subtitleLabel: data.subtitleLabelAmharic || data.subtitleLabel,
      description: data.descriptionAmharic?.length
        ? data.descriptionAmharic
        : data.description,
      details: data.detailsAmharic || data.details,
    };
  }
  return data;
}

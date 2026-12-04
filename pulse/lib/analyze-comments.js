import { redactText, stripPlaceholders } from "./redact.js";

const STOP = new Set(
  `a an the and or to of for in on at is are was were be been being with from that this it we you they i our your their not but if as by about into over after before more most some any very just than then so too also can could should would will have has had do does did my me he she his her its them there here when what which who how why all each other than lecture lectures session sessions workshop workshops during class classes student students really quite feel felt like just very from into about were was this that they them their your our`
    .split(/\s+/)
);

const POSITIVE = new Set(
  "clear helpful great excellent engaging organized organised useful supportive interesting fair practical good kind calm prepared welcoming constructive encouraging thorough".split(" ")
);

const NEGATIVE = new Set(
  "confusing unclear slow boring late poor hard difficult disorganized disorganised rude unfair noisy broken missing waste overwhelming rushed messy delayed frustrating inconsistent incomplete unhelpful cramped cold chaotic".split(" ")
);

export function classifySentiment(text) {
  const words = String(text || "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  let positive = 0;
  let negative = 0;
  for (const word of words) {
    if (POSITIVE.has(word)) positive += 1;
    if (NEGATIVE.has(word)) negative += 1;
  }
  if (positive && negative) return "MIXED";
  if (negative) return "NEGATIVE";
  if (positive) return "POSITIVE";
  return "NEUTRAL";
}

export function keywords(text) {
  return stripPlaceholders(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP.has(word));
}

function excerpt(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= 180) return clean;
  return `${clean.slice(0, 177)}...`;
}

function majoritySentiment(items) {
  const counts = { POSITIVE: 0, NEUTRAL: 0, NEGATIVE: 0, MIXED: 0 };
  for (const item of items) counts[item.sentiment] += 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function confidenceFor(count) {
  if (count >= 5) return "high";
  if (count >= 3) return "medium";
  return "low";
}

export function analyzeComments(comments, names = []) {
  const prepared = comments
    .map((comment) => {
      const text = redactText(comment.text || "", names).trim();
      return {
        id: comment.id,
        text,
        sentiment: classifySentiment(text),
        tokens: [...new Set(keywords(text))]
      };
    })
    .filter((comment) => comment.text);

  const buckets = new Map();
  for (const comment of prepared) {
    for (const token of comment.tokens) {
      if (!buckets.has(token)) buckets.set(token, []);
      buckets.get(token).push(comment);
    }
  }

  const minimum = prepared.length >= 4 ? 2 : 1;
  const themes = [...buckets.entries()]
    .map(([token, items]) => {
      const unique = [];
      const seen = new Set();
      for (const item of items) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        unique.push(item);
      }
      return { token, items: unique };
    })
    .filter((bucket) => bucket.items.length >= minimum)
    .sort((a, b) => {
      if (b.items.length !== a.items.length) return b.items.length - a.items.length;
      const aNeg = a.items.filter((item) => item.sentiment === "NEGATIVE").length;
      const bNeg = b.items.filter((item) => item.sentiment === "NEGATIVE").length;
      return bNeg - aNeg;
    })
    .slice(0, 6)
    .map((bucket) => ({
      label: bucket.token,
      description: `${bucket.items.length} comment${bucket.items.length === 1 ? "" : "s"} mention "${bucket.token}".`,
      sentiment: majoritySentiment(bucket.items),
      confidence: confidenceFor(bucket.items.length),
      commentIds: bucket.items.map((item) => item.id),
      commentCount: bucket.items.length,
      excerpts: bucket.items.slice(0, 2).map((item) => excerpt(item.text))
    }));

  const sentimentCounts = { POSITIVE: 0, NEUTRAL: 0, NEGATIVE: 0, MIXED: 0 };
  for (const comment of prepared) sentimentCounts[comment.sentiment] += 1;

  const summary = prepared.length
    ? `${prepared.length} written comment${prepared.length === 1 ? "" : "s"} reviewed. ${sentimentCounts.NEGATIVE} negative, ${sentimentCounts.POSITIVE} positive, ${sentimentCounts.MIXED} mixed, and ${sentimentCounts.NEUTRAL} neutral. ${
        themes.length
          ? `Recurring words: ${themes.map((theme) => theme.label).join(", ")}.`
          : "No word was repeated often enough to suggest a theme."
      }`
    : "No written comments were available, so no themes were created.";

  const suggestedActions = themes
    .filter((theme) => theme.sentiment === "NEGATIVE" || theme.sentiment === "MIXED")
    .map((theme) => `Review the comments that mention "${theme.label}" before deciding whether this needs an owner.`);

  return {
    summary,
    confidence: prepared.length >= 8 ? "medium" : "low — small number of comments",
    suggestedActions,
    themes,
    sentimentsByCommentId: Object.fromEntries(prepared.map((comment) => [comment.id, comment.sentiment]))
  };
}

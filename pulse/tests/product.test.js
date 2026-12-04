import test from "node:test";
import assert from "node:assert/strict";
import { analyzeComments } from "../lib/analyze-comments.js";
import { redactText } from "../lib/redact.js";
import { groupBreakdownAllowed } from "../lib/privacy.js";
import { assessComparison } from "../lib/scoring.js";
import { assertPublishable } from "../lib/survey-rules.js";
import { surveyWriteSchema } from "../lib/validators.js";

const comments = [
  { id: "1", text: "The lecture slides were unclear and the pace felt rushed." },
  { id: "2", text: "Slides were unclear and hard to follow." },
  { id: "3", text: "The pace was rushed and the room was noisy." },
  { id: "4", text: "The workshop was practical and the lecturer was supportive." },
  { id: "5", text: "Practical exercises were helpful and well organized." },
  { id: "6", text: "The room was noisy and the materials were missing." },
  { id: "7", text: "Materials were missing and the instructions were unclear." },
  { id: "8", text: "The lecturer was supportive and the session felt engaging. Email me at ada@example.com." }
];

test("analysis only cites comments that were supplied", () => {
  const result = analyzeComments(comments, ["Ada Lovelace"]);
  assert.match(result.summary, /8 written comments/);
  assert.ok(result.themes.length > 0);
  for (const theme of result.themes) {
    assert.ok(theme.commentIds.length >= 1);
    assert.equal(theme.commentCount, theme.commentIds.length);
    for (const id of theme.commentIds) assert.ok(comments.some((comment) => comment.id === id));
  }
  assert.equal(result.themes.some((theme) => theme.label === "invented"), false);
});

test("redaction removes emails and known names before review", () => {
  const clean = redactText("Ada Lovelace said email ada@example.com or call 555-010-1234", ["Ada Lovelace"]);
  assert.equal(clean.includes("ada@example.com"), false);
  assert.equal(clean.includes("Ada"), false);
  assert.equal(clean.includes("555"), false);
});

test("group figures stay hidden when any cohort is small", () => {
  assert.equal(groupBreakdownAllowed([6, 3], 5), false);
  assert.equal(groupBreakdownAllowed([6, 5], 5), true);
  assert.equal(groupBreakdownAllowed([], 5), false);
});

test("trend flags a real drop and withholds a small sample", () => {
  const previous = {
    questions: { teaching_quality: { type: "RATING", scale: "1-5", average: 4.5, count: 10, prompt: "Teaching" } },
    negative: { share: 10, classifiable: 10 }
  };
  const current = {
    questions: { teaching_quality: { type: "RATING", scale: "1-5", average: 3.4, count: 10, prompt: "Teaching" } },
    negative: { share: 40, classifiable: 10 }
  };
  const fair = assessComparison({ previous, current, samePopulation: true, minSample: 5 });
  assert.equal(fair.rows[0].flagged, true);
  assert.equal(fair.negative.flagged, true);

  const small = assessComparison({
    previous,
    current: { ...current, questions: { teaching_quality: { ...current.questions.teaching_quality, count: 2 } } },
    samePopulation: true,
    minSample: 5
  });
  assert.equal(small.rows[0].comparable, false);
  assert.match(small.rows[0].reason, /Fewer than 5/);
});

test("anonymous surveys cannot be published with resubmission", () => {
  const errors = assertPublishable({
    title: "Week 8",
    endsAt: new Date(Date.now() + 86400000).toISOString(),
    anonymity: "ANONYMOUS",
    allowResubmit: true,
    groupIds: ["group"],
    questions: [{ type: "RATING", prompt: "Teaching", minRating: 1, maxRating: 5 }]
  });
  assert.ok(errors.some((error) => error.includes("Anonymous")));
});

test("survey draft schema accepts a comparable rating question", () => {
  const parsed = surveyWriteSchema.parse({
    title: "Week 8 check-in",
    anonymity: "ANONYMOUS",
    endsAt: new Date(Date.now() + 86400000).toISOString(),
    groupIds: ["group-1"],
    questions: [{
      type: "RATING",
      prompt: "How clear was the teaching?",
      comparableKey: "teaching_quality",
      options: []
    }]
  });
  assert.equal(parsed.questions[0].comparableKey, "teaching_quality");
  assert.equal(parsed.minSampleSize, 5);
});

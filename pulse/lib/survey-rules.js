export function assertPublishable(survey, now = new Date()) {
  const errors = [];
  if (!survey.title?.trim()) errors.push("Add a title.");
  if (!survey.endsAt) errors.push("Add an end time.");
  else if (new Date(survey.endsAt) <= now) errors.push("The end time must be in the future.");
  if (survey.startsAt && survey.endsAt && new Date(survey.startsAt) >= new Date(survey.endsAt)) {
    errors.push("The start time must be before the end time.");
  }
  if (!survey.questions?.length) errors.push("Add at least one question.");
  const groupCount = survey.groupIds?.length || survey.targets?.length || 0;
  if (!groupCount) errors.push("Select at least one group.");
  if (survey.anonymity === "ANONYMOUS" && survey.allowResubmit) {
    errors.push("Anonymous surveys cannot allow a second submission.");
  }
  if (survey.minSampleSize && survey.minSampleSize < 3) {
    errors.push("The minimum sample size must be at least 3.");
  }

  for (const question of survey.questions || []) {
    if (!question.prompt?.trim()) errors.push("Every question needs a prompt.");
    if (["SINGLE_CHOICE", "MULTIPLE_CHOICE"].includes(question.type)) {
      const options = (question.options || []).map((option) => option.trim()).filter(Boolean);
      if (options.length < 2) errors.push(`"${question.prompt || "Choice question"}" needs at least two options.`);
    }
    if (question.type === "RATING" && Number(question.minRating) >= Number(question.maxRating)) {
      errors.push(`"${question.prompt || "Rating"}" needs a maximum higher than its minimum.`);
    }
  }

  return errors;
}

function hasAnswer(question, answer) {
  if (!answer) return false;
  if (question.type === "RATING") return answer.ratingValue != null;
  if (question.type === "TEXT") return Boolean(answer.textValue?.trim());
  return (answer.choiceValues || []).length > 0;
}

export function validateAnswers(questions, answers) {
  const errors = [];
  const byQuestion = new Map((answers || []).map((answer) => [answer.questionId, answer]));

  for (const question of questions) {
    const answer = byQuestion.get(question.id);
    if (question.required && !hasAnswer(question, answer)) {
      errors.push(`Answer required: ${question.prompt}`);
      continue;
    }
    if (!answer) continue;

    if (question.type === "RATING" && answer.ratingValue != null) {
      if (answer.ratingValue < question.minRating || answer.ratingValue > question.maxRating) {
        errors.push(`Rating is outside the allowed scale for "${question.prompt}".`);
      }
    }

    if (question.type === "SINGLE_CHOICE" && (answer.choiceValues || []).length > 1) {
      errors.push(`Select one option for "${question.prompt}".`);
    }

    if (question.type === "YES_NO") {
      const value = answer.choiceValues?.[0];
      if (value && !["Yes", "No"].includes(value)) errors.push(`Choose Yes or No for "${question.prompt}".`);
    }

    if (["SINGLE_CHOICE", "MULTIPLE_CHOICE"].includes(question.type)) {
      for (const choice of answer.choiceValues || []) {
        if (!(question.options || []).includes(choice)) errors.push(`"${choice}" is not an option.`);
      }
    }

    if (answer.textValue && answer.textValue.length > 4000) errors.push("A comment is too long.");
    if (answer.comment && answer.comment.length > 2000) errors.push("A comment is too long.");
    if (!question.allowComment && answer.comment && question.type !== "TEXT") {
      errors.push(`"${question.prompt}" does not accept an extra comment.`);
    }
  }

  return errors;
}

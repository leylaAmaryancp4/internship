export function average(values) {
  const nums = values.filter((value) => typeof value === "number" && !Number.isNaN(value));
  if (!nums.length) return null;
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 100) / 100;
}

export function responseRate(submitted, eligible) {
  if (!eligible) return 0;
  return Math.round((submitted / eligible) * 1000) / 10;
}

export function scoreQuestion(question, answers) {
  if (question.type === "RATING") {
    const values = answers.map((answer) => answer.ratingValue).filter((value) => value != null);
    return {
      type: "RATING",
      prompt: question.prompt,
      category: question.category,
      scale: `${question.minRating}-${question.maxRating}`,
      count: values.length,
      average: average(values)
    };
  }

  if (question.type === "YES_NO") {
    const values = answers.map((answer) => answer.choiceValues?.[0]).filter(Boolean);
    const yes = values.filter((value) => value === "Yes").length;
    return {
      type: "YES_NO",
      prompt: question.prompt,
      category: question.category,
      scale: "percent-yes",
      count: values.length,
      average: values.length ? Math.round((yes / values.length) * 1000) / 10 : null,
      yes,
      no: values.length - yes
    };
  }

  const counts = {};
  for (const answer of answers) {
    for (const choice of answer.choiceValues || []) {
      counts[choice] = (counts[choice] || 0) + 1;
    }
  }
  return {
    type: question.type,
    prompt: question.prompt,
    category: question.category,
    scale: (question.options || []).join("|"),
    count: answers.length,
    average: null,
    distribution: counts
  };
}

export function negativeShare(answers) {
  const classifiable = answers.filter((answer) => answer.sentiment);
  const negative = classifiable.filter((answer) => answer.sentiment === "NEGATIVE").length;
  return {
    classifiable: classifiable.length,
    negative,
    share: classifiable.length ? Math.round((negative / classifiable.length) * 1000) / 10 : null
  };
}

export function scoreSurvey(survey, responses) {
  const answers = responses.flatMap((response) => response.answers || []);
  const questions = {};
  for (const question of survey.questions || []) {
    if (!question.comparableKey) continue;
    const related = answers.filter((answer) => answer.questionId === question.id);
    questions[question.comparableKey] = scoreQuestion(question, related);
  }
  const textAnswers = answers.filter((answer) => answer.textValue || answer.comment);
  return {
    id: survey.id,
    title: survey.title,
    questions,
    negative: negativeShare(textAnswers.map((answer) => ({
      sentiment: answer.sentiment
    })))
  };
}

function sameScale(left, right) {
  return left && right && left.type === right.type && left.scale === right.scale;
}

export function assessComparison({
  previous,
  current,
  samePopulation,
  minSample,
  ratingDrop = 0.4,
  yesDrop = 10,
  negativeShareRise = 10
}) {
  const keys = [...new Set([...Object.keys(previous.questions || {}), ...Object.keys(current.questions || {})])];
  const rows = keys.map((key) => {
    const left = previous.questions[key];
    const right = current.questions[key];
    if (!left || !right) {
      return {
        key,
        prompt: (right || left).prompt,
        comparable: false,
        reason: "This question is not in both surveys.",
        previous: left || null,
        current: right || null
      };
    }
    const compatible = sameScale(left, right);
    const sampleOk = left.count >= minSample && right.count >= minSample;
    const numeric = left.average != null && right.average != null && (left.type === "RATING" || left.type === "YES_NO");
    let delta = null;
    let flagged = false;
    let reason = null;
    if (!samePopulation) reason = "The surveys did not target the same groups.";
    else if (!compatible) reason = "The question type or scale differs.";
    else if (!sampleOk) reason = `Fewer than ${minSample} answers in one period.`;
    else if (!numeric) reason = "This question has no single average.";
    else {
      delta = Math.round((right.average - left.average) * 100) / 100;
      const drop = left.type === "YES_NO" ? yesDrop : ratingDrop;
      flagged = left.average - right.average >= drop;
    }
    return {
      key,
      prompt: right.prompt || left.prompt,
      category: right.category || left.category,
      type: right.type,
      comparable: Boolean(samePopulation && compatible && sampleOk && numeric),
      reason,
      previousAverage: left.average,
      currentAverage: right.average,
      previousCount: left.count,
      currentCount: right.count,
      delta,
      flagged
    };
  });

  let negative = null;
  if (
    samePopulation &&
    previous.negative?.share != null &&
    current.negative?.share != null &&
    previous.negative.classifiable >= minSample &&
    current.negative.classifiable >= minSample
  ) {
    const delta = Math.round((current.negative.share - previous.negative.share) * 10) / 10;
    negative = {
      previous: previous.negative.share,
      current: current.negative.share,
      delta,
      flagged: delta >= negativeShareRise,
      previousClassifiable: previous.negative.classifiable,
      currentClassifiable: current.negative.classifiable
    };
  } else {
    negative = {
      previous: previous.negative?.share ?? null,
      current: current.negative?.share ?? null,
      delta: null,
      flagged: false,
      reason: "Negative-share comparison needs the same population and enough classified comments."
    };
  }

  return { rows, negative, samePopulation };
}

export function recurringLabels(previousLabels, currentLabels) {
  const previous = new Set(previousLabels.map(normalizeLabel));
  return currentLabels.filter((label) => previous.has(normalizeLabel(label)));
}

export function normalizeLabel(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

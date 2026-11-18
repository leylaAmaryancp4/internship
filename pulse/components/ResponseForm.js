"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const field = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal";

function initialState(questions, draft) {
  const saved = new Map((draft || []).map((answer) => [answer.questionId, answer]));
  return Object.fromEntries(questions.map((question) => [question.id, {
    ratingValue: saved.get(question.id)?.ratingValue ?? "",
    textValue: saved.get(question.id)?.textValue || "",
    choiceValues: saved.get(question.id)?.choiceValues || [],
    comment: saved.get(question.id)?.comment || ""
  }]));
}

export default function ResponseForm({ surveyId, questions, draft }) {
  const router = useRouter();
  const [answers, setAnswers] = useState(() => initialState(questions, draft));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function patch(questionId, next) {
    setAnswers((current) => ({ ...current, [questionId]: { ...current[questionId], ...next } }));
  }

  function payload() {
    return {
      answers: questions.map((question) => {
        const answer = answers[question.id];
        return {
          questionId: question.id,
          ratingValue: answer.ratingValue === "" ? null : Number(answer.ratingValue),
          textValue: answer.textValue,
          choiceValues: answer.choiceValues,
          comment: answer.comment
        };
      })
    };
  }

  async function send(url) {
    setPending(true);
    setError("");
    setMessage("");
    const response = await fetch(url, {
      method: url.endsWith("/draft") ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload())
    });
    const result = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      const details = Array.isArray(result.details) ? ` ${result.details.join(" ")}` : "";
      setError(`${result.error || "Could not save your response."}${details}`);
      return;
    }
    setMessage(url.endsWith("/draft") ? "Draft saved." : "Response submitted.");
    router.refresh();
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={(event) => { event.preventDefault(); send(`/api/surveys/${surveyId}/responses`); }}>
      {questions.map((question, index) => {
        const answer = answers[question.id];
        return (
          <fieldset className="rounded-2xl border border-line bg-card p-5" key={question.id}>
            <legend className="px-2 text-sm font-semibold">{index + 1}. {question.prompt}</legend>
            {question.type === "RATING" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Array.from({ length: question.maxRating - question.minRating + 1 }, (_, offset) => question.minRating + offset).map((value) => (
                  <label className="rounded-lg border border-line px-3 py-2 text-sm" key={value}>
                    <input className="mr-2" type="radio" name={question.id} checked={Number(answer.ratingValue) === value} onChange={() => patch(question.id, { ratingValue: value })} required={question.required} />
                    {value}
                  </label>
                ))}
              </div>
            )}
            {question.type === "YES_NO" && (
              <div className="mt-3 flex gap-4 text-sm">
                {["Yes", "No"].map((value) => (
                  <label key={value}>
                    <input className="mr-2" type="radio" name={question.id} checked={answer.choiceValues[0] === value} onChange={() => patch(question.id, { choiceValues: [value] })} required={question.required} />
                    {value}
                  </label>
                ))}
              </div>
            )}
            {question.type === "SINGLE_CHOICE" && (
              <div className="mt-3 space-y-2 text-sm">
                {question.options.map((option) => (
                  <label className="block" key={option}>
                    <input className="mr-2" type="radio" name={question.id} checked={answer.choiceValues[0] === option} onChange={() => patch(question.id, { choiceValues: [option] })} required={question.required} />
                    {option}
                  </label>
                ))}
              </div>
            )}
            {question.type === "MULTIPLE_CHOICE" && (
              <div className="mt-3 space-y-2 text-sm">
                {question.options.map((option) => (
                  <label className="block" key={option}>
                    <input
                      className="mr-2"
                      type="checkbox"
                      checked={answer.choiceValues.includes(option)}
                      onChange={(event) => patch(question.id, {
                        choiceValues: event.target.checked
                          ? [...answer.choiceValues, option]
                          : answer.choiceValues.filter((value) => value !== option)
                      })}
                    />
                    {option}
                  </label>
                ))}
              </div>
            )}
            {question.type === "TEXT" && (
              <textarea className={field} rows={4} value={answer.textValue} onChange={(event) => patch(question.id, { textValue: event.target.value })} required={question.required} />
            )}
            {question.allowComment && question.type !== "TEXT" && (
              <label className="mt-4 block text-sm font-semibold">Comment, optional
                <textarea className={field} rows={2} value={answer.comment} onChange={(event) => patch(question.id, { comment: event.target.value })} />
              </label>
            )}
          </fieldset>
        );
      })}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {message && <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900" role="status">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold" disabled={pending} type="button" onClick={() => send(`/api/surveys/${surveyId}/draft`)}>Save draft</button>
        <button className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending} type="submit">Submit</button>
      </div>
    </form>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const field = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal";
const keys = [
  ["teaching_quality", "Teaching quality"],
  ["materials_quality", "Learning materials"],
  ["organization", "Organization"],
  ["facilities", "Facilities"],
  ["overall", "Overall"]
];

function blankQuestion() {
  return {
    localId: crypto.randomUUID(),
    type: "RATING",
    prompt: "",
    required: true,
    allowComment: true,
    minRating: 1,
    maxRating: 5,
    optionsText: "",
    category: "Teaching",
    comparableKey: "teaching_quality"
  };
}

function toLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function send(url, method, body) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(result.details) ? ` ${result.details.join(" ")}` : "";
    throw new Error(`${result.error || "The survey could not be saved."}${details}`);
  }
  return result;
}

export default function SurveyEditor({ surveyId, initial, scheduleOnly = false }) {
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [anonymity, setAnonymity] = useState(initial?.anonymity || "ANONYMOUS");
  const [allowResubmit, setAllowResubmit] = useState(Boolean(initial?.allowResubmit));
  const [startsAt, setStartsAt] = useState(toLocal(initial?.startsAt));
  const [endsAt, setEndsAt] = useState(toLocal(initial?.endsAt));
  const [reminders, setReminders] = useState((initial?.reminderOffsetsHours || []).join(", "));
  const [minSampleSize, setMinSampleSize] = useState(initial?.minSampleSize || 5);
  const [groupIds, setGroupIds] = useState(initial?.groupIds || []);
  const [questions, setQuestions] = useState(
    initial?.questions?.length
      ? initial.questions.map((question) => ({
          localId: question.id || crypto.randomUUID(),
          type: question.type,
          prompt: question.prompt,
          required: question.required,
          allowComment: question.allowComment,
          minRating: question.minRating,
          maxRating: question.maxRating,
          optionsText: (question.options || []).join("\n"),
          category: question.category || "",
          comparableKey: question.comparableKey || ""
        }))
      : [blankQuestion()]
  );

  useEffect(() => {
    if (scheduleOnly) return;
    fetch("/api/groups")
      .then((response) => response.json())
      .then((result) => setGroups(Array.isArray(result) ? result.filter((group) => !group.archived) : []))
      .catch(() => setGroups([]));
  }, [scheduleOnly]);

  function updateQuestion(localId, patch) {
    setQuestions((current) => current.map((question) => question.localId === localId ? { ...question, ...patch } : question));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const offsets = reminders.split(",").map((item) => Number(item.trim())).filter((item) => Number.isInteger(item) && item > 0);
    try {
      if (scheduleOnly) {
        await send(`/api/surveys/${surveyId}`, "PATCH", {
          description,
          endsAt: endsAt ? new Date(endsAt).toISOString() : null,
          reminderOffsetsHours: offsets
        });
        router.push(`/dashboard/surveys/${surveyId}`);
        router.refresh();
        return;
      }
      const payload = {
        title,
        description,
        anonymity,
        allowResubmit: anonymity === "IDENTIFIED" && allowResubmit,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
        reminderOffsetsHours: offsets,
        minSampleSize: Number(minSampleSize),
        groupIds,
        questions: questions.map((question) => ({
          type: question.type,
          prompt: question.prompt,
          required: question.required,
          allowComment: question.type !== "TEXT" && question.allowComment,
          minRating: Number(question.minRating),
          maxRating: Number(question.maxRating),
          options: question.optionsText.split("\n").map((option) => option.trim()).filter(Boolean),
          category: question.category || null,
          comparableKey: question.comparableKey || null
        }))
      };
      const saved = surveyId
        ? await send(`/api/surveys/${surveyId}`, "PATCH", payload)
        : await send("/api/surveys", "POST", payload);
      router.push(`/dashboard/surveys/${saved.id}`);
      router.refresh();
    } catch (saveError) {
      setError(saveError.message);
      setSaving(false);
    }
  }

  return (
    <form className="mt-8 space-y-6" onSubmit={save}>
      {!scheduleOnly && (
        <label className="block text-sm font-semibold">Title
          <input className={field} value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} />
        </label>
      )}
      <label className="block text-sm font-semibold">Description
        <textarea className={field} value={description} onChange={(event) => setDescription(event.target.value)} rows={3} maxLength={2000} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {!scheduleOnly && (
          <label className="text-sm font-semibold">Opens
            <input className={field} type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
          </label>
        )}
        <label className="text-sm font-semibold">Closes
          <input className={field} type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required={!scheduleOnly} />
        </label>
        <label className="text-sm font-semibold">Reminder hours after opening
          <input className={field} value={reminders} onChange={(event) => setReminders(event.target.value)} placeholder="48, 96" />
        </label>
        {!scheduleOnly && (
          <label className="text-sm font-semibold">Minimum sample size
            <input className={field} type="number" min={3} max={500} value={minSampleSize} onChange={(event) => setMinSampleSize(event.target.value)} />
          </label>
        )}
      </div>
      {!scheduleOnly && (
        <>
          <fieldset className="rounded-2xl border border-line bg-card p-5">
            <legend className="px-2 text-sm font-semibold">Who can be linked to an answer</legend>
            <label className="mt-3 flex gap-3 text-sm">
              <input type="radio" name="anonymity" checked={anonymity === "ANONYMOUS"} onChange={() => setAnonymity("ANONYMOUS")} />
              Anonymous. Completion is tracked separately, and answers are stored without a student id.
            </label>
            <label className="mt-3 flex gap-3 text-sm">
              <input type="radio" name="anonymity" checked={anonymity === "IDENTIFIED"} onChange={() => setAnonymity("IDENTIFIED")} />
              Identified. Staff can see who completed the survey. Comments in analysis are still shown without names.
            </label>
            {anonymity === "IDENTIFIED" && (
              <label className="mt-4 flex gap-3 text-sm">
                <input type="checkbox" checked={allowResubmit} onChange={(event) => setAllowResubmit(event.target.checked)} />
                Allow a student to replace their submission.
              </label>
            )}
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold">Target groups</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {groups.map((group) => (
                <label className="flex gap-3 rounded-xl border border-line bg-card px-3 py-2 text-sm" key={group.id}>
                  <input
                    type="checkbox"
                    checked={groupIds.includes(group.id)}
                    onChange={(event) => setGroupIds((current) => event.target.checked ? [...current, group.id] : current.filter((id) => id !== group.id))}
                  />
                  {group.name}
                </label>
              ))}
              {groups.length === 0 && <p className="text-sm text-ink/60">Create a student group before publishing.</p>}
            </div>
          </fieldset>
          <div className="space-y-4">
            {questions.map((question, index) => (
              <fieldset className="rounded-2xl border border-line bg-card p-5" key={question.localId}>
                <legend className="px-2 text-sm font-semibold">Question {index + 1}</legend>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold sm:col-span-2">Prompt
                    <input className={field} value={question.prompt} onChange={(event) => updateQuestion(question.localId, { prompt: event.target.value })} required />
                  </label>
                  <label className="text-sm font-semibold">Type
                    <select className={field} value={question.type} onChange={(event) => updateQuestion(question.localId, { type: event.target.value })}>
                      <option value="RATING">Rating</option>
                      <option value="SINGLE_CHOICE">Single choice</option>
                      <option value="MULTIPLE_CHOICE">Multiple choice</option>
                      <option value="YES_NO">Yes / No</option>
                      <option value="TEXT">Open text</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Comparison key
                    <select className={field} value={question.comparableKey} onChange={(event) => updateQuestion(question.localId, { comparableKey: event.target.value })}>
                      <option value="">No comparison</option>
                      {keys.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  {question.type === "RATING" && (
                    <>
                      <label className="text-sm font-semibold">Minimum
                        <input className={field} type="number" min={1} max={9} value={question.minRating} onChange={(event) => updateQuestion(question.localId, { minRating: Number(event.target.value) })} />
                      </label>
                      <label className="text-sm font-semibold">Maximum
                        <input className={field} type="number" min={2} max={10} value={question.maxRating} onChange={(event) => updateQuestion(question.localId, { maxRating: Number(event.target.value) })} />
                      </label>
                    </>
                  )}
                  {(question.type === "SINGLE_CHOICE" || question.type === "MULTIPLE_CHOICE") && (
                    <label className="text-sm font-semibold sm:col-span-2">Options, one per line
                      <textarea className={field} rows={3} value={question.optionsText} onChange={(event) => updateQuestion(question.localId, { optionsText: event.target.value })} />
                    </label>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                  <label className="flex gap-2"><input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(question.localId, { required: event.target.checked })} /> Required</label>
                  {question.type !== "TEXT" && (
                    <label className="flex gap-2"><input type="checkbox" checked={question.allowComment} onChange={(event) => updateQuestion(question.localId, { allowComment: event.target.checked })} /> Optional comment</label>
                  )}
                  {questions.length > 1 && (
                    <button className="font-semibold text-clay" type="button" onClick={() => setQuestions((current) => current.filter((item) => item.localId !== question.localId))}>Remove</button>
                  )}
                </div>
              </fieldset>
            ))}
            <button className="rounded-lg border border-line px-4 py-2 text-sm font-semibold" type="button" onClick={() => setQuestions((current) => [...current, blankQuestion()])}>Add question</button>
          </div>
        </>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      <button className="rounded-lg bg-ink px-5 py-2.5 font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={saving} type="submit">
        {saving ? "Saving…" : scheduleOnly ? "Save schedule" : "Save draft"}
      </button>
    </form>
  );
}

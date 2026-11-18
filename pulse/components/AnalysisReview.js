"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AnalysisReview({ surveyId, analysis, canEdit }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [split, setSplit] = useState({});

  async function send(url, method, body) {
    setPending(true);
    setError("");
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : "{}"
    });
    const result = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(result.error || "The analysis could not be updated.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-8 space-y-5">
      {canEdit && (
        <button className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending} type="button" onClick={() => send(`/api/surveys/${surveyId}/analyze`, "POST")}>
          {analysis ? "Run analysis again" : "Analyze written comments"}
        </button>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {!analysis && <p className="text-sm text-ink/65">No analysis has been stored yet. Themes are created only from comments that were actually submitted.</p>}
      {analysis && (
        <>
          <section className="rounded-2xl border border-line bg-card p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-clay">Version {analysis.version} · {analysis.provider}</p>
            <p className="mt-3 leading-7">{analysis.summary}</p>
            <p className="mt-2 text-sm text-ink/60">Confidence: {analysis.confidence}</p>
            {analysis.suggestedActions?.length > 0 && (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">
                {analysis.suggestedActions.map((action) => <li key={action}>{action}</li>)}
              </ul>
            )}
          </section>
          {analysis.themes.filter((theme) => theme.status !== "MERGED").map((theme) => (
            <article className="rounded-2xl border border-line bg-card p-5" key={theme.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl">{theme.label}</h2>
                <p className="text-xs font-bold uppercase tracking-wide text-ink/55">{theme.status} · {theme.sentiment} · {theme.commentCount}</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink/70">{theme.description}</p>
              <ul className="mt-4 space-y-2">
                {theme.excerpts.map((item) => (
                  <li className="rounded-xl bg-paper px-3 py-2 text-sm" key={item.id}>{item.excerpt}</li>
                ))}
              </ul>
              {canEdit && theme.status !== "DISMISSED" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" type="button" disabled={pending} onClick={() => send(`/api/themes/${theme.id}`, "PATCH", { action: "approve" })}>Approve</button>
                  <button className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" type="button" disabled={pending} onClick={() => {
                    const label = window.prompt("Theme name", theme.label);
                    if (label) send(`/api/themes/${theme.id}`, "PATCH", { action: "rename", label });
                  }}>Rename</button>
                  <button className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" type="button" disabled={pending} onClick={() => send(`/api/themes/${theme.id}`, "PATCH", { action: "dismiss" })}>Dismiss</button>
                  <a className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white" href={`/dashboard/issues/new?themeId=${theme.id}&surveyId=${surveyId}&title=${encodeURIComponent(theme.label)}`}>Create issue</a>
                  <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    const selected = [...event.currentTarget.querySelectorAll("input:checked")].map((input) => input.value);
                    send(`/api/themes/${theme.id}`, "PATCH", { action: "split", label: split[theme.id] || "", commentIds: selected });
                  }}>
                    {theme.excerpts.map((item) => (
                      <label className="text-xs" key={item.answerId}>
                        <input className="mr-1" type="checkbox" value={item.answerId} />
                        Split
                      </label>
                    ))}
                    <input className="rounded-lg border border-line px-2 py-1 text-sm" placeholder="New theme" value={split[theme.id] || ""} onChange={(event) => setSplit((current) => ({ ...current, [theme.id]: event.target.value }))} />
                    <button className="text-sm font-semibold text-clay" type="submit">Split selected</button>
                  </form>
                </div>
              )}
            </article>
          ))}
        </>
      )}
    </div>
  );
}

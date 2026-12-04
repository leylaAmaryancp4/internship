"use client";

export default function PrintButton() {
  return (
    <button className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => window.print()}>
      Print / PDF
    </button>
  );
}

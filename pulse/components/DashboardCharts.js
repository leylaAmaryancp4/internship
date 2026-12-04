"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function DashboardCharts({ trend, themes }) {
  const scores = (trend || []).filter((point) => point.score != null);
  const bars = [...(themes?.negative || []), ...(themes?.positive || [])].map((theme) => ({
    name: theme.label,
    count: theme.commentCount
  }));
  if (!scores.length && !bars.length) return null;

  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-2">
      {scores.length > 0 && (
        <section className="h-72 rounded-2xl border border-line bg-card p-4">
          <h2 className="font-serif text-xl">Satisfaction</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={scores}>
              <CartesianGrid stroke="#e3d9c8" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[1, 5]} />
              <Tooltip />
              <Line dataKey="score" stroke="#b84312" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </section>
      )}
      {bars.length > 0 && (
        <section className="h-72 rounded-2xl border border-line bg-card p-4">
          <h2 className="font-serif text-xl">Approved themes</h2>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={bars}>
              <CartesianGrid stroke="#e3d9c8" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#1f6b4a" />
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}
    </div>
  );
}

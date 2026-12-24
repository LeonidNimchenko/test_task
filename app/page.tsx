"use client";

import { useState } from "react";

type AnalysisResult = {
  summary: string;
  tasks: string[];
  responsible: string[];
  deadlines: string[];
};

export default function HomePage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    setError(null);

    const trimmed = text.trim();
    if (!trimmed) {
      setError("Введите текст перед отправкой.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

      const data = await res.json();

      if (!res.ok || !data.result) {
        throw new Error(data.error || data.details || "Ошибка обработки");
      }

      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="card">
        <h1>📝 Анализ текста</h1>
        <form className="form" onSubmit={handleSubmit}>
          <textarea
            placeholder="Введите текст для обработки..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            rows={6}
            maxLength={4000}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Анализ..." : "Отправить"}
          </button>
        </form>

        {result && (
          <div className="blocks">
            <section className="block">
              <h2>Резюме</h2>
              <p>{result.summary || "—"}</p>
            </section>

            <section className="block">
              <h2>Список задач</h2>
              {result.tasks.length > 0 ? (
                <ul>
                  {result.tasks.map((task, i) => (
                    <li key={i}>{task}</li>
                  ))}
                </ul>
              ) : (
                <p>Задачи не указаны</p>
              )}
            </section>

            <section className="block">
              <h2>Ответственные</h2>
              {result.responsible.length > 0 ? (
                <ul>
                  {result.responsible.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>Ответственные не указаны</p>
              )}
            </section>

            <section className="block">
              <h2>Сроки</h2>
              {result.deadlines.length > 0 ? (
                <ul>
                  {result.deadlines.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>Сроки не указаны</p>
              )}
            </section>
          </div>
        )}

        {error && <div className="result error">⚠️ {error}</div>}
      </div>
    </main>
  );
}
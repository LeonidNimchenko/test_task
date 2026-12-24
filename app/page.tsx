"use client";

import { useState } from "react";

export default function HomePage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<string | null>(null);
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

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Ошибка сервера: ${res.status}`);
      }

      const data: { message: string; receivedAt: string } = await res.json();
      setResult(
        `${data.message} (обработано: ${new Date(data.receivedAt).toLocaleTimeString("ru-RU")})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="card">
        <h1>📝 Создание резюме из текста разговора</h1>
        <form className="form" onSubmit={handleSubmit}>
          <textarea
            placeholder="Введите текст разговора"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            rows={6}
            maxLength={4000}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Отправка..." : "Отправить"}
          </button>
        </form>

        {result && <div className="result">{result}</div>}
        {error && <div className="result error">⚠️ {error}</div>}
      </div>
    </main>
  );
}
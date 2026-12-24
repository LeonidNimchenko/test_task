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
        throw new Error(`Ошибка сервера: ${res.status}`);
      }

      const data: { message: string; receivedAt: string } = await res.json();
      setResult(`${data.message} (обработано: ${new Date(data.receivedAt).toLocaleTimeString("ru-RU")})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="card">
        <h1>📝 Поле ввода + кнопка</h1>
        <form className="form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Введите что-нибудь..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            maxLength={200}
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
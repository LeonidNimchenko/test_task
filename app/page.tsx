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

		const data = await res.json();

		if (!res.ok || !data.message) {
			throw new Error(data.error || data.details || "AI не вернул ответ");
		}

		setResult(data.message); // без приписки "(обработано: ...)"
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
							placeholder="Введите текст для обработки..."
							value={text}
							onChange={(e) => setText(e.target.value)}
							disabled={loading}
							rows={6}
							maxLength={4000}
						/>
						<button type="submit" disabled={loading}>
							{loading ? "AI думает..." : "Отправить"}
						</button>
					</form>

					{/* Ответ AI — в абзаце под кнопкой */}
					{result && <p className="result">{result}</p>}
					{error && <p className="result error">⚠️ {error}</p>}
      </div>
    </main>
  );
}
"use client";

import { useRef, useState } from "react";

type TaskItem = {
  task: string;
  deadline: string;
  responsible: string;
};

type AnalysisResult = {
  summary: string;
  tasks: TaskItem[];
};

export default function HomePage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const value = e.target.value;
    setText(value);
    // Сбрасываем ошибку поля, как только пользователь начал вводить текст
    if (fieldError && value.trim()) {
      setFieldError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    setError(null);

    const trimmed = text.trim();

    // Проверка пустого поля на фронте
    if (!trimmed) {
      setFieldError("Поле не должно быть пустым. Введите текст встречи.");
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length > 4000) {
      setFieldError("Текст слишком длинный (максимум 4000 символов).");
      textareaRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

			type SubmitResponse = {
				result?: AnalysisResult;
				error?: string;
				details?: string;
			};

			const data = (await res.json()) as SubmitResponse;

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
        <h1>📝 Анализ встречи</h1>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <textarea
            ref={textareaRef}
            placeholder="Введите текст встречи..."
            value={text}
            onChange={handleChange}
            disabled={loading}
            rows={6}
            maxLength={4000}
            aria-invalid={fieldError ? "true" : "false"}
            aria-describedby={fieldError ? "text-error" : undefined}
          />

          {fieldError && (
            <p id="text-error" className="field-error">
              ⚠️ {fieldError}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Анализ..." : "Отправить"}
          </button>
        </form>

        {result && (
          <div className="blocks">
            {/* Раздел 1: краткое резюме встречи */}
            <section className="block">
              <h2>Краткое резюме встречи</h2>
              <p>{result.summary || "—"}</p>
            </section>

            {/* Раздел 2: список задач со сроками */}
            <section className="block">
              <h2>Список задач со сроками</h2>
              {result.tasks.length > 0 ? (
                <ul className="task-list">
                  {result.tasks.map((item, i) => (
                    <li key={i}>
                      <span className="task-name">{item.task}</span>
                      {item.deadline && (
                        <span className="task-deadline">
                          {" "}
                          — срок: {item.deadline}
                        </span>
                      )}
                      {item.responsible && (
                        <span className="task-responsible">
                          {" "}
                          (ответственный: {item.responsible})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Задачи не указаны</p>
              )}
            </section>
          </div>
        )}

        {error && <div className="result error">⚠️ {error}</div>}
      </div>
    </main>
  );
}
// app/api/submit/route.ts
import { NextResponse } from "next/server";

const GEMINI_OPENAI_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

const MODEL = "gemini-3.1-flash-lite";

const SYSTEM_PROMPT = `
Ты — ассистент по анализу текста встречи.
Верни СТРОГО валидный JSON без markdown-разметки и пояснений:

{
  "summary": "краткое резюме встречи",
  "tasks": [
    {
      "task": "что нужно сделать",
      "deadline": "срок выполнения или пустая строка",
      "responsible": "имя ответственного или пустая строка"
    }
  ]
}

Правила:
- "summary" — строка, краткое резюме встречи.
- "tasks" — массив объектов. Если задач нет — пустой массив [].
- Если срок или ответственный не указаны — оставь соответствующее поле пустой строкой "".
- Отвечай на русском языке.
`.trim();

type TaskItem = {
  task: string;
  deadline: string;
  responsible: string;
};

type AnalysisResult = {
  summary: string;
  tasks: TaskItem[];
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    // Серверная проверка пустого поля (защита от прямых запросов к API)
    if (!text) {
      return NextResponse.json(
        { error: "Введите текст перед отправкой." },
        { status: 400 }
      );
    }

    if (text.length > 4000) {
      return NextResponse.json(
        { error: "Слишком длинный текст (макс. 4000 символов)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY не настроен в переменных окружения" },
        { status: 500 }
      );
    }

    const upstream = await fetch(GEMINI_OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
        max_tokens: 1200,
        temperature: 0.2,
        response_format: { type: "json_object" }, // если получите 400 — удалите эту строку
      }),
    });

    const rawText = await upstream.text();
    console.log("Gemini status:", upstream.status);
    console.log("Gemini raw response:", rawText.slice(0, 1000));

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: `Gemini API вернул ${upstream.status}`,
          details: rawText.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const data = JSON.parse(rawText);
    const message = data?.choices?.[0]?.message?.content;

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        {
          error: "Gemini не вернул текст",
          details: JSON.stringify(data).slice(0, 500),
        },
        { status: 502 }
      );
    }

    // Очищаем возможные ```json ... ``` обёртки и парсим JSON
    // Парсим ответ Gemini как unknown — без any
    let parsed: unknown;
    try {
      const cleaned = message
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        {
          error: "Не удалось разобрать JSON от Gemini",
          details: message.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const obj = (parsed ?? {}) as Record<string, unknown>;
    const rawTasks: unknown[] = Array.isArray(obj.tasks) ? obj.tasks : [];

    const tasks: TaskItem[] = rawTasks
      .map((item: unknown): TaskItem => {
        const t = (item ?? {}) as Record<string, unknown>;
        return {
          task: typeof t.task === "string" ? t.task.trim() : "",
          deadline:
            typeof t.deadline === "string" ? t.deadline.trim() : "",
          responsible:
            typeof t.responsible === "string" ? t.responsible.trim() : "",
        };
      })
      .filter((item: TaskItem) => item.task.length > 0);

    const result: AnalysisResult = {
      summary:
        typeof obj.summary === "string" ? obj.summary.trim() : "",
      tasks,
    };

    return NextResponse.json({
      result,
      receivedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Submit route error:", err);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}
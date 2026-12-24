// app/api/submit/route.ts
import { NextResponse } from "next/server";

const GEMINI_OPENAI_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

const MODEL = "gemini-3.1-flash-lite";//gemini-3.8-flash

const SYSTEM_PROMPT = `
Ты — ассистент по анализу текста.
Проанализируй текст пользователя и верни СТРОГО валидный JSON без markdown-разметки и пояснений:

{
  "summary": "краткое резюме текста",
  "tasks": ["задача 1", "..."],
  "responsible": ["Имя — задача", "..."],
  "deadlines": ["срок — задача или событие", "..."]
}

Правила:
- Поле "summary" — строка, краткое резюме.
- Поля "tasks", "responsible", "deadlines" — массивы строк.
- Если в тексте нет ответственных или сроков, верни пустой массив [].
- Отвечай на русском языке.
`.trim();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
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
        max_tokens: 1000,
        temperature: 0.2, // ниже температура — стабильнее JSON
        response_format: { type: "json_object" }, // если модель вернёт 400 — уберите эту строку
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
    let structured: any;
    try {
      const cleaned = message
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      structured = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        {
          error: "Не удалось разобрать JSON от Gemini",
          details: message.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const result = {
      summary: typeof structured.summary === "string" ? structured.summary : "",
      tasks: Array.isArray(structured.tasks) ? structured.tasks.map(String) : [],
      responsible: Array.isArray(structured.responsible)
        ? structured.responsible.map(String)
        : [],
      deadlines: Array.isArray(structured.deadlines)
        ? structured.deadlines.map(String)
        : [],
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

/*
import { NextResponse } from "next/server";

const GEMINI_OPENAI_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

// Модель из бесплатного тарифа. Можно заменить на "gemini-3.5-flash" или другую.
const MODEL = "gemini-3.1-flash-lite";//gemini-3.8-flash

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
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
        Authorization: `Bearer ${apiKey}`, // Gemini использует Bearer-токен
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "Нужно создать краткое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и сроки выполнения задач то отдельно это отметить. Отвечай на русском языке.",
          },
          { role: "user", content: text },
        ],
        max_tokens: 1000,
        temperature: 0.7,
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

    return NextResponse.json({
      message,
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
	*/
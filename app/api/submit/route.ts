import { NextResponse } from "next/server";

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const MODEL = "deepseek-chat"; // можно заменить на "deepseek-reasoner" для R1

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
    }

    if (text.length > 4000) {
      return NextResponse.json(
        { error: "Слишком длинный текст (макс. 4000 символов)" },
        { status: 400 }
      );
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "DEEPSEEK_API_KEY не настроен" },
        { status: 500 }
      );
    }

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "Нужно создать кракое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и роки выполнения задач то отдельно это отметить.",
          },
          { role: "user", content: text },
        ],
        stream: false, // упрощённый вариант — без потоковой передачи
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      console.error("DeepSeek API error:", response.status, errorBody);
      return NextResponse.json(
        { error: `DeepSeek вернул ошибку ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message?.content;

    if (!message) {
      return NextResponse.json(
        { error: "DeepSeek не вернул ответ" },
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
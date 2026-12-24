// app/api/submit/route.ts
import { NextResponse } from "next/server";

const AIBBS_URL = "https://ai.bbs.lc/v1/chat/completions";

// Если этот ID не сработает — проверьте в панели AI BBS, какие модели
// доступны в вашей группе «免费», и подставьте точное имя
const MODEL = "deepseek-v4-pro";//deepseek/deepseek-v4.1-flash-1017-free

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
    }

    const apiKey = process.env.AIBBS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AIBBS_API_KEY не настроен в переменных окружения" },
        { status: 500 }
      );
    }

    const upstream = await fetch(AIBBS_URL, {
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
              "Нужно создать кракое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и роки выполнения задач то отдельно это отметить. Отвечай на русском языке.",
          },
          { role: "user", content: text },
        ],
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });

    // Логируем всё, что пришло от AI BBS — это видно в логах Vercel
    const rawText = await upstream.text();
    console.log("AI BBS status:", upstream.status);
    console.log("AI BBS raw response:", rawText.slice(0, 1000));

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: `AI BBS вернул ${upstream.status}`,
          details: rawText.slice(0, 500),
        },
        { status: 502 }
      );
    }

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "AI BBS вернул не-JSON", details: rawText.slice(0, 500) },
        { status: 502 }
      );
    }

    const message = data?.choices?.[0]?.message?.content;

    // Ключевая проверка: если AI ничего не вернул — отдаём 502, а не 200 с undefined
    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        {
          error: "AI BBS не вернул текст",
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
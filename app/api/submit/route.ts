// app/api/submit/route.ts
import { NextResponse } from "next/server";
import { createOpenAI } from "@ai-sdk/openai";

// Создаём кастомный клиент OpenAI, указывая на AI BBS
const aibbs = createOpenAI({
  baseURL: "https://ai.bbs.lc/v1",
  apiKey: process.env.AIBBS_API_KEY,
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
    }

    // Используем ID бесплатной модели из группы «免费»
    const { text: aiResponse } = await aibbs.chat.completions.create({
      model: "deepseek/deepseek-v4.1-flash-1017-free", // или "deepseek-v4.1-flash"
      messages: [
        {
          role: "system",
          content:
            "Нужно создать кракое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и сроки выполнения задач то отдельно это отметить. Отвечай на русском языке.",
        },
        { role: "user", content: text },
      ],
      max_tokens: 1000,
    });

    return NextResponse.json({
      message: aiResponse,
      receivedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("AI BBS Error:", error);
    return NextResponse.json(
      { error: "Ошибка при обращении к AI BBS" },
      { status: 502 }
    );
  }
}
import { NextResponse } from "next/server";
import { generateText } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Создаём провайдер для AI BBS
const aibbs = createOpenAICompatible({
  name: "aibbs",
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

    // Используем generateText и метод .chatModel() для выбора модели
    const { text: aiResponse } = await generateText({
      model: aibbs.chatModel("deepseek/deepseek-v4.1-flash-1017-free"),
      system: "Нужно создать кракое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и роки выполнения задач то отдельно это отметить. Отвечай на русском языке.",
      prompt: text,
      maxTokens: 1000,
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
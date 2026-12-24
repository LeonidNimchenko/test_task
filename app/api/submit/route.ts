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

		const response = await fetch("https://ai.bbs.lc/v1/chat/completions", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${process.env.AIBBS_API_KEY}`,
			},
			body: JSON.stringify({
				model: "deepseek/deepseek-v4.1-flash-1017-free",
				messages: [
					{ role: "system", content: "Нужно создать кракое резюме текста. Выделить список задач. Если указаны ответственные за выполение задач и роки выполнения задач то отдельно это отметить. Отвечай на русском языке." },
					{ role: "user", content: text },
				],
				max_tokens: 1000,
			}),
		});

		const data = await response.json();
		const aiResponse = data.choices?.[0]?.message?.content;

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
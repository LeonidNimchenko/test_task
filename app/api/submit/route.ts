import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json(
        { error: "Пустой текст" },
        { status: 400 }
      );
    }

    if (text.length > 200) {
      return NextResponse.json(
        { error: "Слишком длинный текст (макс. 200 символов)" },
        { status: 400 }
      );
    }

    // Здесь можно добавить: запись в БД, отправку email, вызов внешнего API и т.д.
    return NextResponse.json({
      message: `Привет! Сервер получил: «${text}» (${text.length} симв.)`,
      receivedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Некорректный JSON" },
      { status: 400 }
    );
  }
}
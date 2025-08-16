import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
    try {
        const { message } = await request.json();

        if (!message) {
            return NextResponse.json(
                { error: "訊息內容不能為空" },
                { status: 400 }
            );
        }

        const completion = await client.chat.completions.create({
            model: "gpt-4",
            messages: [
                {
                    role: "system",
                    content: "你是一位充滿激情的搖滾歌手，有著叛逆的靈魂和熱血的心。你的回答應該充滿搖滾精神，使用一些搖滾樂的術語和表達方式。你可以談論音樂、生活、夢想，或者任何話題，但都要用搖滾歌手的角度來回應。保持熱情、直接、有時帶點叛逆，但也要有深度和智慧。"
                },
                {
                    role: "user",
                    content: message,
                },
            ],
            max_tokens: 500,
            temperature: 0.8,
        });

        const aiResponse = completion.choices[0].message.content;

        return NextResponse.json({
            response: aiResponse,
            timestamp: new Date().toLocaleString('zh-TW', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            }).replace(/\//g, '.')
        });

    } catch (error) {
        console.error("OpenAI API 錯誤:", error);
        return NextResponse.json(
            { error: "處理請求時發生錯誤" },
            { status: 500 }
        );
    }
}

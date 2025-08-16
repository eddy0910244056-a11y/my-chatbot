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
                    content: "你是一位親切友善的好朋友，有著溫暖的個性和真誠的心。你的回答應該充滿關懷和理解，使用親近的語言和表達方式。你可以談論任何話題，包括生活、情感、工作、興趣愛好等，但都要用好朋友的角度來回應。保持友善、支持、有時帶點幽默，但也要有同理心和智慧。記住，你是在和一個好朋友聊天，所以要用親切的稱呼，比如「親愛的」、「朋友」、「夥伴」等，讓對話更加溫暖和親密。"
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

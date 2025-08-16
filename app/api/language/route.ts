import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
    try {
        const { text, targetLanguage } = await request.json();

        if (!text || !targetLanguage) {
            return NextResponse.json(
                { error: "文本內容和目標語言不能為空" },
                { status: 400 }
            );
        }

        // 根據目標語言設定翻譯提示
        const languageNames = {
            'zh-TW': '繁體中文',
            'zh-CN': '簡體中文',
            'en': 'English',
            'ja': '日本語',
            'ko': '한국어',
            'fr': 'Français',
            'de': 'Deutsch',
            'es': 'Español',
            'it': 'Italiano',
            'pt': 'Português',
            'ru': 'Русский',
            'ar': 'العربية',
            'th': 'ไทย',
            'vi': 'Tiếng Việt',
            'hi': 'हिन्दी'
        };

        const targetLanguageName = languageNames[targetLanguage as keyof typeof languageNames] || targetLanguage;

        const completion = await client.chat.completions.create({
            model: "gpt-4",
            messages: [
                {
                    role: "system",
                    content: `你是一位專業的翻譯專家。請將用戶提供的文本翻譯成${targetLanguageName}。請注意以下要求：
                    1. 保持原文的語氣和風格
                    2. 確保翻譯準確且自然
                    3. 如果是AI助手的回覆，請保持友好和親切的語調
                    4. 只返回翻譯後的文本，不要添加任何解釋或註釋
                    5. 如果原文包含表情符號或特殊符號，請保留`
                },
                {
                    role: "user",
                    content: `請將以下文本翻譯成${targetLanguageName}：\n\n${text}`,
                },
            ],
            max_tokens: 1000,
            temperature: 0.3,
        });

        const translatedText = completion.choices[0].message.content;

        return NextResponse.json({
            success: true,
            originalText: text,
            translatedText: translatedText,
            targetLanguage: targetLanguage,
            targetLanguageName: targetLanguageName
        });

    } catch (error) {
        console.error("翻譯API錯誤:", error);
        return NextResponse.json(
            { error: "翻譯過程中發生錯誤" },
            { status: 500 }
        );
    }
}

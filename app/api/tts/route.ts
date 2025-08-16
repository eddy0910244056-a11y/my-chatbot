import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
    try {
        const { text, language } = await request.json();

        if (!text) {
            return NextResponse.json(
                { error: "文字內容不能為空" },
                { status: 400 }
            );
        }

        // 根據語言選擇合適的語音
        const voiceMap = {
            'zh-TW': 'nova',      // 繁體中文 - 使用nova語音
            'zh-CN': 'nova',      // 簡體中文 - 使用nova語音
            'en': 'alloy',        // 英文 - 使用alloy語音
            'ja': 'nova',         // 日文 - 使用nova語音
            'ko': 'nova',         // 韓文 - 使用nova語音
            'fr': 'echo',         // 法文 - 使用echo語音
            'de': 'echo',         // 德文 - 使用echo語音
            'es': 'echo',         // 西班牙文 - 使用echo語音
            'it': 'echo',         // 義大利文 - 使用echo語音
            'pt': 'echo',         // 葡萄牙文 - 使用echo語音
            'ru': 'echo',         // 俄文 - 使用echo語音
            'ar': 'nova',         // 阿拉伯文 - 使用nova語音
            'th': 'nova',         // 泰文 - 使用nova語音
            'vi': 'nova',         // 越南文 - 使用nova語音
            'hi': 'nova'          // 印地文 - 使用nova語音
        };

        const selectedVoice = voiceMap[language as keyof typeof voiceMap] || 'alloy';

        // 使用OpenAI TTS API生成音頻
        const mp3 = await client.audio.speech.create({
            model: "tts-1",
            voice: selectedVoice,
            input: text,
        });

        // 將音頻轉換為base64格式
        const arrayBuffer = await mp3.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const base64Audio = buffer.toString('base64');

        if (!base64Audio) {
            throw new Error('音頻生成失敗');
        }

        return NextResponse.json({
            audio: base64Audio,
            format: "mp3"
        });

    } catch (error) {
        console.error("TTS API 錯誤:", error);
        return NextResponse.json(
            { error: "生成語音時發生錯誤" },
            { status: 500 }
        );
    }
}

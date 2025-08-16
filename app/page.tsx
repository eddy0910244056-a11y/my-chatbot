'use client';

import { useState } from 'react';

interface Message {
  text: string;
  timestamp: string;
  isUser: boolean;
  audio?: string; // 新增音頻base64數據
  selectedLanguage?: string; // 新增語言選擇
  translatedText?: string; // 新增翻譯後的文本
  isTranslating?: boolean; // 新增翻譯狀態
}

export default function Home() {
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [generatingTTS, setGeneratingTTS] = useState<string | null>(null);

  // 語言選項
  const languages = [
    { code: 'zh-TW', name: '繁體中文', flag: '🇹🇼' },
    { code: 'zh-CN', name: '簡體中文', flag: '🇨🇳' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'ko', name: '한국어', flag: '🇰🇷' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', name: 'Português', flag: '🇵🇹' },
    { code: 'ru', name: 'Русский', flag: '🇷🇺' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'th', name: 'ไทย', flag: '🇹🇭' },
    { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
    { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' }
  ];

  // 播放音頻的函數
  const playAudio = async (base64Audio: string) => {
    try {
      // 將base64轉換為blob
      const binaryString = atob(base64Audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: 'audio/mp3' });
      const audioUrl = URL.createObjectURL(blob);

      const audio = new Audio(audioUrl);
      setPlayingAudio(base64Audio);

      audio.onended = () => {
        setPlayingAudio(null);
        URL.revokeObjectURL(audioUrl);
      };

      audio.onerror = () => {
        setPlayingAudio(null);
        URL.revokeObjectURL(audioUrl);
      };

      await audio.play();
    } catch (error) {
      console.error('播放音頻時發生錯誤:', error);
      setPlayingAudio(null);
    }
  };

  // 生成TTS音頻
  const generateTTS = async (text: string, language?: string) => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, language }),
      });

      if (!response.ok) {
        throw new Error('TTS API 請求失敗');
      }

      const data = await response.json();
      return data.audio;
    } catch (error) {
      console.error('生成TTS時發生錯誤:', error);
      return null;
    }
  };

  const handleSubmit = async () => {
    if (inputText.trim() && !isLoading) {
      const now = new Date();
      const timestamp = now.toLocaleString('zh-TW', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(/\//g, '.');

      // 新增使用者訊息
      const userMessage: Message = {
        text: inputText,
        timestamp: timestamp,
        isUser: true
      };

      setMessages(prev => [userMessage, ...prev]);
      setInputText('');
      setIsLoading(true);

      try {
        // 發送請求到 API
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: inputText }),
        });

        if (!response.ok) {
          throw new Error('API 請求失敗');
        }

        const data = await response.json();

        // 生成TTS音頻（可選，失敗不影響聊天）
        let audioData = null;
        setGeneratingTTS(data.response);
        try {
          audioData = await generateTTS(data.response, 'zh-TW'); // 預設使用繁體中文
        } catch (error) {
          console.warn('TTS生成失敗，但不影響聊天功能:', error);
        } finally {
          setGeneratingTTS(null);
        }

        // 新增 AI 回應
        const aiMessage: Message = {
          text: data.response,
          timestamp: data.timestamp,
          isUser: false,
          audio: audioData
        };

        setMessages(prev => [aiMessage, ...prev]);
      } catch (error) {
        console.error('錯誤:', error);
        // 新增錯誤訊息
        const errorMessage: Message = {
          text: '抱歉，發生錯誤，請稍後再試。',
          timestamp: new Date().toLocaleString('zh-TW', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          }).replace(/\//g, '.'),
          isUser: false
        };
        setMessages(prev => [errorMessage, ...prev]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  // 處理翻譯文本的TTS
  const handleTranslatedTextTTS = async (translatedText: string, messageIndex: number) => {
    try {
      setGeneratingTTS(translatedText);
      
      // 獲取當前訊息的語言設定
      const message = messages[messageIndex];
      const targetLanguage = message.selectedLanguage || 'zh-TW';
      
      // 生成TTS音頻，傳遞目標語言
      const audioData = await generateTTS(translatedText, targetLanguage);
      
      if (audioData) {
        // 更新訊息，添加翻譯文本的音頻
        setMessages(prev => prev.map((msg, index) => 
          index === messageIndex 
            ? { ...msg, audio: audioData }
            : msg
        ));
        
        // 自動播放音頻
        await playAudio(audioData);
      }
    } catch (error) {
      console.error('翻譯文本TTS生成失敗:', error);
    } finally {
      setGeneratingTTS(null);
    }
  };

  // 處理語言變更
  const handleLanguageChange = async (messageIndex: number, languageCode: string) => {
    const message = messages[messageIndex];
    
    // 如果選擇的是繁體中文，顯示原文
    if (languageCode === 'zh-TW') {
      setMessages(prev => prev.map((msg, index) => 
        index === messageIndex 
          ? { ...msg, selectedLanguage: languageCode, translatedText: undefined }
          : msg
      ));
      return;
    }

    // 如果已經有翻譯且語言相同，不需要重新翻譯
    if (message.translatedText && message.selectedLanguage === languageCode) {
      setMessages(prev => prev.map((msg, index) => 
        index === messageIndex 
          ? { ...msg, selectedLanguage: languageCode }
          : msg
      ));
      return;
    }

    // 設置翻譯狀態
    setMessages(prev => prev.map((msg, index) => 
      index === messageIndex 
        ? { ...msg, selectedLanguage: languageCode, isTranslating: true }
        : msg
    ));

    try {
      // 調用翻譯API
      const response = await fetch('/api/language', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: message.text, 
          targetLanguage: languageCode 
        }),
      });

      if (!response.ok) {
        throw new Error('翻譯API請求失敗');
      }

      const data = await response.json();

      // 更新訊息，添加翻譯結果
      setMessages(prev => prev.map((msg, index) => 
        index === messageIndex 
          ? { 
              ...msg, 
              selectedLanguage: languageCode, 
              translatedText: data.translatedText,
              isTranslating: false
            }
          : msg
      ));
    } catch (error) {
      console.error('翻譯錯誤:', error);
      // 翻譯失敗，恢復原文
      setMessages(prev => prev.map((msg, index) => 
        index === messageIndex 
          ? { 
              ...msg, 
              selectedLanguage: languageCode, 
              isTranslating: false
            }
          : msg
      ));
    }
  };

  return (
    <>
      <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            {/* 標題 */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">AI 好朋友聊天室</h1>
              <p className="text-gray-600">和你的AI好朋友分享生活點滴，聊聊心事吧！</p>
            </div>
            {/* 輸入區域 */}
            <div className="flex gap-3 mb-6">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="請輸入文字..."
                disabled={isLoading}
                className="flex-1 px-6 py-4 text-lg border-2 border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-0 focus:border-transparent bg-white/80 backdrop-blur-sm transition-all duration-300 hover:shadow-md focus:shadow-[0_0_30px_rgba(59,130,246,0.3)] focus:bg-white/90 relative disabled:opacity-50"
              />
              <button
                onClick={handleSubmit}
                disabled={isLoading || !inputText.trim()}
                className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-lg shadow-sm hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '處理中...' : '送出'}
              </button>
            </div>

            {/* 對話紀錄 */}
            <div className="space-y-4">
              {isLoading && (
                <div className="flex justify-start">
                  <div className="max-w-xs lg:max-w-md">
                    <div className="bg-white border border-gray-200 text-gray-800 px-4 py-3 rounded-t-lg rounded-br-lg shadow-sm">
                      <div className="flex items-center space-x-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                        <span className="text-sm text-gray-500">好朋友正在思考中...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {messages.map((message, index) => (
                <div key={index} className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs lg:max-w-md ${message.isUser ? '' : 'w-full'}`}>
                    <div className={`px-4 py-3 rounded-lg shadow-sm ${message.isUser
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-t-lg rounded-bl-lg'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-t-lg rounded-br-lg'
                      }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          {/* 顯示原文或翻譯後的文本 */}
                          <div className="flex items-start gap-2">
                            <p className="text-sm break-words flex-1">
                              {message.selectedLanguage === 'zh-TW' || !message.translatedText 
                                ? message.text 
                                : message.translatedText
                              }
                            </p>
                            {/* 為翻譯文本添加播音按鈕 */}
                            {!message.isUser && message.selectedLanguage !== 'zh-TW' && message.translatedText && (
                              <button
                                onClick={() => handleTranslatedTextTTS(message.translatedText!, index)}
                                disabled={generatingTTS === message.translatedText}
                                className="flex-shrink-0 p-1.5 rounded-full bg-green-500 hover:bg-green-600 text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                title="播放翻譯語音"
                              >
                                {generatingTTS === message.translatedText ? (
                                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </button>
                            )}
                          </div>
                          {/* 如果顯示翻譯文本，在下方顯示原文 */}
                          {message.selectedLanguage !== 'zh-TW' && message.translatedText && (
                            <p className="text-xs text-gray-500 mt-1 italic">
                              原文: {message.text}
                            </p>
                          )}
                        </div>
                        {!message.isUser && (
                          generatingTTS === message.text ? (
                            <div className="flex-shrink-0 ml-2 p-1.5 rounded-full bg-gray-300 text-gray-600">
                              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            </div>
                          ) : message.audio ? (
                            <button
                              onClick={() => playAudio(message.audio!)}
                              disabled={playingAudio === message.audio}
                              className="flex-shrink-0 ml-2 p-1.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              title="播放語音"
                            >
                              {playingAudio === message.audio ? (
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                          ) : null
                        )}
                      </div>
                    </div>
                    <p className={`text-xs text-gray-500 mt-1 ${message.isUser ? 'text-right' : 'text-left'}`}>
                      {message.timestamp}
                    </p>
                    {/* 語言選擇下拉選單 - 只在AI訊息下方顯示 */}
                    {!message.isUser && (
                      <div className="mt-2 flex items-center gap-2">
                        <select
                          value={message.selectedLanguage || 'zh-TW'}
                          onChange={(e) => handleLanguageChange(index, e.target.value)}
                          disabled={message.isTranslating}
                          className="px-3 py-1.5 text-xs border border-gray-300 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent hover:border-gray-400 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {languages.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.flag} {lang.name}
                            </option>
                          ))}
                        </select>
                        {/* 翻譯狀態指示器 */}
                        {message.isTranslating && (
                          <div className="flex items-center gap-1 text-xs text-blue-600">
                            <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            <span>翻譯中...</span>
                          </div>
                        )}
                        {/* 翻譯完成指示器 */}
                        {message.selectedLanguage !== 'zh-TW' && message.translatedText && !message.isTranslating && (
                          <div className="flex items-center gap-1 text-xs text-green-600">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            <span>已翻譯</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

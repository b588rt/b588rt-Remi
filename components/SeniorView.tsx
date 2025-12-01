import React, { useState, useEffect, useRef } from 'react';
import { MemoryAsset, UserSettings } from '../types';
import { generateCompanionResponse, playTextToSpeech } from '../services/geminiService';
import { Mic, MicOff, ChevronRight, ChevronLeft, Volume2 } from 'lucide-react';

interface Props {
  memories: MemoryAsset[];
  settings: UserSettings;
  onExit: () => void;
}

export const SeniorView: React.FC<Props> = ({ memories, settings, onExit }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  const currentMemory = memories[currentIndex];

  useEffect(() => {
    // Initialize Web Speech API
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      
      // CRITICAL: Set language to Traditional Chinese (Taiwan)
      recognitionRef.current.lang = 'zh-TW'; 

      recognitionRef.current.onresult = async (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        setIsListening(false);
        await handleConversation(text);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
      
      recognitionRef.current.onend = () => {
         setIsListening(false);
      }
    }
  }, [currentIndex]);

  const handleConversation = async (userText: string) => {
    if (!userText) return;
    setIsSpeaking(true);
    
    // Get AI response
    const responseText = await generateCompanionResponse(
      userText,
      currentMemory,
      settings.elderlyName,
      []
    );

    // Play Audio
    await playTextToSpeech(responseText, () => {
      setIsSpeaking(false);
    });
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (!recognitionRef.current) {
        alert("抱歉，您的瀏覽器不支援語音辨識功能。");
        return;
      }
      setTranscript("正在聽您說...");
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const nextPhoto = () => {
    setCurrentIndex((prev) => (prev + 1) % memories.length);
    setTranscript("");
  };

  const prevPhoto = () => {
    setCurrentIndex((prev) => (prev - 1 + memories.length) % memories.length);
    setTranscript("");
  };
  
  // UX: Auto-greet when photo changes (optional, but nice)
  useEffect(() => {
     // We could trigger a "Look at this..." prompt here.
  }, [currentIndex]);

  if (memories.length === 0) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-amber-50 text-amber-900 p-8 text-center">
        <h1 className="text-3xl mb-4 font-bold">歡迎您, {settings.elderlyName}</h1>
        <p className="text-xl text-amber-800">目前還沒有照片。</p>
        <p className="text-lg mt-2 text-amber-700">請您的家人幫忙上傳一些照片，我們再一起來看看。</p>
        <button onClick={onExit} className="mt-12 px-8 py-4 bg-amber-200 hover:bg-amber-300 rounded-full text-xl font-semibold transition-colors">
          離開
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-black flex flex-col relative overflow-hidden">
      {/* Main Visual Area */}
      <div className="flex-1 relative flex items-center justify-center bg-black">
        <img 
          src={currentMemory.url} 
          alt="Memory" 
          className="max-h-full max-w-full object-contain shadow-2xl"
        />
        
        {/* Navigation Overlays - Large Hit Areas */}
        <button 
          onClick={prevPhoto}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-6 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-sm text-white transition-all active:scale-95"
          aria-label="上一張"
        >
          <ChevronLeft className="w-12 h-12" />
        </button>
        <button 
          onClick={nextPhoto}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-6 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-sm text-white transition-all active:scale-95"
          aria-label="下一張"
        >
          <ChevronRight className="w-12 h-12" />
        </button>
      </div>

      {/* Control Bar - High Contrast & Large Touch Targets */}
      <div className="h-56 bg-white flex flex-col items-center justify-center relative p-4 shrink-0 border-t-4 border-indigo-100">
        
        {/* Status Text */}
        <div className="absolute top-6 left-0 right-0 text-center px-4">
          <p className={`text-2xl font-medium transition-all ${isSpeaking ? 'text-indigo-600 scale-105' : 'text-slate-600'}`}>
            {isSpeaking ? "Remi 正在說話..." : isListening ? "正在聽您說..." : transcript || "按麥克風和我聊天"}
          </p>
        </div>

        {/* Main Action Button */}
        <button
          onClick={toggleListening}
          disabled={isSpeaking}
          className={`
            relative group flex items-center justify-center w-28 h-28 rounded-full transition-all duration-300 mt-8
            ${isListening ? 'bg-red-500 scale-110 shadow-red-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}
            ${isSpeaking ? 'opacity-50 cursor-not-allowed grayscale' : 'shadow-xl'}
          `}
        >
          {/* Ripple Effect when listening */}
          {isListening && (
             <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping"></span>
          )}
          
          {isListening ? (
             <MicOff className="w-12 h-12 text-white relative z-10" />
          ) : (
             <Mic className="w-12 h-12 text-white relative z-10" />
          )}
        </button>
        
        <p className="mt-4 text-slate-500 text-lg font-medium">
          {isListening ? "點擊停止" : "點擊說話"}
        </p>

        {/* Secret Exit (Top Left hidden) */}
        <button 
          onClick={onExit}
          className="absolute top-2 left-2 p-4 opacity-20 hover:opacity-60 transition-opacity"
          title="退出陪伴模式"
        >
           <span className="sr-only">Exit</span>
           <div className="w-4 h-4 bg-slate-500 rounded-full"></div>
        </button>
      </div>
    </div>
  );
};
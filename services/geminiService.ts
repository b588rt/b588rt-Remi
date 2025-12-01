import { GoogleGenAI, Modality } from "@google/genai";
import { MemoryAsset, UserSettings } from "../types";
import { decode, decodeAudioData } from "./audioUtils";

// Initialize Gemini Client
// NOTE: In a real production app, you would proxy these requests or use a secure way to handle keys.
// For this demo, we assume process.env.API_KEY is injected.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- 1. Image Analysis (For Caregiver Uploads) ---
export const analyzeImage = async (base64Data: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Data } },
          { text: "請詳細描述這張圖片，重點放在人物、表情、場景以及可能喚起家庭回憶的情感觸發點。請使用溫暖且觀察入微的語氣。請用繁體中文（台灣用語）回答。" }
        ]
      }
    });
    return response.text || "一段美好的回憶。";
  } catch (error) {
    console.error("Analysis failed", error);
    return "一張來自家庭相簿的照片。";
  }
};

// --- 2. Chat with Context (For Senior Interaction) ---
export const generateCompanionResponse = async (
  userSpeech: string,
  currentMemory: MemoryAsset | null,
  elderlyName: string,
  history: string[]
): Promise<string> => {
  try {
    const systemPrompt = `
      你是 Remi，一位溫柔、有耐心且溫暖的陪伴者，專門陪伴可能患有失智症的長輩「${elderlyName}」。
      你的目標是透過照片幫助他們回想起快樂的回憶，並讓他們感到安全與被愛。
      
      對話準則：
      1. 說話請使用繁體中文（台灣口語風格）。
      2. 句子要簡短、清晰、正向，語速緩慢且親切。
      3. 如果長輩說錯了記憶（例如認錯人），不要直接糾正或反駁，而是溫柔地順著話語引導（例如：「喔？看起來也很有趣呢，那這張照片裡的...」）。
      4. 利用提供的「照片情境」來主動問簡單的問題（例如：「你記得這個戴帽子的人是誰嗎？」、「那天天氣好像很好對不對？」）。
      5. 如果他們感到困惑或焦慮，請用安撫的語氣讓他們安心。
      6. 表現得像是坐在他們身旁的一位友善晚輩或朋友。
    `;

    const parts: any[] = [{ text: userSpeech }];
    
    // Add visual context if they are looking at a photo
    if (currentMemory) {
      // Remove header from base64 if present
      const cleanBase64 = currentMemory.url.split(',')[1];
      parts.unshift({
        inlineData: {
          mimeType: "image/jpeg",
          data: cleanBase64
        }
      });
      parts.unshift({
        text: `【當前情境】長輩正在看一張照片，這張照片的描述是："${currentMemory.description}"。請根據這張照片與長輩互動。`
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts },
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7, // Warm and creative but grounded
      }
    });

    return response.text || "我在聽，請繼續說。";
  } catch (error) {
    console.error("Chat failed", error);
    return "聽起來很棒，能再多告訴我一點嗎？";
  }
};

// --- 3. Text to Speech (For Senior Interaction) ---
export const playTextToSpeech = async (text: string, onEnded?: () => void) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            // 'Kore' is a good female voice that handles multilingual input reasonably well,
            // but for pure Chinese, the model adapts to the input text language.
            prebuiltVoiceConfig: { voiceName: 'Kore' }, 
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) throw new Error("No audio data returned");

    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      outputAudioContext,
      24000,
      1,
    );

    const source = outputAudioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputAudioContext.destination);
    source.onended = () => {
      if (onEnded) onEnded();
    };
    source.start();

  } catch (error) {
    console.error("TTS failed", error);
    // Fallback to browser TTS if Gemini fails (ensure Chinese voice is picked if possible)
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-TW';
    utterance.onend = () => onEnded && onEnded();
    window.speechSynthesis.speak(utterance);
  }
};
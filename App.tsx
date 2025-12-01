import React, { useState, useEffect } from 'react';
import { CaregiverView } from './components/CaregiverView';
import { SeniorView } from './components/SeniorView';
import { AppMode, MemoryAsset, UserSettings } from './types';
import { Heart, Shield, User } from 'lucide-react';

const STORAGE_KEY_MEMORIES = 'remi_memories_v1';
const STORAGE_KEY_SETTINGS = 'remi_settings_v1';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.LANDING);
  
  // Persistent State
  const [memories, setMemories] = useState<MemoryAsset[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_MEMORIES);
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
    return saved ? JSON.parse(saved) : { elderlyName: '奶奶', voiceSpeed: 1.0 };
  });

  // Save on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_MEMORIES, JSON.stringify(memories));
  }, [memories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Landing Page UX
  if (mode === AppMode.LANDING) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-8">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-indigo-100 rounded-full">
              <Heart className="w-12 h-12 text-indigo-600" fill="currentColor" />
            </div>
          </div>
          
          <h1 className="text-4xl font-bold text-slate-800 tracking-tight">Remi 憶友</h1>
          <p className="text-lg text-slate-600">
            連結家人的愛，專為長輩設計的溫暖回憶陪伴助手。
          </p>

          <div className="grid gap-4 mt-8">
            <button
              onClick={() => setMode(AppMode.SENIOR)}
              className="group relative flex items-center p-6 bg-white border-2 border-indigo-100 rounded-2xl hover:border-indigo-600 transition-all shadow-sm hover:shadow-md text-left"
            >
              <div className="p-3 bg-indigo-50 rounded-xl mr-4 group-hover:bg-indigo-600 transition-colors">
                <User className="w-6 h-6 text-indigo-600 group-hover:text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">進入陪伴模式</h3>
                <p className="text-slate-500">適合長輩的簡易大字體介面</p>
              </div>
            </button>

            <button
              onClick={() => setMode(AppMode.CAREGIVER)}
              className="group relative flex items-center p-6 bg-white border-2 border-slate-100 rounded-2xl hover:border-slate-400 transition-all shadow-sm hover:shadow-md text-left"
            >
              <div className="p-3 bg-slate-50 rounded-xl mr-4 group-hover:bg-slate-600 transition-colors">
                <Shield className="w-6 h-6 text-slate-600 group-hover:text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">照護者控制台</h3>
                <p className="text-slate-500">上傳照片、管理回憶與設定</p>
              </div>
            </button>
          </div>
          
          <div className="pt-8 border-t border-slate-200 mt-8">
             <p className="text-xs text-slate-400">
               隱私說明：照片與資料僅儲存於您當前的瀏覽器中，不會上傳至伺服器。語音與 AI 對話功能透過 Google Gemini API 即時處理。
             </p>
          </div>
        </div>
      </div>
    );
  }

  if (mode === AppMode.CAREGIVER) {
    return (
      <CaregiverView 
        memories={memories} 
        setMemories={setMemories}
        settings={settings}
        setSettings={setSettings}
        onBack={() => setMode(AppMode.LANDING)}
      />
    );
  }

  if (mode === AppMode.SENIOR) {
    return (
      <SeniorView 
        memories={memories} 
        settings={settings}
        onExit={() => setMode(AppMode.LANDING)}
      />
    );
  }

  return null;
};

export default App;
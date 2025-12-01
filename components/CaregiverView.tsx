import React, { useState, useRef } from 'react';
import { MemoryAsset, UserSettings } from '../types';
import { analyzeImage } from '../services/geminiService';
import { Upload, X, Loader2, Save, User, Image as ImageIcon } from 'lucide-react';

interface Props {
  memories: MemoryAsset[];
  setMemories: React.Dispatch<React.SetStateAction<MemoryAsset[]>>;
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  onBack: () => void;
}

export const CaregiverView: React.FC<Props> = ({ memories, setMemories, settings, setSettings, onBack }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      const cleanBase64 = base64.split(',')[1]; // Remove data URL prefix for API
      
      setIsAnalyzing(true);
      const description = await analyzeImage(cleanBase64);
      setIsAnalyzing(false);

      const newMemory: MemoryAsset = {
        id: Date.now().toString(),
        url: base64,
        type: 'image',
        description: description,
        familyMembers: [],
        dateAdded: Date.now(),
      };

      setMemories(prev => [newMemory, ...prev]);
    };
    reader.readAsDataURL(file);
  };

  const deleteMemory = (id: string) => {
    if (confirm('確定要刪除這段回憶嗎？')) {
      setMemories(prev => prev.filter(m => m.id !== id));
    }
  };

  const updateDescription = (id: string, newDesc: string) => {
    setMemories(prev => prev.map(m => m.id === id ? { ...m, description: newDesc } : m));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">照護者控制台</h1>
          <p className="text-slate-500">管理 {settings.elderlyName} 的回憶庫</p>
        </div>
        <button onClick={onBack} className="text-sm text-slate-500 hover:text-slate-800 underline">
          回首頁
        </button>
      </header>

      {/* Settings Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-600" />
          基本設定
        </h2>
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">長輩暱稱 (AI 將以此稱呼)</label>
            <input
              type="text"
              value={settings.elderlyName}
              onChange={(e) => setSettings({ ...settings, elderlyName: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="例如：奶奶、阿公、美雲姐"
            />
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-600" />
            上傳回憶素材
          </h2>
          {isAnalyzing && (
            <span className="flex items-center text-sm text-indigo-600">
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              AI 正在分析照片...
            </span>
          )}
        </div>
        
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:bg-slate-50 transition-colors"
        >
          <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-slate-600">點擊此處上傳家庭照片</p>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      </div>

      {/* Gallery List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {memories.map(memory => (
          <div key={memory.id} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden group">
            <div className="relative aspect-video bg-slate-100">
              <img src={memory.url} alt="Memory" className="w-full h-full object-cover" />
              <button 
                onClick={() => deleteMemory(memory.id)}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                title="刪除"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                AI 參考描述 (可編輯)
              </label>
              <textarea
                value={memory.description}
                onChange={(e) => updateDescription(memory.id, e.target.value)}
                className="w-full text-sm text-slate-700 border-none resize-none focus:ring-0 bg-transparent h-24 p-0 leading-relaxed"
                placeholder="請描述照片裡的人是誰，正在做什麼..."
              />
              <div className="flex justify-end mt-2">
                <Save className="w-4 h-4 text-slate-300" />
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {memories.length === 0 && (
        <div className="text-center text-slate-400 py-12">
          尚未上傳任何回憶。請先上傳幾張家庭照片。
        </div>
      )}
    </div>
  );
};
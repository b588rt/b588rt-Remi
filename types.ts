export enum AppMode {
  LANDING = 'LANDING',
  CAREGIVER = 'CAREGIVER',
  SENIOR = 'SENIOR'
}

export interface MemoryAsset {
  id: string;
  url: string; // Base64 or Blob URL
  type: 'image';
  description: string; // Generated or Manual
  familyMembers: string[];
  dateAdded: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface UserSettings {
  elderlyName: string;
  voiceSpeed: number; // 0.5 to 1.5
}


import { ModelType, LocationPreset, CameraAngle, BackgroundStyle, FootwearSetting, PoseSetting, CostumeSetting } from './services/geminiService';

export interface GeneratedImage {
  imageUrl: string;
  timestamp: number;
}

export interface AppState {
  originalImage: string | null;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}

export interface GenerationSettings {
  selectedModel: ModelType;
  resolution: '1K' | '2K' | '4K';
  aspectRatio: string;
  cameraAngle: CameraAngle;
  backgroundStyle: BackgroundStyle;
  useModelStyle: boolean;
  extremeLegsMode: boolean;
  is25DMode: boolean;
  isFingerFixMode: boolean;
  isScaleCorrected: boolean;
  isMultipleMode: boolean;
  isRawMode: boolean;
  footwearSetting: FootwearSetting;
  locationPreset: LocationPreset;
  customLocation: string;
  poseSetting: PoseSetting;
  customPoseText: string;
  costumeSetting: CostumeSetting;
  customCostumeText: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  generatedImage: string; // Data URL stored in this browser
  originalMimeType: string;
  settings: GenerationSettings;
}

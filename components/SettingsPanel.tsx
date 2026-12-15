
import { type FC } from 'react';
import { Settings, Cpu, MapPin, Layers, Video, Move, Shirt, Footprints, Sparkles, SlidersHorizontal, Ruler, Users, Hand, Film, Eye, RotateCcw, Zap, Trash2, Check, RefreshCw } from 'lucide-react';
import { ModelType, MODELS, LocationPreset, CameraAngle, BackgroundStyle, FootwearSetting, PoseSetting, CostumeSetting } from '../services/geminiService';
import ImageUploader from './ImageUploader';

interface SettingsPanelProps {
  t: any;
  lang: string;
  locationPreset: LocationPreset;
  setLocationPreset: (v: LocationPreset) => void;
  customLocation: string;
  setCustomLocation: (v: string) => void;
  backgroundImage: string | null;
  backgroundMimeType: string | null;
  onBackgroundSelected: (b: string, m: string) => void;
  onRemoveBackground: () => void;
  is25DMode: boolean;
  onToggle25D: () => void;
  showSettings: boolean;
  setShowSettings: (v: boolean) => void;
  selectedModel: ModelType;
  setSelectedModel: (v: ModelType) => void;
  resolution: string;
  setResolution: (v: '1K' | '2K' | '4K') => void;
  backgroundStyle: BackgroundStyle;
  setBackgroundStyle: (v: BackgroundStyle) => void;
  aspectRatio: string;
  setAspectRatio: (v: string) => void;
  cameraAngle: CameraAngle;
  setCameraAngle: (v: CameraAngle) => void;
  poseSetting: PoseSetting;
  setPoseSetting: (v: PoseSetting) => void;
  customPoseText: string;
  setCustomPoseText: (v: string) => void;
  poseImage: string | null;
  poseMimeType: string | null;
  onPoseImageSelected: (b: string, m: string) => void;
  onRemovePoseImage: () => void;
  costumeSetting: CostumeSetting;
  setCostumeSetting: (v: CostumeSetting) => void;
  customCostumeText: string;
  setCustomCostumeText: (v: string) => void;
  costumeImage: string | null;
  costumeMimeType: string | null;
  onCostumeImageSelected: (b: string, m: string) => void;
  onRemoveCostumeImage: () => void;
  footwearSetting: FootwearSetting;
  setFootwearSetting: (v: FootwearSetting) => void;
  analyzeImageEnabled: boolean;
  setAnalyzeImageEnabled: (v: boolean) => void;
  isScaleCorrected: boolean;
  setIsScaleCorrected: (v: boolean) => void;
  isMultipleMode: boolean;
  setIsMultipleMode: (v: boolean) => void;
  isFingerFixMode: boolean;
  setIsFingerFixMode: (v: boolean) => void;
  isRawMode: boolean;
  setIsRawMode: (v: boolean) => void;
  useModelStyle: boolean;
  extremeLegsMode: boolean;
  onToggleModelStyle: (e: any) => void;
  onModelStyleTouchStart: () => void;
  onModelStyleTouchEnd: () => void;
  onResetSettings: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
  generatedImage: string | null;
}

const SettingsPanel: FC<SettingsPanelProps> = (props) => {
  const { t, lang, onGenerate, isGenerating, generatedImage } = props;

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-4 lg:py-0 w-full lg:w-64 shrink-0">
      <div className="w-full flex flex-col gap-3">
        {/* Location Selector */}
        <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {t.locationLabel}
          </span>
          <select
            value={props.locationPreset}
            onChange={(e) => props.setLocationPreset(e.target.value as LocationPreset)}
            className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="big_sight">{t.locBigSight}</option>
            <option value="urban">{t.locUrban}</option>
            <option value="studio">{t.locStudio}</option>
            <option value="white_bg">{t.locWhiteBg}</option>
            <option value="living">{t.locLiving}</option>
            <option value="bedroom">{t.locBedroom}</option>
            <option value="study">{t.locStudy}</option>
            <option value="beach">{t.locBeach}</option>
            <option value="outdoor_pool">{t.locOutdoorPool}</option>
            <option value="indoor_pool">{t.locIndoorPool}</option>
            <option value="custom">{t.locCustom}</option>
            <option value="custom_image">{t.locCustomImage}</option>
          </select>
          {props.locationPreset === 'custom' && (
            <input
              type="text" value={props.customLocation}
              onChange={(e) => props.setCustomLocation(e.target.value)}
              placeholder={t.customLocPlaceholder}
              className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"
            />
          )}
          {props.locationPreset === 'custom_image' && (
            <div className="mt-1">
              {props.backgroundImage ? (
                <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-slate-900/50 flex items-center justify-center group">
                  <img src={`data:${props.backgroundMimeType};base64,${props.backgroundImage}`} className="w-full h-full object-cover opacity-60" />
                  <button onClick={props.onRemoveBackground} className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-red-500/80 p-2 rounded-full"><Trash2 className="w-5 h-5 text-white" /></div>
                  </button>
                </div>
              ) : (
                <ImageUploader onImageSelected={props.onBackgroundSelected} lang={lang as any} minimal={true} />
              )}
            </div>
          )}
        </div>

        {/* 2.5D Mode */}
        <button
          onClick={props.onToggle25D}
          className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all text-xs ${props.is25DMode ? 'bg-orange-500/10 border-orange-500/50 text-orange-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}
        >
          <div className="flex items-center gap-2"><Layers className="w-4 h-4" /><span className="font-bold">{t.blendModeLabel}</span></div>
          <div className={`w-3 h-3 rounded-full ${props.is25DMode ? 'bg-orange-400 shadow-sm shadow-orange-400' : 'bg-slate-600'}`}></div>
        </button>
      </div>

      <button
        onClick={() => props.setShowSettings(!props.showSettings)}
        className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-all text-xs font-bold ${props.showSettings ? 'bg-slate-700 border-slate-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400'}`}
      >
        <SlidersHorizontal className="w-4 h-4" />{props.showSettings ? t.hideSettings : t.configTitle}
      </button>

      {props.showSettings && (
        <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-top-2 origin-top">
          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Cpu className="w-3 h-3" /> {t.modelLabel}</span>
            <div className="flex flex-col gap-1">
              {[MODELS.PRO, MODELS.FLASH].map(m => (
                <button key={m} onClick={() => props.setSelectedModel(m)} className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-all ${props.selectedModel === m ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200' : 'bg-slate-900 border-transparent text-slate-400'}`}>
                  <div className="font-bold flex items-center justify-between">{m === MODELS.PRO ? t.modelPro : t.modelFlash} {props.selectedModel === m && <Check className="w-3 h-3" />}</div>
                </button>
              ))}
            </div>
          </div>
          {/* ... other settings ... */}
          <button onClick={props.onResetSettings} className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs"><RotateCcw className="w-3 h-3" /> {t.resetSettings}</button>
        </div>
      )}

      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className={`group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 rounded-full shadow-xl w-full focus:outline-none bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-500/20 disabled:opacity-50 mt-2`}
      >
        {/* Fix: Added RefreshCw to imports to resolve missing name error */}
        {isGenerating ? <RefreshCw className="w-5 h-5 mr-2 animate-spin" /> : (generatedImage ? <RefreshCw className="w-5 h-5 mr-2" /> : <Zap className="w-5 h-5 mr-2" />)}
        {isGenerating ? t.rendering : (generatedImage ? t.regenerate : t.realize)}
      </button>
    </div>
  );
};

export default SettingsPanel;

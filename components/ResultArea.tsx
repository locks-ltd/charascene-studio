
import { type FC } from 'react';
import { Palette, Maximize2, Share, Zap, MapPin, Ruler, Users, Film, Sparkles, Layers, Frame, Hand, Camera } from 'lucide-react';
import { ModelType, MODELS, CameraAngle } from '../services/geminiService';

interface ResultAreaProps {
  t: any;
  generatedImage: string | null;
  isGenerating: boolean;
  onPreview: (url: string) => void;
  onEdit: () => void;
  onSave: (e: any) => void;
  onSaveTouchStart: (e: any) => void;
  onSaveTouchEnd: () => void;
  lastGenerationSettings: { is25D: boolean; camera: CameraAngle } | null;
  selectedModel: ModelType;
  resolution: string;
  backgroundStyle: string;
  isScaleCorrected: boolean;
  isMultipleMode: boolean;
  isRawMode: boolean;
  useModelStyle: boolean;
  extremeLegsMode: boolean;
  is25DMode: boolean;
  isFingerFixMode: boolean;
  cameraAngle: CameraAngle;
  locationPreset: string;
  customLocation: string;
}

const ResultArea: FC<ResultAreaProps> = (props) => {
  const { t, generatedImage, isGenerating, onPreview, onEdit, onSave, onSaveTouchStart, onSaveTouchEnd } = props;

  return (
    <div className="flex-1 bg-slate-800/50 rounded-2xl p-4 border border-slate-700 shadow-xl flex flex-col">
       <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{t.realLifeResult}</span>
          <div className="flex gap-2">
            {generatedImage && (
              <button onClick={onEdit} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors border border-slate-600">
                 <Palette className="w-3 h-3" /> <span className="hidden sm:inline">{t.editImage}</span>
              </button>
            )}
            {generatedImage && (
              <button onClick={onSave} onTouchStart={onSaveTouchStart} onTouchEnd={onSaveTouchEnd} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors shadow-lg">
                <Share className="w-3 h-3" /> {t.save}
              </button>
            )}
          </div>
       </div>
       <div className="relative flex-grow min-h-[300px] bg-slate-900/50 rounded-xl overflow-hidden border border-slate-700/50 flex items-center justify-center group">
          {generatedImage ? (
            <div className="relative cursor-zoom-in h-full flex items-center" onClick={() => onPreview(generatedImage)}>
              <img src={generatedImage} className="max-h-[500px] w-auto object-contain animate-in fade-in duration-1000" />
              <div className="absolute top-2 left-2 flex flex-col gap-1">
                 <div className="flex gap-1 flex-wrap max-w-[200px]">
                    <span className="px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-[10px] font-mono text-white/80 border border-white/10">{props.selectedModel === MODELS.PRO ? props.resolution : 'Std'}</span>
                    <span className={`px-2 py-1 backdrop-blur-sm rounded text-[10px] font-mono border ${props.selectedModel === MODELS.PRO ? 'bg-purple-500/60 text-white/90 border-purple-500/20' : 'bg-orange-500/60 text-white/90 border-orange-500/20'}`}>{props.selectedModel === MODELS.PRO ? 'Pro' : 'Flash'}</span>
                    {props.isRawMode && <span className="px-2 py-1 bg-gray-500/60 backdrop-blur-sm rounded text-[10px] font-mono text-white/90 border border-gray-500/20 flex items-center gap-1"><Film className="w-3 h-3" /> RAW</span>}
                    {props.is25DMode && <span className="px-2 py-1 bg-orange-500/60 backdrop-blur-sm rounded text-[10px] font-mono text-white/90 border border-orange-500/20 flex items-center gap-1"><Layers className="w-3 h-3" /> 2.5D</span>}
                 </div>
              </div>
              <div className="absolute bottom-2 right-2 p-1.5 bg-black/50 rounded-lg text-white/80 opacity-0 group-hover:opacity-100 transition-opacity"><Maximize2 className="w-4 h-4" /></div>
            </div>
          ) : (
            <div className="text-center p-8">
              {isGenerating ? <div className="text-slate-500 text-sm animate-pulse">{t.aiPainting}</div> : <div className="flex flex-col items-center gap-3 text-slate-600"><div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><Camera className="w-6 h-6 opacity-50" /></div><p className="text-sm">{t.placeholderPrompt}</p></div>}
            </div>
          )}
       </div>
    </div>
  );
};

export default ResultArea;

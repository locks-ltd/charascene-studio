
import { useState, useEffect, useRef, type FC, type MouseEvent, type WheelEvent, type TouchEvent } from 'react';
import { Camera, RefreshCw, Download, ArrowRight, Zap, Globe, X, Maximize2, Settings, ZoomIn, ZoomOut, RotateCcw, Sparkles, MapPin, Code, Clipboard, Check, ChevronDown, ChevronUp, Cpu, Eye, Layers, Image as ImageIcon, Trash2, Hand, Video, Palette, Ruler, Users, SlidersHorizontal, Footprints, Share, Tag, Move, Shirt, Frame, History, Clock, RotateCw, Archive, Film } from 'lucide-react';
import ImageUploader from './components/ImageUploader';
import ApiKeySelector from './components/ApiKeySelector';
import ImageEditor from './components/ImageEditor';
import { generateRealLifeImage, describeImage, LocationPreset, constructPrompt, MODELS, ModelType, CameraAngle, BackgroundStyle, FootwearSetting, PoseSetting, CostumeSetting, editRealLifeImage } from './services/geminiService';
import { translations, Language } from './translations';
import { publicTranslations } from './publicTranslations';
import { HistoryItem, GenerationSettings } from './types';
import { saveLocalHistoryItem, getLocalHistory, deleteLocalHistoryItem, clearLocalHistory } from './services/historyService';
import JSZip from 'jszip';

const SETTINGS_STORAGE_KEY = 'anime2real_settings_v1';

const App: FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [historyError, setHistoryError] = useState(false);
  const [lang, setLang] = useState<Language>(() => {
    const browserLang = navigator.language.toLowerCase();
    if (browserLang.startsWith('ja')) return 'ja';
    if (browserLang.startsWith('ko')) return 'ko';
    if (browserLang.startsWith('zh')) return browserLang.includes('tw') || browserLang.includes('hk') ? 'zh_TW' : 'zh_CN';
    return 'en';
  });

  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [originalMimeType, setOriginalMimeType] = useState<string>('image/png');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [isSavingHistory, setIsSavingHistory] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<ModelType>(MODELS.PRO);
  const [resolution, setResolution] = useState<'1K' | '2K' | '4K'>('1K');
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [cameraAngle, setCameraAngle] = useState<CameraAngle>('none');
  const [backgroundStyle, setBackgroundStyle] = useState<BackgroundStyle>('realistic');
  const [useModelStyle, setUseModelStyle] = useState<boolean>(false);
  const [extremeLegsMode, setExtremeLegsMode] = useState<boolean>(false);
  const [is25DMode, setIs25DMode] = useState<boolean>(false);
  const [isFingerFixMode, setIsFingerFixMode] = useState<boolean>(false);
  const [isScaleCorrected, setIsScaleCorrected] = useState<boolean>(false);
  const [isMultipleMode, setIsMultipleMode] = useState<boolean>(false);
  const [isRawMode, setIsRawMode] = useState<boolean>(false);
  const [footwearSetting, setFootwearSetting] = useState<FootwearSetting>('default');
  const [analyzeImageEnabled, setAnalyzeImageEnabled] = useState<boolean>(false);
  const [poseSetting, setPoseSetting] = useState<PoseSetting>('disabled');
  const [customPoseText, setCustomPoseText] = useState<string>('');
  const [poseImage, setPoseImage] = useState<string | null>(null);
  const [poseMimeType, setPoseMimeType] = useState<string | null>(null);
  const [costumeSetting, setCostumeSetting] = useState<CostumeSetting>('disabled');
  const [customCostumeText, setCustomCostumeText] = useState<string>('');
  const [costumeImage, setCostumeImage] = useState<string | null>(null);
  const [costumeMimeType, setCostumeMimeType] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>('');
  const [lastDescription, setLastDescription] = useState<string>('');
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [locationPreset, setLocationPreset] = useState<LocationPreset>('big_sight');
  const [customLocation, setCustomLocation] = useState<string>('');
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundMimeType, setBackgroundMimeType] = useState<string | null>(null);
  const [lastGenerationSettings, setLastGenerationSettings] = useState<{is25D: boolean; camera: CameraAngle} | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const lastTouchDist = useRef<number>(0);
  const longPressTimer = useRef<number | null>(null);
  const isLongPressHandled = useRef<boolean>(false);
  const saveLongPressTimer = useRef<number | null>(null);
  const isSaveLongPressHandled = useRef<boolean>(false);

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed.selectedModel) setSelectedModel(parsed.selectedModel);
        if (parsed.resolution) setResolution(parsed.resolution);
        if (parsed.aspectRatio) setAspectRatio(parsed.aspectRatio);
        if (parsed.cameraAngle) setCameraAngle(parsed.cameraAngle);
        if (parsed.backgroundStyle) setBackgroundStyle(parsed.backgroundStyle);
        if (parsed.useModelStyle !== undefined) setUseModelStyle(parsed.useModelStyle);
        if (parsed.extremeLegsMode !== undefined) setExtremeLegsMode(parsed.extremeLegsMode);
        if (parsed.is25DMode !== undefined) setIs25DMode(parsed.is25DMode);
        if (parsed.isFingerFixMode !== undefined) setIsFingerFixMode(parsed.isFingerFixMode);
        if (parsed.isScaleCorrected !== undefined) setIsScaleCorrected(parsed.isScaleCorrected);
        if (parsed.isMultipleMode !== undefined) setIsMultipleMode(parsed.isMultipleMode);
        if (parsed.isRawMode !== undefined) setIsRawMode(parsed.isRawMode);
        if (parsed.footwearSetting) setFootwearSetting(parsed.footwearSetting);
        if (parsed.locationPreset) setLocationPreset(parsed.locationPreset);
        if (parsed.customLocation !== undefined) setCustomLocation(parsed.customLocation);
        if (parsed.poseSetting) setPoseSetting(parsed.poseSetting);
        if (parsed.customPoseText !== undefined) setCustomPoseText(parsed.customPoseText);
        if (parsed.costumeSetting) setCostumeSetting(parsed.costumeSetting);
        if (parsed.customCostumeText !== undefined) setCustomCostumeText(parsed.customCostumeText);
      }
    } catch (e) { console.warn("Failed to load settings", e); }
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingHistory(true);
    getLocalHistory()
      .then(items => { if (active) setHistory(items); })
      .catch(() => { if (active) setHistoryError(true); })
      .finally(() => { if (active) setIsLoadingHistory(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const settingsToSave = {
      selectedModel, resolution, aspectRatio, cameraAngle, backgroundStyle,
      useModelStyle, extremeLegsMode, is25DMode, isFingerFixMode,
      isScaleCorrected, isMultipleMode, isRawMode, footwearSetting, locationPreset, customLocation,
      poseSetting, customPoseText, costumeSetting, customCostumeText
    };
    try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsToSave)); } catch (e) { }
  }, [selectedModel, resolution, aspectRatio, cameraAngle, backgroundStyle, useModelStyle, extremeLegsMode, is25DMode, isFingerFixMode, isScaleCorrected, isMultipleMode, isRawMode, footwearSetting, locationPreset, customLocation, poseSetting, customPoseText, costumeSetting, customCostumeText]);

  const handleResetSettings = () => {
    if (window.confirm(lang === 'en' ? "Reset settings?" : "設定を初期化しますか？")) {
      setSelectedModel(MODELS.PRO); setResolution('1K'); setAspectRatio('1:1'); setCameraAngle('none'); setBackgroundStyle('realistic'); setUseModelStyle(false); setExtremeLegsMode(false); setIs25DMode(false); setIsFingerFixMode(false); setIsScaleCorrected(false); setIsMultipleMode(false); setIsRawMode(false); setFootwearSetting('default'); setLocationPreset('big_sight'); setCustomLocation(''); setPoseSetting('disabled'); setCustomPoseText(''); setPoseImage(null); setCostumeSetting('disabled'); setCustomCostumeText(''); setCostumeImage(null);
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
    }
  };

  const t = translations[lang];
  const pt = publicTranslations[lang];

  useEffect(() => {
    document.documentElement.lang = lang.replace('_', '-');
    document.body.style.overflow = zoomedImage || isEditing ? 'hidden' : 'unset';
    if (zoomedImage || isEditing) setTransform({ x: 0, y: 0, scale: 1 });
  }, [zoomedImage, isEditing, lang]);


  const handleImageSelected = (base64: string, mimeType: string) => {
    setOriginalImage(base64); setOriginalMimeType(mimeType); setGeneratedImage(null); setLastGenerationSettings(null); setError(null); setLastPrompt(''); setLastDescription(''); setShowPrompt(false);
  };

  const handleBackgroundSelected = (base64: string, mimeType: string) => { setBackgroundImage(base64); setBackgroundMimeType(mimeType); };
  const removeBackground = () => { setBackgroundImage(null); setBackgroundMimeType(null); };
  const handlePoseImageSelected = (base64: string, mimeType: string) => { setPoseImage(base64); setPoseMimeType(mimeType); };
  const removePoseImage = () => { setPoseImage(null); setPoseMimeType(null); };
  const handleCostumeImageSelected = (base64: string, mimeType: string) => { setCostumeImage(base64); setCostumeMimeType(mimeType); };
  const removeCostumeImage = () => { setCostumeImage(null); setCostumeMimeType(null); };

  const addToHistory = async (imageUrl: string) => {
     setIsSavingHistory(true);
     setHistoryError(false);
     const settings: GenerationSettings = { selectedModel, resolution, aspectRatio, cameraAngle, backgroundStyle, useModelStyle, extremeLegsMode, is25DMode, isFingerFixMode, isScaleCorrected, isMultipleMode, isRawMode, footwearSetting, locationPreset, customLocation, poseSetting, customPoseText, costumeSetting, customCostumeText };
     try {
         // Keep generated images and settings on this device only.
         const savedItem = await saveLocalHistoryItem(imageUrl, originalMimeType, settings);
         setHistory(prev => [savedItem, ...prev]);
     } catch { setHistoryError(true); } finally { setIsSavingHistory(false); }
  };

  const restoreHistoryItem = async (item: HistoryItem) => {
     if (window.confirm(lang === 'en' ? "Restore settings? Original image must be re-uploaded manually." : "設定を復元しますか？元画像は保存されていないため、必要に応じて手動で再アップロードしてください。")) {
        try {
            setGeneratedImage(item.generatedImage);
            // DO NOT restore originalImage from history as requested.
            // We only restore the generated result and the generation parameters.
            const s = item.settings;
            setSelectedModel(s.selectedModel); setResolution(s.resolution); setAspectRatio(s.aspectRatio); setCameraAngle(s.cameraAngle); setBackgroundStyle(s.backgroundStyle); setUseModelStyle(s.useModelStyle); setExtremeLegsMode(s.extremeLegsMode); setIs25DMode(s.is25DMode); setIsFingerFixMode(s.isFingerFixMode); setIsScaleCorrected(s.isScaleCorrected); setIsMultipleMode(s.isMultipleMode); setIsRawMode(s.isRawMode || false); setFootwearSetting(s.footwearSetting); setLocationPreset(s.locationPreset); setCustomLocation(s.customLocation); setPoseSetting(s.poseSetting); setCustomPoseText(s.customPoseText); setCostumeSetting(s.costumeSetting); setCustomCostumeText(s.customCostumeText);
            setLastGenerationSettings({ is25D: s.is25DMode, camera: s.cameraAngle });
            setShowHistory(false); setError(null); alert(t.historyRestored);
        } catch (err) { alert("Error restoring item."); }
     }
  };

  const deleteHistoryItem = async (id: string, e: MouseEvent) => {
      e.stopPropagation();
      if (!window.confirm("Delete item?")) return;
      const itemToDelete = history.find(h => h.id === id);
      if (!itemToDelete) return;
      try {
        await deleteLocalHistoryItem(id);
        setHistory(prev => prev.filter(item => item.id !== id));
        setHistoryError(false);
      } catch { setHistoryError(true); }
  };

  const clearHistory = async () => {
      if (window.confirm(lang === 'en' ? "Clear all?" : "すべて削除？")) {
          try {
            await clearLocalHistory();
            setHistory([]);
            setHistoryError(false);
          } catch { setHistoryError(true); }
      }
  };

  const handleHistoryImageClick = (imageUrl: string) => { setZoomedImage(imageUrl); };
  const handleHistoryShare = (imageUrl: string, e: MouseEvent) => { e.stopPropagation(); handleShareOrSave(imageUrl, e); };

  const handleDownloadHistoryZip = async () => {
      if (history.length === 0) return;
      setIsZipping(true);
      try {
          const zip = new JSZip();
          const folder = zip.folder("charascene-studio_history");
          await Promise.all(history.map(async (item, index) => {
              try {
                  const response = await fetch(item.generatedImage);
                  const blob = await response.blob();
                  folder?.file(`image_${index + 1}.png`, blob);
              } catch (e) { }
          }));
          const content = await zip.generateAsync({ type: "blob" });
          const url = URL.createObjectURL(content);
          const link = document.createElement('a'); link.href = url; link.download = `history_${Date.now()}.zip`; link.click(); URL.revokeObjectURL(url);
      } catch (err) { } finally { setIsZipping(false); }
  };

  const handleGenerate = async () => {
    if (!originalImage || !apiKey) return;
    setIsGenerating(true); setError(null); setLastDescription('');
    const hasBg = !!backgroundImage && locationPreset === 'custom_image';
    const hasPose = !!poseImage && poseSetting === 'image';
    const hasCostume = !!costumeImage && costumeSetting === 'image';
    const prompt = constructPrompt(locationPreset, customLocation, useModelStyle, extremeLegsMode, is25DMode, hasBg, isFingerFixMode, isScaleCorrected, isMultipleMode, cameraAngle, backgroundStyle, footwearSetting, poseSetting, customPoseText, hasPose, costumeSetting, customCostumeText, hasCostume, isRawMode);
    setLastPrompt(prompt);
    if (analyzeImageEnabled) setShowPrompt(true);
    try {
      const analysisPromise = (analyzeImageEnabled) ? describeImage(originalImage, originalMimeType, apiKey, lang) : Promise.resolve(null);
      const [imageResult, descriptionResult] = await Promise.all([
        generateRealLifeImage(originalImage, originalMimeType, resolution, aspectRatio, prompt, selectedModel, apiKey, hasBg ? backgroundImage : null, hasBg ? backgroundMimeType : null, hasPose ? poseImage : null, hasPose ? poseMimeType : null, hasCostume ? costumeImage : null, hasCostume ? costumeMimeType : null),
        analysisPromise
      ]);
      setGeneratedImage(imageResult);
      addToHistory(imageResult);
      setLastGenerationSettings({ is25D: is25DMode, camera: cameraAngle });
      if (descriptionResult) setLastDescription(descriptionResult);
    } catch (err: any) {
      if (err.message && (err.message.includes("API_KEY_INVALID") || err.message.includes("API key not valid"))) setError(t.apiKeyError);
      else setError(err.message || t.defaultError);
    } finally { setIsGenerating(false); }
  };

  const handleReset = () => { setOriginalImage(null); setGeneratedImage(null); setLastGenerationSettings(null); setError(null); setZoomedImage(null); setLastPrompt(''); setLastDescription(''); setShowPrompt(false); };
  const copyToClipboard = (text: string) => { if (!text) return; navigator.clipboard.writeText(text); setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000); };

  const handleShareOrSave = async (imageUrl: string, e: MouseEvent<HTMLAnchorElement | HTMLButtonElement> | any, forceDownload = false) => {
    if (e?.preventDefault) e.preventDefault();
    if (e?.stopPropagation) e.stopPropagation();
    if (!forceDownload && navigator.share) {
      try {
        const response = await fetch(imageUrl); const blob = await response.blob();
        const file = new File([blob], `result-${Date.now()}.png`, { type: blob.type });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: t.realLifeResult }); return; }
      } catch (err) { if ((err as Error).name === 'AbortError') return; }
    }
    const link = document.createElement('a'); link.href = imageUrl; link.download = `result-${Date.now()}.png`; link.click();
  };

  const handleEditClick = () => setIsEditing(true);
  const handleEditSave = (newImageBase64: string) => { setGeneratedImage(newImageBase64); setIsEditing(false); addToHistory(newImageBase64); };
  const handleMagicEdit = async (maskBase64: string, prompt: string) => {
      if (!generatedImage) throw new Error("No image");
      const imgParts = generatedImage.split(',');
      return await editRealLifeImage(imgParts.length > 1 ? imgParts[1] : imgParts[0], imgParts.length > 1 ? imgParts[0].match(/:(.*?);/)?.[1] || 'image/png' : 'image/png', maskBase64, "image/png", prompt, apiKey, selectedModel);
  };

  const handleSaveClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (isSaveLongPressHandled.current) { isSaveLongPressHandled.current = false; return; }
      if (generatedImage) handleShareOrSave(generatedImage, e, e.shiftKey || e.ctrlKey || e.metaKey || e.altKey);
  };
  const handleSaveTouchStart = (e: TouchEvent) => {
      isSaveLongPressHandled.current = false;
      saveLongPressTimer.current = window.setTimeout(() => { isSaveLongPressHandled.current = true; if (generatedImage) handleShareOrSave(generatedImage, e, true); }, 600);
  };
  const handleSaveTouchEnd = () => { if (saveLongPressTimer.current) { clearTimeout(saveLongPressTimer.current); saveLongPressTimer.current = null; } };

  const toggleModelStyle = (e: MouseEvent) => {
    if (isLongPressHandled.current) { isLongPressHandled.current = false; return; }
    if (e.shiftKey) toggleExtremeMode();
    else { setUseModelStyle(prev => !prev); if (useModelStyle && extremeLegsMode) setExtremeLegsMode(false); }
  };
  const toggleExtremeMode = () => { setExtremeLegsMode(prev => !prev); if (!useModelStyle) setUseModelStyle(true); };
  const handleModelStyleTouchStart = () => { isLongPressHandled.current = false; longPressTimer.current = window.setTimeout(() => { isLongPressHandled.current = true; toggleExtremeMode(); }, 500); };
  const handleModelStyleTouchEnd = () => { if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; } };
  const toggleBlendMode = () => { const newState = !is25DMode; setIs25DMode(newState); if (!newState) { setIsFingerFixMode(false); if (cameraAngle === 'three_view') setCameraAngle('none'); } };

  const handleWheel = (e: WheelEvent) => { e.stopPropagation(); const factor = -e.deltaY > 0 ? 1.1 : 0.9; setTransform(prev => ({ ...prev, scale: Math.min(Math.max(1, prev.scale * factor), 8) })); };
  const handleMouseDown = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); dragStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y }; };
  const handleMouseMove = (e: MouseEvent) => { if (!isDragging) return; e.preventDefault(); e.stopPropagation(); setTransform(prev => ({ ...prev, x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y })); };
  const handleTouchStart = (e: TouchEvent) => { if (e.touches.length === 1) { const t = e.touches[0]; setIsDragging(true); dragStart.current = { x: t.clientX - transform.x, y: t.clientY - transform.y }; } else if (e.touches.length === 2) { const t1 = e.touches[0], t2 = e.touches[1]; lastTouchDist.current = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY); } };
  const handleTouchMove = (e: TouchEvent) => { if (e.touches.length === 1 && isDragging) { const t = e.touches[0]; setTransform(prev => ({ ...prev, x: t.clientX - dragStart.current.x, y: t.clientY - dragStart.current.y })); } else if (e.touches.length === 2) { const t1 = e.touches[0], t2 = e.touches[1], dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY); if (lastTouchDist.current > 0) { setTransform(prev => ({ ...prev, scale: Math.min(Math.max(1, prev.scale * (dist / lastTouchDist.current)), 8) })); lastTouchDist.current = dist; } } };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-50 pb-20 relative">
      <header className="sticky top-0 z-40 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-pink-500 to-indigo-500 rounded-lg flex items-center justify-center"><Camera className="w-5 h-5 text-white" /></div>
            <span className="font-bold text-xl tracking-tight hidden sm:inline">{t.appTitle}</span><span className="font-bold text-sm leading-tight tracking-tight sm:hidden">{t.appTitle}</span>
          </div>
          <div className="flex items-center gap-3">
             <button aria-label={t.historyTitle} onClick={() => setShowHistory(!showHistory)} className={`relative p-2 rounded-lg border ${showHistory ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50' : 'bg-slate-800 text-slate-400 border-slate-700'}`}><History className="w-5 h-5" />{isSavingHistory && <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse border border-slate-900"></span>}</button>
             {apiKey && <button disabled={isGenerating || isEditing} onClick={() => { setApiKey(''); setError(null); }} className="text-xs text-indigo-300 border border-slate-700 rounded-lg p-2 disabled:opacity-50">{pt.clearKey}</button>}
             <div className="relative group"><Globe className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><select value={lang} onChange={(e) => setLang(e.target.value as Language)} className="appearance-none bg-slate-800 border border-slate-700 text-slate-200 text-xs py-1.5 pl-8 pr-8 rounded-lg focus:outline-none focus:border-indigo-500"><option value="en">English</option><option value="ja">日本語</option><option value="ko">한국어</option><option value="zh_CN">简体中文</option><option value="zh_TW">繁體中文</option></select><ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" /></div>
          </div>
        </div>
      </header>

      <div className={`fixed inset-y-0 right-0 z-50 w-full sm:w-80 bg-slate-900/95 backdrop-blur-xl border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-in-out ${showHistory ? 'translate-x-0 visible' : 'translate-x-full invisible'}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-slate-700"><div className="flex items-center gap-2"><History className="w-5 h-5 text-indigo-400" /><h3 className="font-bold text-lg">{t.historyTitle}</h3></div><button aria-label={t.close} onClick={() => setShowHistory(false)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"><X className="w-5 h-5" /></button></div>
          <p className="px-4 py-3 text-xs text-slate-400">{pt.historyNotice}</p>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">{isLoadingHistory ? <div className="flex flex-col items-center justify-center h-40 text-slate-400 gap-3"><RefreshCw className="w-6 h-6 animate-spin text-indigo-500" /><p className="text-sm">{t.historyLoading}</p></div> : history.length === 0 ? <div className="flex flex-col items-center justify-center h-40 text-slate-500 text-center text-sm"><Clock className="w-8 h-8 mb-2 opacity-50" /><p>{t.noHistory}</p></div> : history.map((item) => (<div key={item.id} className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 group"><div className="relative aspect-square bg-slate-900/50 group/image"><img src={item.generatedImage} alt="History" className="w-full h-full object-cover cursor-zoom-in hover:opacity-90" onClick={() => handleHistoryImageClick(item.generatedImage)} /><div className="absolute top-2 right-2 flex gap-1"><button onClick={(e) => handleHistoryShare(item.generatedImage, e)} className="p-1.5 bg-indigo-500/80 hover:bg-indigo-500 text-white rounded-lg shadow-lg opacity-0 group-hover/image:opacity-100 transition-opacity"><Share className="w-3 h-3" /></button><button onClick={(e) => deleteHistoryItem(item.id, e)} className="p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg shadow-lg opacity-0 group-hover/image:opacity-100 transition-opacity"><Trash2 className="w-3 h-3" /></button></div></div><div className="p-3"><button onClick={() => restoreHistoryItem(item)} className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 rounded-lg transition-colors"><RotateCw className="w-3 h-3" />{t.restoreSettings}</button></div></div>))}</div>
          {history.length > 0 && (
             <div className="p-4 border-t border-slate-700 space-y-2">
               {isSavingHistory && <div className="flex items-center justify-center gap-2 text-blue-400 text-xs mb-2"><History className="w-3 h-3 animate-pulse" />{t.historySaving}</div>}
               <button onClick={handleDownloadHistoryZip} disabled={isZipping} className={`w-full flex items-center justify-center gap-2 text-white text-xs font-bold py-2 rounded-lg transition-colors ${isZipping ? 'bg-slate-700' : 'bg-indigo-600 hover:bg-indigo-500'}`}>{isZipping ? <><RefreshCw className="w-4 h-4 animate-spin" />{t.zipCreating}</> : <><Archive className="w-4 h-4" />{t.downloadZip}</>}</button>
               <button onClick={clearHistory} className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300 text-xs font-medium py-2 rounded-lg hover:bg-red-500/10 transition-colors"><Trash2 className="w-4 h-4" />{t.clearHistory}</button>
             </div>
          )}
        </div>
      </div>
      {showHistory && <div className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm sm:hidden" onClick={() => setShowHistory(false)}></div>}

      <main className="max-w-7xl mx-auto px-4 py-10">
        {historyError && <p role="alert" className="mb-4 text-amber-300">{pt.historyError}</p>}
        {!apiKey ? <ApiKeySelector onKeySelected={setApiKey} lang={lang} /> : (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center max-w-2xl mx-auto space-y-4"><h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400">{t.heroTitle}</h1><p className="text-slate-400 text-lg">{t.heroSubtitle}</p></div>
            {!originalImage ? <div className="animate-in fade-in zoom-in duration-500"><ImageUploader onImageSelected={handleImageSelected} lang={lang} /></div> : (
              <div className="flex flex-col lg:flex-row gap-8 items-stretch justify-center animate-in slide-in-from-bottom-4 duration-700">
                <div className="flex-1 bg-slate-800/50 rounded-2xl p-4 border border-slate-700 shadow-xl flex flex-col"><div className="flex justify-between items-center mb-4"><span className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{t.original}</span><button onClick={handleReset} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 hover:underline" disabled={isGenerating}><RefreshCw className="w-3 h-3" /> {t.change}</button></div><div className="relative flex-grow min-h-[300px] bg-slate-900/50 rounded-xl overflow-hidden border border-slate-700/50 flex items-center justify-center"><img src={`data:${originalMimeType};base64,${originalImage}`} alt="Original" className="max-h-[500px] w-auto object-contain" /></div></div>
                <div className="flex flex-col items-center justify-center gap-4 py-4 lg:py-0 w-full lg:w-64 shrink-0">
                  {isGenerating ? <div className="flex flex-col items-center gap-3"><div className="w-16 h-16 relative"><div className="absolute inset-0 rounded-full border-4 border-slate-700"></div><div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div></div><span className="text-sm text-indigo-300 font-medium animate-pulse">{t.rendering}</span></div> : (
                    <>
                      <div className="w-full flex flex-col gap-3">
                        <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><MapPin className="w-3 h-3" /> {t.locationLabel}</span><select value={locationPreset} onChange={(e) => setLocationPreset(e.target.value as LocationPreset)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"><option value="big_sight">{t.locBigSight}</option><option value="urban">{t.locUrban}</option><option value="studio">{t.locStudio}</option><option value="white_bg">{t.locWhiteBg}</option><option value="living">{t.locLiving}</option><option value="bedroom">{t.locBedroom}</option><option value="study">{t.locStudy}</option><option value="beach">{t.locBeach}</option><option value="outdoor_pool">{t.locOutdoorPool}</option><option value="indoor_pool">{t.locIndoorPool}</option><option value="custom">{t.locCustom}</option><option value="custom_image">{t.locCustomImage}</option></select>{locationPreset === 'custom' && <input type="text" value={customLocation} onChange={(e) => setCustomLocation(e.target.value)} placeholder={t.customLocPlaceholder} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500" />}{locationPreset === 'custom_image' && (backgroundImage ? <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-slate-900/50 flex items-center justify-center group"><img src={`data:${backgroundMimeType};base64,${backgroundImage}`} alt="BG" className="w-full h-full object-cover opacity-60" /><button onClick={removeBackground} className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100"><div className="bg-red-500/80 p-2 rounded-full"><Trash2 className="w-5 h-5" /></div></button></div> : <ImageUploader onImageSelected={handleBackgroundSelected} lang={lang} minimal={true} />)}</div>
                        <button onClick={toggleBlendMode} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all duration-200 w-full text-xs ${is25DMode ? 'bg-orange-500/10 border-orange-500/50 text-orange-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2"><Layers className={`w-4 h-4 ${is25DMode ? 'text-orange-400' : 'text-slate-500'}`} /><span className="font-bold">{t.blendModeLabel}</span></div><div className={`w-3 h-3 rounded-full ${is25DMode ? 'bg-orange-400' : 'bg-slate-600'}`}></div></button>
                      </div>
                      <button onClick={() => setShowSettings(!showSettings)} className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-all text-xs font-bold ${showSettings ? 'bg-slate-700 border-slate-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400'}`}><SlidersHorizontal className="w-4 h-4" />{showSettings ? t.hideSettings : t.configTitle}</button>
                      {showSettings && (
                        <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-top-2 duration-300 origin-top">
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Cpu className="w-3 h-3" /> {t.modelLabel}</span><div className="flex flex-col gap-1"><button onClick={() => setSelectedModel(MODELS.PRO)} className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-all ${selectedModel === MODELS.PRO ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200' : 'bg-slate-900 border-transparent text-slate-400'}`}><div className="font-bold flex items-center justify-between">{t.modelPro}{selectedModel === MODELS.PRO && <Check className="w-3 h-3" />}</div></button><button onClick={() => setSelectedModel(MODELS.FLASH)} className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-all ${selectedModel === MODELS.FLASH ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200' : 'bg-slate-900 border-transparent text-slate-400'}`}><div className="font-bold flex items-center justify-between">{t.modelFlash}{selectedModel === MODELS.FLASH && <Check className="w-3 h-3" />}</div></button></div></div>
                            {(selectedModel === MODELS.PRO || selectedModel === MODELS.FLASH) && (<div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Settings className="w-3 h-3" /> {t.resolution}</span><div className="flex bg-slate-900 rounded-lg p-1 w-full justify-center">{(['1K', '2K', '4K'] as const).map((res) => (<button key={res} onClick={() => setResolution(res)} className={`flex-1 px-2 py-1.5 text-xs font-bold rounded-md transition-all ${resolution === res ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}>{t[`res${res}` as keyof typeof t]}</button>))}</div></div>)}
                             <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Palette className="w-3 h-3" /> {t.bgStyleLabel}</span><select value={backgroundStyle} onChange={(e) => setBackgroundStyle(e.target.value as BackgroundStyle)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="realistic">{t.bgRealistic}</option><option value="illustration">{t.bgIllustration}</option></select></div>
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Maximize2 className="w-3 h-3" /> {t.aspectRatioLabel}</span><select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="1:1">1:1</option><option value="3:4">3:4</option><option value="4:3">4:3</option><option value="9:16">9:16</option><option value="16:9">16:9</option></select></div>
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Video className="w-3 h-3" /> {t.cameraLabel}</span><select value={cameraAngle} onChange={(e) => setCameraAngle(e.target.value as CameraAngle)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="none">{t.camNone}</option><option value="front">{t.camFront}</option><option value="above">{t.camAbove}</option><option value="below">{t.camBelow}</option><option value="side">{t.camSide}</option><option value="back">{t.camBack}</option>{is25DMode && <option value="three_view">{t.camThreeView}</option>}</select></div>
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Move className="w-3 h-3" /> {t.poseLabel}</span><select value={poseSetting} onChange={(e) => setPoseSetting(e.target.value as PoseSetting)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="disabled">{t.poseDisabled}</option><option value="standing">{t.poseStanding}</option><option value="sitting">{t.poseSitting}</option><option value="lying">{t.poseLying}</option><option value="a_pose">{t.poseAPose}</option><option value="custom">{t.poseCustom}</option><option value="image">{t.poseImage}</option></select>{poseSetting === 'custom' && <input type="text" value={customPoseText} onChange={(e) => setCustomPoseText(e.target.value)} placeholder={t.posePlaceholder} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700" />}{poseSetting === 'image' && <div className="mt-1">{poseImage ? <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-slate-900/50 flex items-center justify-center group"><img src={`data:${poseMimeType};base64,${poseImage}`} className="w-full h-full object-cover" /><button onClick={removePoseImage} className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100"><div className="bg-red-500/80 p-2 rounded-full"><Trash2 className="w-5 h-5" /></div></button></div> : <ImageUploader onImageSelected={handlePoseImageSelected} lang={lang} minimal={true} className="h-24" />}</div>}</div>
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Shirt className="w-3 h-3" /> {t.costumeLabel}</span><select value={costumeSetting} onChange={(e) => setCostumeSetting(e.target.value as CostumeSetting)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="disabled">{t.costumeDisabled}</option><option value="casual">{t.costumeCasual}</option><option value="uniform">{t.costumeUniform}</option><option value="custom">{t.costumeCustom}</option><option value="image">{t.costumeImage}</option></select>{costumeSetting === 'custom' && <input type="text" value={customCostumeText} onChange={(e) => setCustomCostumeText(e.target.value)} placeholder={t.costumePlaceholder} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700" />}{costumeSetting === 'image' && <div className="mt-1">{costumeImage ? <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-slate-900/50 flex items-center justify-center group"><img src={`data:${costumeMimeType};base64,${costumeImage}`} className="w-full h-full object-cover" /><button onClick={removeCostumeImage} className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100"><div className="bg-red-500/80 p-2 rounded-full"><Trash2 className="w-5 h-5" /></div></button></div> : <ImageUploader onImageSelected={handleCostumeImageSelected} lang={lang} minimal={true} className="h-24" />}</div>}</div>
                             <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-col gap-2"><span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1"><Footprints className="w-3 h-3" /> {t.footwearLabel}</span><select value={footwearSetting} onChange={(e) => setFootwearSetting(e.target.value as FootwearSetting)} className="w-full bg-slate-900 text-slate-200 text-xs py-2 px-3 rounded-lg border border-slate-700"><option value="default">{t.fwDefault}</option><option value="barefoot">{t.fwBarefoot}</option><option value="sandals">{t.fwSandals}</option><option value="barefoot_shoes">{t.fwBarefootShoes}</option><option value="socks">{t.fwSocks}</option><option value="socks_shoes">{t.fwSocksShoes}</option><option value="tights">{t.fwTights}</option><option value="tights_shoes">{t.fwTightsShoes}</option></select></div>
                            {(<button onClick={() => setAnalyzeImageEnabled(!analyzeImageEnabled)} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all duration-200 w-full text-xs ${analyzeImageEnabled ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2"><Eye className={`w-4 h-4 ${analyzeImageEnabled ? 'text-cyan-400' : 'text-slate-500'}`} /><span className="font-bold">{t.analyzeImageLabel}</span></div><div className={`w-3 h-3 rounded-full ${analyzeImageEnabled ? 'bg-cyan-400' : 'bg-slate-600'}`}></div></button>)}
                            <button onClick={() => setIsScaleCorrected(!isScaleCorrected)} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all w-full text-xs ${isScaleCorrected ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2 text-left"><Ruler className={`w-4 h-4 ${isScaleCorrected ? 'text-emerald-400' : 'text-slate-500'}`} /><span className="font-bold">{t.scaleCorrectionLabel}</span></div><div className={`w-3 h-3 rounded-full ${isScaleCorrected ? 'bg-emerald-400' : 'bg-slate-600'}`}></div></button>
                            <button onClick={() => setIsMultipleMode(!isMultipleMode)} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all w-full text-xs ${isMultipleMode ? 'bg-blue-500/10 border-blue-500/50 text-blue-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2 text-left"><Users className={`w-4 h-4 ${isMultipleMode ? 'text-blue-400' : 'text-slate-500'}`} /><span className="font-bold">{t.multiCharLabel}</span></div><div className={`w-3 h-3 rounded-full ${isMultipleMode ? 'bg-blue-400' : 'bg-slate-600'}`}></div></button>
                            {is25DMode && (<button onClick={() => setIsFingerFixMode(!isFingerFixMode)} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all w-full text-xs ${isFingerFixMode ? 'bg-teal-500/10 border-teal-500/50 text-teal-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2 text-left"><Hand className={`w-4 h-4 ${isFingerFixMode ? 'text-teal-400' : 'text-slate-500'}`} /><span className="font-bold">{t.fingerFixLabel}</span></div><div className={`w-3 h-3 rounded-full ${isFingerFixMode ? 'bg-teal-400' : 'bg-slate-600'}`}></div></button>)}
                            <button onClick={() => setIsRawMode(!isRawMode)} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all w-full text-xs ${isRawMode ? 'bg-gray-500/20 border-gray-400/50 text-gray-200' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2 text-left"><Film className={`w-4 h-4 ${isRawMode ? 'text-gray-300' : 'text-slate-500'}`} /><span className="font-bold">{t.rawModeLabel}</span></div><div className={`w-3 h-3 rounded-full ${isRawMode ? 'bg-gray-400' : 'bg-slate-600'}`}></div></button>
                            <button onClick={toggleModelStyle} onTouchStart={handleModelStyleTouchStart} onTouchEnd={handleModelStyleTouchEnd} className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-all w-full text-xs select-none ${useModelStyle ? 'bg-pink-500/10 border-pink-500/50 text-pink-300' : 'bg-slate-800/80 border-slate-700 text-slate-400'}`}><div className="flex items-center gap-2 text-left"><Sparkles className={`w-4 h-4 ${useModelStyle ? 'text-pink-400' : 'text-slate-500'}`} /><span className="font-bold">{t.modelStyleLabel}</span>{extremeLegsMode && <span className="bg-purple-600 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold animate-pulse ml-1">MAX</span>}</div><div className={`w-3 h-3 rounded-full ${useModelStyle ? 'bg-pink-400' : 'bg-slate-600'}`}></div></button>
                            <button onClick={handleResetSettings} className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs"><RotateCcw className="w-3 h-3" />{t.resetSettings}</button>
                        </div>
                      )}
                      <button onClick={handleGenerate} disabled={(locationPreset === 'custom_image' && !backgroundImage) || (poseSetting === 'image' && !poseImage) || (costumeSetting === 'image' && !costumeImage)} className={`group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all rounded-full shadow-xl w-full mt-2 ${((locationPreset === 'custom_image' && !backgroundImage) || (poseSetting === 'image' && !poseImage) || (costumeSetting === 'image' && !costumeImage)) ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500'}`}>{generatedImage ? <RefreshCw className="w-5 h-5 mr-2" /> : <Zap className="w-5 h-5 mr-2" />}{generatedImage ? t.regenerate : t.realize}</button>
                      <div className="hidden lg:block"><ArrowRight className={`w-8 h-8 ${generatedImage ? 'text-green-400' : 'text-slate-600'}`} /></div>
                    </>
                  )}
                </div>
                <div className="flex-1 bg-slate-800/50 rounded-2xl p-4 border border-slate-700 shadow-xl flex flex-col"><div className="flex justify-between items-center mb-4"><span className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{t.realLifeResult}</span><div className="flex gap-2">{generatedImage && (<button onClick={handleEditClick} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-600"><Palette className="w-3 h-3" /><span>{t.editImage}</span></button>)}{generatedImage && (<button onClick={handleSaveClick} onTouchStart={handleSaveTouchStart} onTouchEnd={handleSaveTouchEnd} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-3 rounded-lg shadow-lg"><Share className="w-3 h-3" />{t.save}</button>)}</div></div><div className="relative flex-grow min-h-[300px] bg-slate-900/50 rounded-xl overflow-hidden border border-slate-700/50 flex items-center justify-center group">{generatedImage ? (<div className="relative cursor-zoom-in" onClick={() => setZoomedImage(generatedImage)}><img src={generatedImage} alt="Result" className="max-h-[500px] w-auto object-contain animate-in fade-in duration-1000" /><div className="absolute top-2 left-2 flex flex-col gap-1"><div className="flex gap-1 flex-wrap max-w-[200px]"><span className="px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-[10px] text-white/80 border border-white/10">{resolution}</span><span className={`px-2 py-1 rounded text-[10px] border ${selectedModel === MODELS.PRO ? 'bg-purple-500/60 text-white/90' : 'bg-orange-500/60 text-white/90'}`}>{selectedModel === MODELS.PRO ? 'Pro' : 'Flash'}</span>{isRawMode && <span className="px-2 py-1 bg-gray-500/60 rounded text-[10px] text-white/90 flex items-center gap-1"><Film className="w-3 h-3" /> RAW</span>}{is25DMode && <span className="px-2 py-1 bg-orange-500/60 rounded text-[10px] text-white/90 flex items-center gap-1"><Layers className="w-3 h-3" /> 2.5D</span>}</div></div><div className="absolute bottom-2 right-2 p-1.5 bg-black/50 rounded-lg text-white/80 opacity-0 group-hover:opacity-100 transition-opacity"><Maximize2 className="w-4 h-4" /></div></div>) : <div className="text-center p-8">{isGenerating ? <div className="text-slate-500 text-sm">{t.aiPainting}</div> : <div className="flex flex-col items-center gap-3 text-slate-600"><div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center"><Camera className="w-6 h-6 opacity-50" /></div><p className="text-sm">{t.placeholderPrompt}</p></div>}</div>}</div></div>
              </div>
            )}
            {(lastPrompt || lastDescription) && (<div className="max-w-4xl mx-auto"><button onClick={() => setShowPrompt(!showPrompt)} className="flex items-center gap-2 text-xs font-mono text-slate-500 mx-auto mb-2"><Code className="w-3 h-3" />{showPrompt ? t.hidePrompt : t.showPrompt}{showPrompt ? <ChevronUp className="w-3 h-3"/> : <ChevronDown className="w-3 h-3"/>}</button>{showPrompt && (<div className="bg-slate-900 rounded-xl border border-slate-700 grid divide-y lg:divide-y-0 lg:divide-x divide-slate-700 overflow-hidden"><div className="p-4"><div className="flex justify-between items-center mb-3"><span className="text-xs text-slate-400 font-bold uppercase">{t.promptLabel}</span><button onClick={() => copyToClipboard(lastPrompt)} className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 text-xs text-slate-300">{copiedPrompt ? <Check className="w-3 h-3 text-green-400"/> : <Clipboard className="w-3 h-3"/>}{copiedPrompt ? t.promptCopied : t.copyPrompt}</button></div><div className="bg-slate-950 rounded-lg p-3 max-h-[300px] overflow-auto"><pre className="text-xs text-slate-400 whitespace-pre-wrap font-mono leading-relaxed">{lastPrompt}</pre></div></div>{analyzeImageEnabled && (<div className="p-4 bg-slate-900/50"><div className="flex justify-between items-center mb-3"><div className="flex items-center gap-2"><Eye className="w-3 h-3 text-cyan-400" /><span className="text-xs text-cyan-400 font-bold uppercase">{t.imageAnalysisLabel}</span></div></div><div className="bg-slate-950 rounded-lg p-3 max-h-[300px] overflow-auto">{lastDescription ? <p className="text-xs text-slate-300 leading-relaxed italic">{lastDescription}</p> : <p className="text-xs text-slate-500">Analying...</p>}</div></div>)}</div>)}</div>)}
            {error && (<div className="bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-xl text-center max-w-xl mx-auto animate-in fade-in"><p className="font-semibold">{t.errorTitle}</p><p className="text-sm opacity-80 mb-3">{error}</p><button onClick={handleGenerate} className="px-4 py-2 bg-red-500/20 text-red-100 rounded-lg text-sm font-semibold"><RefreshCw className="w-4 h-4 mr-2 inline" />{t.retry}</button></div>)}
          </div>
        )}
      </main>

      {zoomedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm overflow-hidden" onClick={() => setZoomedImage(null)}>
          <button className="absolute top-6 right-6 text-white/70 p-2 bg-white/10 rounded-full z-30" onClick={() => setZoomedImage(null)}><X className="w-8 h-8" /></button>
          <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-800/90 rounded-full px-4 py-2 border border-white/10 z-30" onClick={e => e.stopPropagation()}><button onClick={(e) => { e.stopPropagation(); setTransform(prev => ({ ...prev, scale: Math.max(prev.scale - 0.5, 1) })); }} className="p-2" disabled={transform.scale <= 1}><ZoomOut size={20}/></button><span className="text-xs font-mono text-indigo-300 w-12 text-center">{Math.round(transform.scale * 100)}%</span><button onClick={(e) => { e.stopPropagation(); setTransform(prev => ({ ...prev, scale: Math.min(prev.scale + 0.5, 8) })); }} className="p-2" disabled={transform.scale >= 8}><ZoomIn size={20}/></button><div className="w-px h-4 bg-white/20 mx-1"></div><button onClick={(e) => { e.stopPropagation(); setTransform({ x: 0, y: 0, scale: 1 }); }} className="p-2"><RotateCcw size={18}/></button></div>
          <div className="w-full h-full flex items-center justify-center overflow-hidden" onWheel={handleWheel} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={() => setIsDragging(false)} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={() => setIsDragging(false)} onClick={e => e.stopPropagation()}><img src={zoomedImage} alt="Zoom" style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, transition: isDragging ? 'none' : 'transform 0.1s ease-out' }} className="max-w-[90vw] max-h-[90vh] object-contain select-none" draggable={false} /></div>
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30"><button onClick={handleSaveClick} onTouchStart={handleSaveTouchStart} onTouchEnd={handleSaveTouchEnd} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-8 rounded-full shadow-xl flex items-center gap-2"><Share className="w-5 h-5" />{t.save}</button></div>
        </div>
      )}
      {isEditing && generatedImage && <ImageEditor apiKey={apiKey} imageUrl={generatedImage} onSave={handleEditSave} onCancel={() => setIsEditing(false)} lang={lang} onMagicEdit={handleMagicEdit} />}
    </div>
  );
};

export default App;

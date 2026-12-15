
import { useState, useRef, useEffect, type FC, type MouseEvent, type TouchEvent } from 'react';
import { translations, Language } from '../translations';
import { generateSubjectMask } from '../services/geminiService';
import { X, Check, RotateCcw, Eye, Sun, Contrast, Droplet, Palette, Thermometer, CloudFog, Wand2, Brush, Eraser, Loader2, Sparkles, Undo2, Aperture, MousePointerClick, Zap } from 'lucide-react';

interface ImageEditorProps {
  apiKey: string;
  imageUrl: string;
  onSave: (newImageBase64: string) => void;
  onCancel: () => void;
  lang: Language;
  onMagicEdit: (maskBase64: string, prompt: string) => Promise<string>;
}

type EditorTab = 'adjust' | 'magic';
type DrawMode = 'brush' | 'erase';
type BlurMode = 'radial' | 'ai';

const ImageEditor: FC<ImageEditorProps> = ({ apiKey, imageUrl, onSave, onCancel, lang, onMagicEdit }) => {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<EditorTab>('adjust');

  // --- Adjust Mode State ---
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [hue, setHue] = useState(0);
  const [blur, setBlur] = useState(0);
  const [sepia, setSepia] = useState(0);

  // Focus Blur State
  const [focusBlur, setFocusBlur] = useState(0); // 0 to 10
  const [focusPoint, setFocusPoint] = useState<{x: number, y: number} | null>(null); // Relative coordinates 0-1
  const [blurMode, setBlurMode] = useState<BlurMode>('radial');
  const [aiMaskImage, setAiMaskImage] = useState<string | null>(null);
  const [isGeneratingMask, setIsGeneratingMask] = useState(false);

  const [isComparing, setIsComparing] = useState(false);

  // --- Magic Mode State ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [drawMode, setDrawMode] = useState<DrawMode>('brush');
  const [brushSize, setBrushSize] = useState(20);
  const [maskPrompt, setMaskPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [magicResult, setMagicResult] = useState<string | null>(null);
  const [maskOpacity, setMaskOpacity] = useState(0.5); // Visual only

  // Reset Adjustments
  const handleResetAdjust = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setHue(0);
    setBlur(0);
    setSepia(0);
    setFocusBlur(0);
    setFocusPoint(null);
    // Don't reset AI mask to avoid re-generating
  };

  const getFilterString = () => {
    return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg) blur(${blur}px) sepia(${sepia}%)`;
  };

  // --- Canvas Logic for Magic Mode ---

  // Initialize Canvas Size
  useEffect(() => {
    if (activeTab === 'magic' && canvasRef.current && containerRef.current) {
       const img = new Image();
       img.src = magicResult || imageUrl; // Draw on top of result if exists
       img.onload = () => {
           if (canvasRef.current) {
               // Match canvas resolution to image resolution
               canvasRef.current.width = img.width;
               canvasRef.current.height = img.height;
           }
       };
    }
  }, [activeTab, imageUrl, magicResult]);

  const getPointerPos = (e: MouseEvent | TouchEvent | any) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      // Calculate scale
      const scaleX = canvasRef.current.width / rect.width;
      const scaleY = canvasRef.current.height / rect.height;

      return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
      };
  };

  const startDrawing = (e: MouseEvent | TouchEvent) => {
      setIsDrawing(true);
      draw(e);
  };

  const stopDrawing = () => {
      setIsDrawing(false);
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) ctx.beginPath(); // Reset path
  };

  const draw = (e: MouseEvent | TouchEvent) => {
      if (!isDrawing || !canvasRef.current) return;
      // Prevent scrolling on touch
      // if (e.type === 'touchmove') e.preventDefault();

      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;

      const { x, y } = getPointerPos(e);

      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (drawMode === 'brush') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(255, 255, 255, 1)'; // Draw white
      } else {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = 'rgba(0,0,0,1)'; // Erase
      }

      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
  };

  const clearMask = () => {
      if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
  };

  // --- Focus Blur Tap Handler ---
  const handleImageClick = (e: MouseEvent) => {
      if (activeTab !== 'adjust' || blurMode === 'ai') return;

      // If user is just comparing, don't set focus
      if (isComparing) return;

      if (imgRef.current) {
          const rect = imgRef.current.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width;
          const y = (e.clientY - rect.top) / rect.height;
          setFocusPoint({ x, y });

          // Auto-enable blur if not already set to make feedback obvious
          if (focusBlur === 0) setFocusBlur(5); // Increased default start
      }
  };

  const handleGenerateMask = async () => {
      setIsGeneratingMask(true);
      try {
          // Extract base64 without header
          const imgParts = imageUrl.split(',');
          const base64 = imgParts.length > 1 ? imgParts[1] : imgParts[0];
          const mime = imgParts.length > 1 ? imgParts[0].match(/:(.*?);/)?.[1] || 'image/png' : 'image/png';

          const mask = await generateSubjectMask(base64, mime, apiKey);
          setAiMaskImage(mask);
          // Set initial blur if none
          if (focusBlur === 0) setFocusBlur(5); // Increased default start
      } catch (err) {
          console.error(err);
          alert(translations[lang].defaultError);
      } finally {
          setIsGeneratingMask(false);
      }
  };

  // --- Action Handlers ---

  const handleApply = () => {
      if (activeTab === 'magic' && magicResult) {
          onSave(magicResult);
          return;
      }

      // Apply Filter Changes using temporary canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imageUrl;

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
          // 1. Draw original with base filters
          ctx.filter = getFilterString();
          ctx.drawImage(img, 0, 0, img.width, img.height);

          // 2. Apply Focus Blur (Radial or AI)
          if (focusBlur > 0) {

              // Create a blurred version on another canvas
              const blurCanvas = document.createElement('canvas');
              blurCanvas.width = canvas.width;
              blurCanvas.height = canvas.height;
              const bCtx = blurCanvas.getContext('2d');

              // Create composite canvas for masking
              const compositeCanvas = document.createElement('canvas');
              compositeCanvas.width = canvas.width;
              compositeCanvas.height = canvas.height;
              const cCtx = compositeCanvas.getContext('2d');

              if (bCtx && cCtx) {
                  // Prepare blurred version
                  // Scale blur relative to image size for consistent impact
                  const maxDim = Math.max(canvas.width, canvas.height);
                  // 0-10 slider maps to 0% to 5% of image dimension
                  const blurPx = Math.floor((focusBlur / 10) * (maxDim * 0.05));

                  bCtx.filter = `${getFilterString()} blur(${blurPx}px)`;
                  bCtx.drawImage(img, 0, 0, img.width, img.height);

                  // Compositing Logic:
                  // Base: Blurred Image
                  // Overlay: Sharp Image (Original)
                  // Mask: Where Mask is WHITE (Subject), keep Sharp Image. Where Black, make Transparent (reveal Blur).
                  // Operation: Draw Sharp, then 'destination-in' with Mask.
                  // Result: Sharp Subject on Transparent Background.
                  // Final Step: Draw result onto Blurred Base.

                  if (blurMode === 'ai' && aiMaskImage) {
                      const maskImg = new Image();
                      maskImg.src = aiMaskImage;
                      maskImg.onload = () => {
                          // Draw Sharp Image onto Composite
                          cCtx.filter = getFilterString();
                          cCtx.drawImage(img, 0, 0, img.width, img.height);

                          // Apply Mask (Keep Source only where Dest (Mask) is opaque)
                          // 'destination-in': The existing canvas content is kept where both the new shape and existing canvas content overlap.
                          cCtx.globalCompositeOperation = 'destination-in';
                          cCtx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);

                          // Now we have Sharp Subject on Transparent.
                          // Draw this ON TOP of the Blurred Canvas.
                          bCtx.filter = 'none';
                          bCtx.globalCompositeOperation = 'source-over';
                          bCtx.drawImage(compositeCanvas, 0, 0);

                          onSave(blurCanvas.toDataURL('image/png'));
                      };
                      // Async return
                      return;
                  } else {
                      // RADIAL MODE (Simulated Mask)
                      const fx = (focusPoint?.x ?? 0.5) * canvas.width;
                      const fy = (focusPoint?.y ?? 0.5) * canvas.height;
                      const radius = Math.min(canvas.width, canvas.height) * 0.3;

                      // Draw Sharp Image onto Composite
                      cCtx.filter = getFilterString();
                      cCtx.drawImage(img, 0, 0, img.width, img.height);

                      // Create Radial Mask (White Center, Transparent Outer)
                      const gradient = cCtx.createRadialGradient(fx, fy, radius * 0.2, fx, fy, radius * 1.5);
                      gradient.addColorStop(0, 'rgba(0,0,0,1)'); // Opaque (Keep Sharp)
                      gradient.addColorStop(1, 'rgba(0,0,0,0)'); // Transparent (Use Blur)

                      cCtx.globalCompositeOperation = 'destination-in';
                      cCtx.fillStyle = gradient;
                      cCtx.beginPath();
                      cCtx.arc(fx, fy, radius * 2, 0, Math.PI * 2);
                      cCtx.rect(0, 0, canvas.width, canvas.height);
                      cCtx.fill();

                      // Composite onto Blur
                      bCtx.filter = 'none';
                      bCtx.drawImage(compositeCanvas, 0, 0);
                      onSave(blurCanvas.toDataURL('image/png'));
                      return;
                  }
              }
          }

          onSave(canvas.toDataURL('image/png'));
        }
      };
  };

  const handleMagicGenerate = async () => {
      if (!canvasRef.current || !maskPrompt.trim()) return;

      setIsGenerating(true);

      try {
          // 1. Create Mask Base64 (White on Black)
          const maskCanvas = document.createElement('canvas');
          maskCanvas.width = canvasRef.current.width;
          maskCanvas.height = canvasRef.current.height;
          const mCtx = maskCanvas.getContext('2d');
          if (!mCtx) return;

          // Fill background black
          mCtx.fillStyle = 'black';
          mCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

          // Draw the white mask from the editor canvas
          mCtx.drawImage(canvasRef.current, 0, 0);

          const maskBase64 = maskCanvas.toDataURL('image/png').split(',')[1];

          // 2. Call API (Use result if already exists for chain editing)
          const result = await onMagicEdit(maskBase64, maskPrompt);
          setMagicResult(result);
          clearMask(); // Clear mask to see result clearly

      } catch (e) {
          console.error(e);
          alert(t.defaultError);
      } finally {
          setIsGenerating(false);
      }
  };

  const discardMagicResult = () => {
      setMagicResult(null);
      clearMask();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-900/95 backdrop-blur-md animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900 shrink-0">
         <div className="flex items-center gap-4">
            <h2 className="font-bold text-white hidden sm:block">{t.editorTitle}</h2>
            {/* Tabs */}
            <div className="flex bg-slate-800 rounded-lg p-1">
                <button
                   onClick={() => setActiveTab('adjust')}
                   className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'adjust' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                   {t.editorTabAdjust}
                </button>
                <button
                   onClick={() => setActiveTab('magic')}
                   className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'magic' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                   <Wand2 className="w-3 h-3" />
                   {t.editorTabMagic}
                </button>
            </div>
         </div>
         <div className="flex gap-2">
             <button
               onClick={activeTab === 'adjust' ? handleResetAdjust : clearMask}
               className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
               title={t.reset}
             >
                <RotateCcw className="w-5 h-5" />
             </button>
             <button
               onClick={onCancel}
               className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
             >
                <X className="w-5 h-5" />
             </button>
         </div>
      </div>

      {/* Main Preview Area */}
      <div className="flex-1 overflow-hidden flex items-center justify-center p-4 relative bg-slate-950/50 select-none">

         {/* Container for Image + Canvas */}
         <div ref={containerRef} className="relative inline-block max-h-full max-w-full shadow-2xl">
             {/* Base Image with CSS Filters */}
             <div className="relative">
                <img
                    ref={imgRef}
                    src={magicResult || imageUrl}
                    alt="Editing Preview"
                    className="max-h-[calc(100vh-350px)] sm:max-h-[60vh] object-contain rounded-sm"
                    style={{
                        filter: (activeTab === 'adjust' && !isComparing) ? getFilterString() : 'none',
                        pointerEvents: activeTab === 'adjust' ? 'auto' : 'none',
                        cursor: (activeTab === 'adjust' && blurMode === 'radial') ? 'crosshair' : 'default',
                        display: 'block'
                    }}
                    onMouseDown={(e) => {
                        if (activeTab === 'adjust') {
                            setIsComparing(true);
                        }
                    }}
                    onMouseUp={() => activeTab === 'adjust' && setIsComparing(false)}
                    onMouseLeave={() => activeTab === 'adjust' && setIsComparing(false)}
                    onTouchStart={() => activeTab === 'adjust' && setIsComparing(true)}
                    onTouchEnd={() => activeTab === 'adjust' && setIsComparing(false)}
                    onClick={handleImageClick}
                />

                {/* Visual Feedback for Blur */}
                {activeTab === 'adjust' && !isComparing && focusBlur > 0 && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                        {/* Radial Mode: Show Ring */}
                        {blurMode === 'radial' && (
                            <div
                                className="absolute w-8 h-8 border-2 border-white/50 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none shadow-[0_0_10px_rgba(0,0,0,0.5)] transition-all duration-300"
                                style={{
                                    left: `${(focusPoint?.x ?? 0.5) * 100}%`,
                                    top: `${(focusPoint?.y ?? 0.5) * 100}%`,
                                    opacity: focusBlur > 0 ? 1 : 0,
                                    transform: `translate(-50%, -50%) scale(${1 + focusBlur/5})`
                                }}
                            >
                                <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"></div>
                            </div>
                        )}

                        {/* AI Mode: Show Mask Indicator or Loading */}
                        {blurMode === 'ai' && (
                            <div className="absolute top-2 right-2">
                                {isGeneratingMask ? (
                                    <div className="bg-black/60 backdrop-blur px-2 py-1 rounded text-xs text-white flex items-center gap-1">
                                        <Loader2 className="w-3 h-3 animate-spin"/> {t.maskGenerating}
                                    </div>
                                ) : aiMaskImage ? (
                                    <div className="bg-green-500/80 backdrop-blur px-2 py-1 rounded text-xs text-white flex items-center gap-1 font-bold">
                                        <Check className="w-3 h-3"/> {t.maskReady}
                                    </div>
                                ) : null}
                            </div>
                        )}
                    </div>
                )}
             </div>

             {/* Canvas Overlay for Magic Mode */}
             {activeTab === 'magic' && (
                 <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
                    style={{ opacity: maskOpacity }}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                 />
             )}
         </div>

         {/* Overlays */}
         {activeTab === 'adjust' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none">
                <div className="bg-black/60 backdrop-blur px-3 py-1 rounded-full text-xs text-white/80">
                    {isComparing ? 'Original' : t.compare}
                </div>
                {focusBlur > 0 && blurMode === 'radial' && !focusPoint && !isComparing && (
                    <div className="bg-indigo-600/80 backdrop-blur px-3 py-1 rounded-full text-xs text-white animate-pulse flex items-center gap-1">
                        <MousePointerClick className="w-3 h-3" />
                        {t.tapToFocus}
                    </div>
                )}
            </div>
         )}

         {activeTab === 'magic' && isGenerating && (
             <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-10 flex flex-col items-center justify-center text-white">
                 <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
                 <p className="font-bold text-lg">{t.rendering}</p>
                 <p className="text-sm opacity-70">{t.aiPainting}</p>
             </div>
         )}
      </div>

      {/* Controls Area */}
      <div className="bg-slate-900 border-t border-slate-700 p-6 max-h-[40vh] overflow-y-auto pb-10 shrink-0">

          {activeTab === 'adjust' ? (
              /* ADJUST CONTROLS */
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                    {/* Brightness */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase">
                            <span className="flex items-center gap-1"><Sun className="w-3 h-3"/> {t.brightness}</span>
                            <span>{brightness}%</span>
                        </div>
                        <input type="range" min="50" max="150" value={brightness} onChange={e => setBrightness(Number(e.target.value))} className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
                    </div>
                    {/* Contrast */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase">
                            <span className="flex items-center gap-1"><Contrast className="w-3 h-3"/> {t.contrast}</span>
                            <span>{contrast}%</span>
                        </div>
                        <input type="range" min="50" max="150" value={contrast} onChange={e => setContrast(Number(e.target.value))} className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
                    </div>
                    {/* Saturation */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase">
                            <span className="flex items-center gap-1"><Droplet className="w-3 h-3"/> {t.saturation}</span>
                            <span>{saturation}%</span>
                        </div>
                        <input type="range" min="0" max="200" value={saturation} onChange={e => setSaturation(Number(e.target.value))} className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
                    </div>
                    {/* Warmth (Sepia) */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase">
                            <span className="flex items-center gap-1"><Thermometer className="w-3 h-3"/> {t.warmth}</span>
                            <span>{sepia}%</span>
                        </div>
                        <input type="range" min="0" max="50" value={sepia} onChange={e => setSepia(Number(e.target.value))} className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500" />
                    </div>
                    {/* Focus Blur */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase items-end">
                            <span className="flex items-center gap-1"><Aperture className="w-3 h-3"/> {t.focusBlur}</span>
                            {/* Blur Mode Toggle */}
                            <div className="flex bg-slate-800 rounded p-0.5 scale-90 origin-right">
                                <button
                                    onClick={() => setBlurMode('radial')}
                                    className={`px-2 py-0.5 rounded text-[10px] ${blurMode === 'radial' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
                                >
                                    {t.blurRadial}
                                </button>
                                <button
                                    onClick={() => setBlurMode('ai')}
                                    className={`px-2 py-0.5 rounded text-[10px] ${blurMode === 'ai' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                                >
                                    {t.blurAI}
                                </button>
                            </div>
                        </div>

                        {blurMode === 'ai' && !aiMaskImage && (
                            <button
                                onClick={handleGenerateMask}
                                disabled={isGeneratingMask}
                                className="w-full mb-2 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-600/50 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                            >
                                {isGeneratingMask ? <Loader2 className="w-3 h-3 animate-spin"/> : <Zap className="w-3 h-3"/>}
                                {t.generateMask}
                            </button>
                        )}

                        <input
                            type="range" min="0" max="10"
                            value={focusBlur}
                            onChange={e => {
                                const val = Number(e.target.value);
                                setFocusBlur(val);
                                // Set center focus if none exists when activating radial
                                if (blurMode === 'radial' && val > 0 && !focusPoint) setFocusPoint({x: 0.5, y: 0.5});
                            }}
                            disabled={blurMode === 'ai' && !aiMaskImage}
                            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-green-500 hover:accent-green-400 disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                    </div>
                    {/* Global Blur (moved to end or kept) */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase">
                            <span className="flex items-center gap-1"><CloudFog className="w-3 h-3"/> {t.blur}</span>
                            <span>{blur}px</span>
                        </div>
                        <input type="range" min="0" max="10" value={blur} onChange={e => setBlur(Number(e.target.value))} className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                    </div>
                </div>
              </div>
          ) : (
              /* MAGIC EDIT CONTROLS */
              <div className="max-w-3xl mx-auto space-y-4">

                 {/* Brush Controls */}
                 <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-800/50 p-3 rounded-xl border border-slate-700">
                    <div className="flex items-center gap-2">
                         <div className="bg-slate-700 rounded-lg p-1 flex">
                            <button
                                onClick={() => setDrawMode('brush')}
                                className={`p-2 rounded ${drawMode === 'brush' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                title="Brush"
                            >
                                <Brush className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setDrawMode('erase')}
                                className={`p-2 rounded ${drawMode === 'erase' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                title="Eraser"
                            >
                                <Eraser className="w-4 h-4" />
                            </button>
                         </div>
                         <div className="h-8 w-px bg-slate-600 mx-2"></div>
                         <div className="flex flex-col w-32">
                             <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase mb-1">
                                 <span>{t.brushSize}</span>
                                 <span>{brushSize}px</span>
                             </div>
                             <input
                                type="range" min="5" max="100"
                                value={brushSize} onChange={e => setBrushSize(Number(e.target.value))}
                                className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            />
                         </div>
                    </div>
                    <button onClick={clearMask} className="text-xs text-red-400 hover:text-red-300 font-bold px-2">
                        {t.clearMask}
                    </button>
                 </div>

                 {/* Magic Result Actions */}
                 {magicResult ? (
                     <div className="flex items-center justify-between gap-4 bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30">
                         <div className="text-sm text-indigo-200 flex items-center gap-2">
                             <Sparkles className="w-4 h-4" />
                             <span>Edit generated! Keep or discard?</span>
                         </div>
                         <div className="flex gap-2">
                             <button
                                onClick={discardMagicResult}
                                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-2"
                             >
                                <Undo2 className="w-3 h-3" /> {t.discardChanges}
                             </button>
                             {/* Keep is implicit - allows further editing or saving */}
                         </div>
                     </div>
                 ) : (
                     /* Prompt & Generate */
                     <div className="flex flex-col sm:flex-row gap-3">
                        <input
                           type="text"
                           value={maskPrompt}
                           onChange={e => setMaskPrompt(e.target.value)}
                           placeholder={t.maskPromptPlaceholder}
                           className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 placeholder-slate-600 text-white"
                           onKeyDown={e => e.key === 'Enter' && handleMagicGenerate()}
                        />
                        <button
                           onClick={handleMagicGenerate}
                           disabled={isGenerating || !maskPrompt.trim()}
                           className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                        >
                           {isGenerating ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4"/>}
                           {t.generateEdit}
                        </button>
                     </div>
                 )}

                 <p className="text-center text-xs text-slate-500 mt-2">
                     {t.magicEditInstruction}
                 </p>
              </div>
          )}

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 max-w-5xl mx-auto pt-6 border-t border-slate-800 mt-6">
             <button
                onClick={onCancel}
                className="px-6 py-2 rounded-full border border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors text-sm font-semibold"
             >
                {t.cancel}
             </button>
             <button
                onClick={handleApply}
                className="px-8 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white transition-colors text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20"
             >
                <Check className="w-4 h-4" />
                {t.apply}
             </button>
          </div>
      </div>
    </div>
  );
};

export default ImageEditor;

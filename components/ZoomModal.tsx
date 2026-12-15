
import { type FC, type WheelEvent, type MouseEvent, type TouchEvent, useState, useRef } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Share } from 'lucide-react';

interface ZoomModalProps {
  imageUrl: string;
  onClose: () => void;
  onSave: (e: any) => void;
  t: any;
}

const ZoomModal: FC<ZoomModalProps> = ({ imageUrl, onClose, onSave, t }) => {
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const lastTouchDist = useRef<number>(0);

  const handleWheel = (e: WheelEvent) => {
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform(prev => ({ ...prev, scale: Math.min(Math.max(1, prev.scale * factor), 8) }));
  };

  const handleMouseDown = (e: MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    setTransform(prev => ({ ...prev, x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm overflow-hidden" onClick={onClose}>
      <button className="absolute top-6 right-6 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-30" onClick={onClose}><X size={32} /></button>

      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-800/90 backdrop-blur rounded-full px-4 py-2 border border-white/10 z-30 shadow-xl" onClick={e => e.stopPropagation()}>
          <button onClick={() => setTransform(p => ({...p, scale: Math.max(1, p.scale - 0.5)}))} className="p-2 text-white/90" disabled={transform.scale <= 1}><ZoomOut size={20}/></button>
          <span className="text-xs font-mono text-indigo-300 w-12 text-center font-bold">{Math.round(transform.scale * 100)}%</span>
          <button onClick={() => setTransform(p => ({...p, scale: Math.min(8, p.scale + 0.5)}))} className="p-2 text-white/90" disabled={transform.scale >= 8}><ZoomIn size={20}/></button>
          <button onClick={() => setTransform({x:0, y:0, scale:1})} className="p-2 text-white/90"><RotateCcw size={18}/></button>
      </div>

      <div className="w-full h-full flex items-center justify-center" onWheel={handleWheel} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={() => setIsDragging(false)} onMouseLeave={() => setIsDragging(false)} onClick={e => e.stopPropagation()}>
         <img src={imageUrl} style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`, cursor: isDragging ? 'grabbing' : 'grab', transition: isDragging ? 'none' : 'transform 0.1s ease-out' }} className="max-w-[90vw] max-h-[90vh] object-contain select-none" draggable={false} />
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30">
        <button onClick={onSave} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-8 rounded-full shadow-xl"><Share size={20} /> {t.save}</button>
      </div>
    </div>
  );
};

export default ZoomModal;

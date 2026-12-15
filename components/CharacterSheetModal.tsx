
import { useState, type FC } from 'react';
import { X, Copy, Check, ScrollText, User, Sparkles, Ruler, Info } from 'lucide-react';
import { CharacterSheetData } from '../services/geminiService';

interface CharacterSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: CharacterSheetData;
  t: any;
}

const CharacterSheetModal: FC<CharacterSheetModalProps> = ({ isOpen, onClose, data, t }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    const text = `【${t.charSheetTitle}】\n${t.fieldName}: ${data.name}\n${t.fieldAge}: ${data.age}\n${t.fieldHeight}: ${data.height}\n${t.fieldPersonality}: ${data.personality}\n${t.fieldBio}: ${data.bio}\n${t.fieldDesign}: ${data.designNotes}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
          <div className="flex items-center gap-3 text-indigo-400"><ScrollText className="w-6 h-6" /><h2 className="font-bold text-xl">{t.charSheetTitle}</h2></div>
          <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full text-slate-400"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-white/5 text-center"><User className="w-5 h-5 mx-auto mb-1 text-indigo-400" /><span className="text-[10px] text-slate-500 font-bold">{t.fieldName}</span><p className="text-white font-bold">{data.name}</p></div>
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-white/5 text-center"><Sparkles className="w-5 h-5 mx-auto mb-1 text-indigo-400" /><span className="text-[10px] text-slate-500 font-bold">{t.fieldAge}</span><p className="text-white font-bold">{data.age}</p></div>
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-white/5 text-center"><Ruler className="w-5 h-5 mx-auto mb-1 text-indigo-400" /><span className="text-[10px] text-slate-500 font-bold">{t.fieldHeight}</span><p className="text-white font-bold">{data.height}</p></div>
          </div>
          <div className="space-y-2"><div className="flex items-center gap-2 text-indigo-300"><Info size={16}/><h3 className="text-xs font-bold uppercase">{t.fieldPersonality}</h3></div><p className="text-slate-300 text-sm bg-slate-800/20 p-4 rounded-xl">{data.personality}</p></div>
          <div className="space-y-2"><div className="flex items-center gap-2 text-indigo-300"><ScrollText size={16}/><h3 className="text-xs font-bold uppercase">{t.fieldBio}</h3></div><p className="text-slate-300 text-sm bg-slate-800/20 p-4 rounded-xl">{data.bio}</p></div>
        </div>
        <div className="p-6 bg-slate-800/50 border-t border-slate-700 flex flex-col sm:flex-row gap-3">
          <button onClick={handleCopy} className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-700 text-white rounded-xl font-bold">{copied ? <Check size={18}/> : <Copy size={18}/>} {copied ? t.sheetCopied : t.copySheet}</button>
          <button onClick={onClose} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold">{t.close}</button>
        </div>
      </div>
    </div>
  );
};

export default CharacterSheetModal;

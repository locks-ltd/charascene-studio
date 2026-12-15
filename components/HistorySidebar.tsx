
import { type FC, type MouseEvent } from 'react';
import { X, History, RefreshCw, Clock, Share, Trash2, Archive, Cloud } from 'lucide-react';
import { HistoryItem } from '../types';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  history: HistoryItem[];
  isSaving: boolean;
  isZipping: boolean;
  onDownloadZip: () => void;
  onClearHistory: () => void;
  onRestoreItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string, e: MouseEvent) => void;
  onShareItem: (url: string, e: MouseEvent) => void;
  onPreviewImage: (url: string) => void;
  t: any;
}

const HistorySidebar: FC<HistorySidebarProps> = (props) => {
  const { isOpen, onClose, isLoading, history, isSaving, isZipping, onDownloadZip, onClearHistory, onRestoreItem, onDeleteItem, onShareItem, onPreviewImage, t } = props;

  return (
    <>
      <div className={`fixed inset-y-0 right-0 z-50 w-full sm:w-80 bg-slate-900/95 backdrop-blur-xl border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-slate-700">
             <div className="flex items-center gap-2">
               <History className="w-5 h-5 text-indigo-400" />
               <h3 className="font-bold text-lg">{t.historyTitle}</h3>
             </div>
             <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400"><X className="w-5 h-5" /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
             {isLoading ? (
                <div className="flex flex-col items-center justify-center h-40 text-slate-400 gap-3">
                    <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
                    <p className="text-sm">{t.historyLoading}</p>
                </div>
             ) : history.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-40 text-slate-500 text-center text-sm">
                 <Clock className="w-8 h-8 mb-2 opacity-50" />
                 <p>{t.noHistory}</p>
               </div>
             ) : (
               history.map((item) => (
                 <div key={item.id} className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 group">
                    <div className="relative aspect-square bg-slate-900/50">
                       <img src={item.generatedImage} className="w-full h-full object-cover cursor-zoom-in" onClick={() => onPreviewImage(item.generatedImage)} />
                       <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={(e) => onShareItem(item.generatedImage, e)} className="p-1.5 bg-indigo-500/80 hover:bg-indigo-500 text-white rounded-lg shadow-lg"><Share className="w-3 h-3" /></button>
                          <button onClick={(e) => onDeleteItem(item.id, e)} className="p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg shadow-lg"><Trash2 className="w-3 h-3" /></button>
                       </div>
                    </div>
                    <div className="p-3">
                       <button onClick={() => onRestoreItem(item)} className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 rounded-lg transition-colors"><RefreshCw className="w-3 h-3" /> {t.restoreSettings}</button>
                    </div>
                 </div>
               ))
             )}
          </div>

          {history.length > 0 && (
             <div className="p-4 border-t border-slate-700 space-y-2">
               {isSaving && <div className="flex items-center justify-center gap-2 text-blue-400 text-xs mb-2"><Cloud className="w-3 h-3 animate-bounce" /> {t.historySaving}</div>}
               <button onClick={onDownloadZip} disabled={isZipping} className={`w-full flex items-center justify-center gap-2 text-white text-xs font-bold py-2 rounded-lg transition-colors ${isZipping ? 'bg-slate-700' : 'bg-indigo-600 hover:bg-indigo-500'}`}>
                 {isZipping ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />} {isZipping ? t.zipCreating : t.downloadZip}
               </button>
               <button onClick={onClearHistory} className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300 text-xs font-medium py-2 rounded-lg hover:bg-red-500/10 transition-colors"><Trash2 className="w-4 h-4" /> {t.clearHistory}</button>
             </div>
          )}
        </div>
      </div>
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm sm:hidden" onClick={onClose}></div>}
    </>
  );
};

export default HistorySidebar;

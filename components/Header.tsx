
import { type FC } from 'react';
import { Camera, Globe, History, BarChart3, ChevronDown, Cloud } from 'lucide-react';
import { Language } from '../translations';

interface HeaderProps {
  appTitle: string;
  lang: Language;
  onLangChange: (lang: Language) => void;
  showHistory: boolean;
  onToggleHistory: () => void;
  isSavingHistory: boolean;
}

const Header: FC<HeaderProps> = ({
  appTitle, lang, onLangChange,
  showHistory, onToggleHistory, isSavingHistory
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-tr from-pink-500 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Camera className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight hidden sm:inline text-white">
            {appTitle}
          </span>
          <span className="font-bold text-sm leading-tight tracking-tight sm:hidden text-white">
            {appTitle}
          </span>
        </div>

        <div className="flex items-center gap-3">


           <button
             onClick={onToggleHistory}
             className={`relative p-2 rounded-lg transition-all border ${showHistory ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50 scale-105' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'}`}
             title="Generation History"
           >
             <History className="w-5 h-5" />
             {isSavingHistory && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500 border border-slate-900"></span>
                </span>
             )}
           </button>

           <div className="relative group">
             <Globe className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
             <select
                value={lang}
                onChange={(e) => onLangChange(e.target.value as Language)}
                className="appearance-none bg-slate-800 border border-slate-700 text-slate-200 text-xs py-1.5 pl-8 pr-8 rounded-lg focus:outline-none focus:border-indigo-500 hover:bg-slate-700 transition-colors cursor-pointer"
             >
               <option value="en">English</option>
               <option value="ja">日本語</option>
               <option value="ko">한국어</option>
               <option value="zh_CN">简体中文</option>
               <option value="zh_TW">繁體中文</option>
             </select>
             <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500 pointer-events-none" />
           </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

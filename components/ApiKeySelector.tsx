import { useState, type FC } from 'react';
import { Key } from 'lucide-react';
import type { Language } from '../translations';
import { publicTranslations } from '../publicTranslations';

interface ApiKeySelectorProps {
  onKeySelected: (apiKey: string) => void;
  lang: Language;
}

const ApiKeySelector: FC<ApiKeySelectorProps> = ({ onKeySelected, lang }) => {
  const [key, setKey] = useState('');
  const t = publicTranslations[lang];
  return (
    <div className="flex justify-center py-8">
      <form className="w-full max-w-lg bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-700 space-y-5"
        onSubmit={event => { event.preventDefault(); if (key.trim()) onKeySelected(key.trim()); }}>
        <Key className="w-10 h-10 text-indigo-400" />
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-sm text-slate-300 leading-relaxed">{t.description}</p>
        <label className="block text-sm font-medium" htmlFor="gemini-api-key">{t.keyLabel}</label>
        <input id="gemini-api-key" type="password" autoComplete="off" spellCheck={false}
          autoCapitalize="none" value={key} onChange={event => setKey(event.target.value)} required
          className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        <button type="submit" disabled={!key.trim()} className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-4 py-3 font-semibold">{t.start}</button>
        <div className="flex flex-wrap gap-4 text-sm text-indigo-300">
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="underline">{t.getKey}</a>
          <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer" className="underline">{t.pricing}</a>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">{t.privacy}</p>
        <p className="text-xs text-slate-400 leading-relaxed">{t.historyNotice}</p>
      </form>
    </div>
  );
};
export default ApiKeySelector;

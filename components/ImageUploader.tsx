import { useRef, type FC, type ChangeEvent, type DragEvent } from 'react';
import { Upload } from 'lucide-react';
import { translations, Language } from '../translations';

interface ImageUploaderProps {
  onImageSelected: (base64: string, mimeType: string) => void;
  lang: Language;
  minimal?: boolean;
  className?: string;
}

const ImageUploader: FC<ImageUploaderProps> = ({ onImageSelected, lang, minimal = false, className = "" }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = translations[lang];

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const mimeType = result.match(/:(.*?);/)?.[1] || 'image/png';
      const base64Data = result.split(',')[1];

      onImageSelected(base64Data, mimeType);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className={`${minimal ? 'w-full' : 'w-full max-w-xl mx-auto'} ${className}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <label
        className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-2xl cursor-pointer transition-all group
          ${minimal
            ? 'h-32 border-slate-600 bg-slate-800/30 hover:bg-slate-800/50 hover:border-indigo-500'
            : 'h-64 border-indigo-500/30 bg-slate-800/50 hover:bg-slate-800 hover:border-indigo-500'
          }
        `}
      >
        <div className={`flex flex-col items-center justify-center ${minimal ? 'pt-3 pb-3' : 'pt-5 pb-6'}`}>
          <div className={`rounded-full bg-indigo-500/10 mb-2 group-hover:bg-indigo-500/20 transition-colors ${minimal ? 'p-2' : 'p-4 mb-4'}`}>
            <Upload className={`${minimal ? 'w-5 h-5' : 'w-8 h-8'} text-indigo-400`} />
          </div>
          <p className={`text-slate-300 font-medium ${minimal ? 'text-xs mb-1' : 'text-sm mb-2'}`}>
            <span className="font-bold text-indigo-400">{t.uploadPrompt}</span> {minimal ? '' : t.orDragDrop}
          </p>
          {!minimal && (
            <p className="text-xs text-slate-500">
              {t.uploadFormats}
            </p>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleFileChange}
        />
      </label>
    </div>
  );
};

export default ImageUploader;

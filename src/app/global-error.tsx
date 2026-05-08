'use client';

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="uk">
      <head>
        <title>Критична помилка | Країна Мрій</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="bg-slate-50 text-slate-900 font-sans min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl shadow-slate-100 border border-slate-100 flex flex-col items-center text-center gap-6">
          
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shadow-inner animate-pulse">
            <AlertCircle className="w-7 h-7" />
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-black font-display text-slate-800">
              Сталася критична помилка
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              Виникла неочікувана системна помилка у головному шаблоні нашого сайту. Спробуйте оновити систему за допомогою кнопки нижче.
            </p>
            {error.digest && (
              <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-md mt-2 max-w-max mx-auto select-all">
                ID: {error.digest}
              </span>
            )}
          </div>

          <button
            onClick={() => reset()}
            className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-md shadow-purple-500/10 transition-all duration-300 hover:scale-[1.02]"
          >
            <RotateCcw className="w-4 h-4" />
            Оновити сторінку
          </button>

        </div>
      </body>
    </html>
  );
}

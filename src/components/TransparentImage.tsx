'use client';

import React, { useState, useEffect } from 'react';

type TransparentImageProps = {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
};

export default function TransparentImage({ src, alt, className, style }: TransparentImageProps) {
  const [cleanSrc, setCleanSrc] = useState<string | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // Проходимо по пікселях для очищення фону
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // 1. Світлі/білі пікселі фону
        const isWhite = r > 242 && g > 242 && b > 242;

        // 2. Сірі пікселі фону (відмінність між каналами низька, колір нейтральний)
        const diffRG = Math.abs(r - g);
        const diffGB = Math.abs(g - b);
        const isNeutralGray = diffRG < 6 && diffGB < 6;
        const isGraySquare = r > 195 && r < 235 && isNeutralGray;

        if (isWhite || isGraySquare) {
          data[i + 3] = 0; // Встановлюємо повну прозорість (Alpha = 0)
        }
      }

      ctx.putImageData(imgData, 0, 0);
      try {
        setCleanSrc(canvas.toDataURL('image/png'));
      } catch (e) {
        // Захист від CORS помилок при локальному завантаженні
        setCleanSrc(src);
      }
    };
    img.onerror = () => {
      setCleanSrc(src);
    };
  }, [src]);

  // Поки зображення обробляється, показуємо оригінал
  return (
    <img 
      src={cleanSrc || src} 
      alt={alt} 
      className={className} 
      style={style} 
    />
  );
}

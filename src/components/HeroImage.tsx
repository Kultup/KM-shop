'use client';
 
import React, { useState, useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
 
export default function HeroImage() {
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
 
  // Спроба автоматично запустити відео при монтуванні
  useEffect(() => {
    if (videoRef.current) {
      // Іноді браузери блокують автоплей, тому ловимо помилку
      videoRef.current.play().catch((e) => {
        console.log("Autoplay was prevented:", e);
      });
    }
  }, []);
 
  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-[320px]">
      {/* Контейнер фіксованого розміру: запобігає будь-яким зсувам макету */}
      <div className="relative w-64 h-64 md:w-80 md:h-80 lg:w-[380px] lg:h-[380px] flex items-center justify-center">
        
        {/* 1. Основний плеєр прозорого чарівного відео (з вбудованим постером для миттєвого відображення лого до запуску відео) */}
        {!videoError ? (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <video
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              poster="/static/logo.png"
              onError={() => {
                console.error("Помилка відтворення відео, перемикаємось на логотип.");
                setVideoError(true);
              }}
              /* mix-blend-multiply: геніальний трюк, який робить будь-який БІЛИЙ фон відео абсолютно прозорим! */
              className="w-full h-full object-contain filter drop-shadow-[0_15px_30px_rgba(168,85,247,0.25)] mix-blend-multiply"
            >
              {/* Пробуємо різні формати, браузер сам обере той, який підтримує найкраще */}
              <source src="/static/оживи_відео_в_секунд.webm" type='video/webm; codecs="vp9, vorbis"' />
              <source src="/static/оживи_відео_в_секунд.mov" type='video/quicktime; codecs="hvc1"' />
              <source src="/static/оживи_відео_в_секунд.mp4" type="video/mp4" />
            </video>
          </div>
        ) : (
          /* 2. Логотип як резервна копія при збої відео */
          <div className="absolute inset-0 flex items-center justify-center animate-float z-10" style={{ animationDuration: '6s' }}>
            <img
              src="/static/logo.png"
              alt="Країна Мрій Головне Лого"
              className="w-56 h-56 md:w-72 md:h-72 lg:w-[340px] lg:h-[340px] object-contain drop-shadow-[0_15px_30px_rgba(168,85,247,0.15)] mix-blend-multiply"
            />
          </div>
        )}
 
        {/* Левітуючі чарівні зірочки навколо */}
        <Sparkles className="w-8 h-8 text-yellow-400 absolute top-0 right-0 md:-right-4 animate-pulse z-30" style={{ animationDuration: '3s' }} />
        <Sparkles className="w-6 h-6 text-pink-400 absolute bottom-4 left-0 md:-left-4 animate-pulse z-30" style={{ animationDuration: '4s' }} />
        <Sparkles className="w-5 h-5 text-sky-400 absolute top-12 -left-4 md:-left-8 animate-pulse z-30" style={{ animationDuration: '2.5s' }} />
      </div>
    </div>
  );
}

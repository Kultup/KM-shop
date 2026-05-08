'use client';

import React from 'react';
import { Heart } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-100 dark:bg-[#080c14] border-t border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300 print:hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        {/* Копірайт і подяка */}
        <div className="text-center text-xs text-slate-400">
          &copy; {year} Країна Мрій. Усі права захищено.
        </div>
      </div>
    </footer>
  );
}

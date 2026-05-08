'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

type Department = 'workshop' | 'reception';

interface DepartmentContextType {
  department: Department;
  setDepartment: (dept: Department) => void;
  departmentLabel: string;
  departmentEmoji: string;
}

const DepartmentContext = createContext<DepartmentContextType>({
  department: 'reception',
  setDepartment: () => {},
  departmentLabel: 'Рецепція',
  departmentEmoji: '🏪',
});

export function DepartmentProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Ініціалізуємо з URL або localStorage
  const [department, setDepartmentState] = useState<Department>(() => {
    // SSR-safe: повертаємо дефолт, а реальне значення встановлюємо в useEffect
    return 'reception';
  });

  // При першому рендері на клієнті — читаємо з URL або localStorage
  useEffect(() => {
    const urlDept = searchParams.get('dept');
    if (urlDept === 'workshop' || urlDept === 'reception') {
      setDepartmentState(urlDept);
      localStorage.setItem('km_department', urlDept);
    } else {
      const saved = localStorage.getItem('km_department') as Department | null;
      if (saved === 'workshop' || saved === 'reception') {
        setDepartmentState(saved);
      }
    }
  }, [searchParams]);

  // Зміна відділу — оновлює стан, localStorage та URL
  const setDepartment = useCallback((dept: Department) => {
    setDepartmentState(dept);
    localStorage.setItem('km_department', dept);

    // Оновлюємо URL тільки на головній сторінці
    if (pathname === '/') {
      const params = new URLSearchParams(searchParams.toString());
      params.set('dept', dept);
      // Видаляємо параметри пошуку та категорії при зміні відділу
      params.delete('q');
      params.delete('category');
      router.push(`/?${params.toString()}`);
    }
  }, [pathname, searchParams, router]);

  // Зручні обчислювані значення
  const departmentLabel = department === 'workshop' ? 'Творча Майстерня' : 'Рецепція';
  const departmentEmoji = department === 'workshop' ? '🎨' : '🏪';

  return (
    <DepartmentContext.Provider value={{ department, setDepartment, departmentLabel, departmentEmoji }}>
      {children}
    </DepartmentContext.Provider>
  );
}

export function useDepartment() {
  return useContext(DepartmentContext);
}

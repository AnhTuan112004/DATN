import { useState } from 'react';

export function usePublicLanguage() {
  const [english, setEnglish] = useState(() => localStorage.getItem('pi-language') === 'en');
  const t = (vi: string, en: string) => english ? en : vi;
  function toggleLanguage() {
    localStorage.setItem('pi-language', english ? 'vi' : 'en');
    setEnglish(!english);
  }
  return { english, t, toggleLanguage };
}

export function copyText(vi: string, en: string) {
  try {return localStorage.getItem('pi-language') === 'en' ? en : vi;}
  catch {return vi;}
}

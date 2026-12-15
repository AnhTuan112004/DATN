// Public pages always use Vietnamese, including on devices with a legacy preference.
export function copyText(vi: string, _en: string) {
  return vi;
}

export function usePublicLanguage() {
  return { english: false, t: copyText };
}

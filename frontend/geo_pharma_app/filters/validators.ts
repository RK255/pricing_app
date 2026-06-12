export function isValidNDC(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const clean = code.replace(/[-\s]/g, '');
  return /^\d{9,11}$/.test(clean);
}

export function isValidDIN(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const clean = code.replace(/\s/g, '');
  return /^[0245689]\d{7}$/.test(clean);
}

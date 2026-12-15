// 文字圖的格子規則，建置與檢查共用。
// 原稿的文字圖以「中文、全形 = 2 格，其他 = 1 格」對齊。
export const WIDE = c => (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf && c !== 0x303f) ||
  (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) ||
  (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x20000 && c <= 0x3fffd);

// 一個字加上後面的組合符號（例如 x̂）算一個字
export const chars = s => [...s.matchAll(/.[̀-ͯ]*/gsu)].map(m => m[0]);

// 一行字展開成格子：寬字佔兩格，第二格放空字串
export const cells = line => { const g = []; for (const ch of chars(line)) { g.push(ch); if (WIDE(ch.codePointAt(0))) g.push(''); } return g; };

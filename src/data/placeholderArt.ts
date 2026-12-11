/**
 * Tạo khung ảnh mẫu dạng trang báo / bưu ảnh nhẹ nhàng bằng SVG data URI.
 * Khi bạn thêm ảnh thật vào `public/memories/`, chỉ cần thay trường `src`
 * trong `src/data/journey.ts` thành đường dẫn như `'/memories/anh-01.jpg'`.
 */
export function createMemoryPlaceholderSvg(
  index: number,
  title: string,
  accentHex: string
): string {
  const num = String(index).padStart(2, '0');
  const safeTitle = title.replace(/[<>&"']/g, '');
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
  <defs>
    <linearGradient id="bg-${num}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7f2e8"/>
      <stop offset="100%" stop-color="#ece5d8"/>
    </linearGradient>
    <linearGradient id="hill-${num}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${accentHex}" stop-opacity="0.14"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#bg-${num})"/>
  <rect x="14" y="14" width="372" height="272" fill="none" stroke="${accentHex}" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="4 4"/>
  <circle cx="310" cy="76" r="28" fill="${accentHex}" fill-opacity="0.16"/>
  <path d="M14 225 Q110 155 205 198 T386 175 L386 286 L14 286 Z" fill="url(#hill-${num})"/>
  <path d="M14 252 Q145 205 260 236 T386 220 L386 286 L14 286 Z" fill="${accentHex}" fill-opacity="0.22"/>
  <text x="32" y="50" font-family="Georgia, serif" font-size="13" letter-spacing="3" fill="${accentHex}" fill-opacity="0.85">KÍ ỨC #${num}</text>
  <line x1="32" y1="62" x2="132" y2="62" stroke="${accentHex}" stroke-opacity="0.35" stroke-width="1"/>
  <text x="32" y="114" font-family="Georgia, serif" font-size="22" fill="#2c332e">${safeTitle}</text>
  <text x="32" y="142" font-family="sans-serif" font-size="12" fill="#5a635c">Khung ảnh mẫu — thay ảnh thật trong journey.ts</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

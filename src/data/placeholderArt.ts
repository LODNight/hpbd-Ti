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
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="360" height="360">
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
  <rect width="360" height="360" fill="url(#bg-${num})"/>
  <rect x="20" y="20" width="320" height="320" fill="none" stroke="${accentHex}" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="4 4"/>
  <circle cx="272" cy="88" r="26" fill="${accentHex}" fill-opacity="0.16"/>
  <path d="M20 265 Q110 205 190 242 T340 222 L340 340 L20 340 Z" fill="url(#hill-${num})"/>
  <path d="M20 296 Q140 250 240 282 T340 266 L340 340 L20 340 Z" fill="${accentHex}" fill-opacity="0.22"/>
  <text x="180" y="112" text-anchor="middle" font-family="Georgia, serif" font-size="14" letter-spacing="3" fill="${accentHex}" fill-opacity="0.9">KÍ ỨC #${num}</text>
  <line x1="130" y1="126" x2="230" y2="126" stroke="${accentHex}" stroke-opacity="0.35" stroke-width="1"/>
  <text x="180" y="168" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#2c332e">${safeTitle}</text>
  <text x="180" y="198" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#5a635c">Khung ảnh mẫu</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

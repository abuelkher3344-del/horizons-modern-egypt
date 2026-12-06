function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function generateAndDownloadStoryCard(params: {
  title: string;
  sectionTitle: string;
  period: string;
  excerpt: string;
  source: string;
}): void {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background — warm heritage cream
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, width, height);

  // Top emerald header band
  ctx.fillStyle = '#065F46';
  ctx.fillRect(0, 0, width, 210);

  // Gold accent bar
  ctx.fillStyle = '#C89D3C';
  ctx.fillRect(0, 210, width, 10);

  // Outer gold frame
  ctx.strokeStyle = '#C89D3C';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Header text
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF6EE';
  ctx.font = '700 38px Cairo, Tajawal, sans-serif';
  ctx.fillText('موسوعة آفاق التاريخ ومصر الحديثة', width / 2, 105);

  ctx.fillStyle = '#FDE68A';
  ctx.font = '600 26px Cairo, Tajawal, sans-serif';
  ctx.fillText('بطاقة حكاية موثّقة للمشاركة', width / 2, 162);

  // Section badge
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(140, 265, width - 280, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px Cairo, Tajawal, sans-serif';
  ctx.fillText(`${params.sectionTitle}  •  ${params.period}`, width / 2, 306);

  // Title
  ctx.fillStyle = '#065F46';
  ctx.font = '700 40px Cairo, Tajawal, sans-serif';
  const titleLines = wrapArabicText(ctx, params.title, width - 160).slice(0, 2);
  let y = 400;
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, y);
    y += 56;
  }

  // Divider
  ctx.fillStyle = '#C89D3C';
  ctx.fillRect(width / 2 - 120, y + 6, 240, 4);
  y += 66;

  // Excerpt box
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(80, y - 34, width - 160, 620);
  ctx.strokeStyle = '#E5D7B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(80, y - 34, width - 160, 620);

  // Excerpt text
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'right';
  ctx.font = '400 34px Amiri, Georgia, serif';
  const excerptText =
    params.excerpt.length > 420 ? `${params.excerpt.slice(0, 420)}...` : params.excerpt;
  const bodyLines = wrapArabicText(ctx, excerptText, width - 230).slice(0, 10);
  let textY = y + 36;
  for (const line of bodyLines) {
    ctx.fillText(line, width - 115, textY);
    textY += 54;
  }

  // Source footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#B45309';
  ctx.font = '700 24px Cairo, Tajawal, sans-serif';
  ctx.fillText('التوثيق والمصدر', width / 2, 1180);

  ctx.fillStyle = '#334155';
  ctx.font = '600 23px Cairo, Tajawal, sans-serif';
  const sourceLines = wrapArabicText(ctx, params.source, width - 180).slice(0, 2);
  let sy = 1222;
  for (const line of sourceLines) {
    ctx.fillText(line, width / 2, sy);
    sy += 34;
  }

  const link = document.createElement('a');
  link.download = `horizons-story-card-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

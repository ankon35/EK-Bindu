/* 1080 x 1080 ফটোকার্ড রেন্ডারার। সাইট আর অ্যাডমিন দুই জায়গায় একই ফাংশন, তাই প্রিভিউ যা দেখায় পোস্টেও তাই যায় */
const CARD = 1080;
const _imgCache = new Map();

function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (_imgCache.has(src)) return _imgCache.get(src);
  const p = new Promise((res) => {
    const img = new Image();
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
  _imgCache.set(src, p);
  return p;
}

let _fontsReady;
function cardFonts() {
  _fontsReady ??= Promise.all([
    document.fonts.load('700 60px "Hind Siliguri"', 'বাংলা'),
    document.fonts.load('600 30px "Hind Siliguri"', 'বাংলা'),
    document.fonts.load('500 28px "Hind Siliguri"', 'বাংলা'),
    document.fonts.load('400 240px "Tiro Bangla"', '“'),
  ]).catch(() => {});
  return _fontsReady;
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

async function renderCard(canvas, card, settings) {
  canvas.width = CARD; canvas.height = CARD;
  const ctx = canvas.getContext('2d');
  const frame = (FRAMES[card.frame] || FRAMES.crimson).color;
  const onFrame = card.frame === 'amber' ? '#1a1206' : '#fff';  // হলুদের উপর গাঢ় লেখা
  const [img] = await Promise.all([loadImage(typeof View !== 'undefined' ? View.best(safeImg(card.image)) : safeImg(card.image)), cardFonts()]);

  const SIDE = 24;          // বাম পাশের রঙিন ফ্রেম
  const PHOTO_H = 620;
  const PAD = 72;

  // পটভূমি
  ctx.fillStyle = '#0b0d14';
  ctx.fillRect(0, 0, CARD, CARD);

  // ছবি থাকলে উপরে ছবি; না থাকলে শুধু লেখার কার্ড (উক্তি, ছোট আপডেট)
  const textOnly = !img;
  if (img) {
    const w = CARD - SIDE, h = PHOTO_H;
    const s = Math.max(w / img.width, h / img.height);
    const sw = w / s, sh = h / s;
    // লম্বা ছবি উপরের দিক থেকে দেখাই (মাঝখান থেকে কাটলে শিরোনাম/লোগো হারায়), উপরে সামান্য জায়গা ছেড়ে
    const sy = (img.height - sh) * 0.04;
    ctx.drawImage(img, (img.width - sw) / 2, sy, sw, sh, SIDE, 0, w, h);
    // ছবির নিচের অংশ ধীরে পটভূমিতে মিশে যায়
    const fade = ctx.createLinearGradient(0, PHOTO_H - 260, 0, PHOTO_H + 2);
    fade.addColorStop(0, 'rgba(11,13,20,0)');
    fade.addColorStop(1, 'rgba(11,13,20,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(SIDE, PHOTO_H - 260, CARD - SIDE, 262);
    // উপরের দিকে হালকা ছায়া, যাতে ব্যাজ পড়া যায়
    const top = ctx.createLinearGradient(0, 0, 0, 180);
    top.addColorStop(0, 'rgba(11,13,20,.55)');
    top.addColorStop(1, 'rgba(11,13,20,0)');
    ctx.fillStyle = top;
    ctx.fillRect(SIDE, 0, CARD - SIDE, 180);
  } else {
    ctx.fillStyle = '#11141c';
    ctx.fillRect(SIDE, 0, CARD - SIDE, CARD);
  }

  // বাম ফ্রেম
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, SIDE, CARD);

  // ক্যাটাগরি ট্যাগ
  ctx.font = '600 30px "Hind Siliguri"';
  ctx.textBaseline = 'middle';
  const catW = ctx.measureText(card.category).width + 40;
  ctx.fillStyle = frame;
  roundRect(ctx, PAD, 56, catW, 56, 8);
  ctx.fillStyle = onFrame;
  ctx.fillText(card.category, PAD + 20, 86);

  // ব্র্যান্ড ব্যাজ
  const brand = settings.name + settings.suffix;
  ctx.font = '600 30px "Hind Siliguri"';
  const bw = ctx.measureText(brand).width + 72;
  const bx = CARD - PAD + 24 - bw;
  ctx.fillStyle = '#fff';
  roundRect(ctx, bx, 56, bw, 56, 8);
  ctx.fillStyle = frame;
  ctx.beginPath(); ctx.arc(bx + 28, 84, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#11141c';
  ctx.fillText(settings.name, bx + 46, 86);
  const nw = ctx.measureText(settings.name).width;
  ctx.fillStyle = frame === FRAMES.amber.color ? '#b5701a' : frame;
  ctx.fillText(settings.suffix, bx + 46 + nw, 86);

  // শিরোনাম, লম্বা হলে ফন্ট ছোট হয়
  const maxW = CARD - PAD - 64;
  const maxLines = textOnly ? 5 : 3;
  let size = textOnly ? 80 : 66, lines;
  do {
    ctx.font = `700 ${size}px "Hind Siliguri"`;
    lines = wrapLines(ctx, card.headline || 'শিরোনাম লিখুন', maxW);
    if (lines.length <= maxLines) break;
    size -= 4;
  } while (size > 44);
  const lh = Math.round(size * 1.34);
  const blockH = lines.length * lh;
  const tagH = card.tagline ? 52 : 0;
  const headTop = textOnly ? Math.round(540 - (blockH + tagH) / 2 + 40) : 900 - blockH - tagH;

  const isQuote = card.category === 'উক্তি' || /^[“"]/.test(card.headline || '');
  if (textOnly && isQuote) {
    // বড় উদ্ধৃতি চিহ্ন, ফ্রেমের রঙে
    ctx.fillStyle = frame;
    ctx.font = '700 240px "Tiro Bangla", "Hind Siliguri"';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('“', PAD - 8, headTop - (card.breaking ? 80 : 16));
  }

  // ব্রেকিং লেবেল, শিরোনামের ঠিক উপরে
  if (card.breaking) {
    ctx.font = '600 28px "Hind Siliguri"';
    const t = 'ব্রেকিং নিউজ';
    const w = ctx.measureText(t).width + 56;
    const y = headTop - 64;
    ctx.fillStyle = frame;
    roundRect(ctx, PAD, y, w, 48, 6);
    ctx.fillStyle = onFrame;
    ctx.beginPath(); ctx.arc(PAD + 22, y + 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(t, PAD + 38, y + 26);
  }

  ctx.fillStyle = '#f4f5f8';
  ctx.font = `700 ${size}px "Hind Siliguri"`;
  ctx.textBaseline = 'alphabetic';
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, PAD, headTop + (i + 1) * lh - lh * 0.24));

  if (card.tagline) {
    ctx.font = '500 30px "Hind Siliguri"';
    ctx.fillStyle = '#a3a9b8';
    ctx.fillText(card.tagline, PAD, headTop + blockH + 44);
  }

  // ফুটার
  ctx.fillStyle = 'rgba(238,240,245,.12)';
  ctx.fillRect(PAD, 950, CARD - PAD * 2, 2);
  ctx.font = '500 28px "Hind Siliguri"';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a3a9b8';
  ctx.fillText(bnDate(card.date) + '   ·   ' + settings.url, PAD, 1006);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f4f5f8';
  ctx.font = '600 28px "Hind Siliguri"';
  ctx.fillText('বিস্তারিত কমেন্টে', CARD - PAD, 1006);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return canvas;
}



function cihazOzeti(ua) {
  if (!ua) return 'bilinmiyor';

  let os = 'Bilinmeyen OS';
  if (/windows nt 10/i.test(ua)) os = 'Windows 10/11';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/iphone/i.test(ua)) os = 'iPhone (iOS)';
  else if (/ipad/i.test(ua)) os = 'iPad (iOS)';
  else if (/android/i.test(ua)) {
    const m = ua.match(/Android\s([\d.]+);\s*([^)]+)\)/);
    os = m ? `Android ${m[1]} - ${m[2].trim()}` : 'Android';
  } else if (/mac os x/i.test(ua)) os = 'Mac';
  else if (/linux/i.test(ua)) os = 'Linux';

  let tarayici = 'Bilinmeyen tarayıcı';
  if (/edg\//i.test(ua)) tarayici = 'Edge';
  else if (/opr\//i.test(ua)) tarayici = 'Opera';
  else if (/chrome\//i.test(ua)) tarayici = 'Chrome';
  else if (/firefox\//i.test(ua)) tarayici = 'Firefox';
  else if (/safari\//i.test(ua)) tarayici = 'Safari';

  const tip = /mobile/i.test(ua) ? 'Mobil' : /tablet|ipad/i.test(ua) ? 'Tablet' : 'Masaüstü';

  return `${os} / ${tarayici} / ${tip}`;
}

// Vercel Serverless Function: POST /api/visit
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const TOKEN = process.env.TELEGRAM_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

  const h = req.headers;
  const ip = (h['x-forwarded-for'] || h['x-real-ip'] || '').split(',')[0].trim() || 'bilinmiyor';

  // Vercel IP'den şehir/ülkeyi kendisi ekler, ayrıca geo servisine gerek yok
  const city = h['x-vercel-ip-city'] ? decodeURIComponent(h['x-vercel-ip-city']) : null;
  const country = h['x-vercel-ip-country'] || null;
  const ipKonum = city || country ? `${city || '?'}, ${country || '?'}` : 'bilinmiyor';

  const cihaz = cihazOzeti(h['user-agent'] || '');

  const zaman = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const text =
    `🔔 Yeni ziyaret\n` +
    `🕒 ${zaman}\n` +
    `🌐 IP: ${ip}\n` +
    `📍 Konum: ${ipKonum}\n` +
    `💻 Cihaz: ${cihaz}`;

  console.log(text);

  // Serverless'ta cevap verdikten sonra iş durabilir, o yüzden önce Telegram'ı bekle
  if (TOKEN && CHAT_ID) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text, disable_web_page_preview: true }),
      });
      if (!r.ok) console.error('Telegram hatası:', r.status, await r.text());
    } catch (err) {
      console.error('Telegram gönderilemedi:', err.message);
    }
  } else {
    console.warn('TELEGRAM_TOKEN / TELEGRAM_CHAT_ID tanımlı değil');
  }

  res.status(200).json({ ok: true });
};

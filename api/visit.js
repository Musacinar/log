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

  const { latitude, longitude, accuracy, konumHata } = req.body || {};
  const hasGps = typeof latitude === 'number' && typeof longitude === 'number';
  const cihazKonum = hasGps
    ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)} (±${Math.round(accuracy)} m)\nhttps://maps.google.com/?q=${latitude},${longitude}`
    : `alınamadı (${konumHata || 'bilinmiyor'})`;

  const zaman = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const text =
    `🔔 Yeni ziyaret\n` +
    `🕒 ${zaman}\n` +
    `🌐 IP: ${ip}\n` +
    `📍 IP konumu: ${ipKonum}\n` +
    `📱 Cihaz konumu: ${cihazKonum}`;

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
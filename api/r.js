// Katori short links: POST {k:'r'|'z', c:'<packed recipes>'} -> {id}; GET /r/<id> -> redirect to /#<k>=<c>
// Needs a Vercel Blob store connected to this project (it adds BLOB_READ_WRITE_TOKEN).
import { put, head, list, del } from '@vercel/blob';
const ok = s => typeof s === 'string' && /^[A-Za-z0-9_\-]{8,12000}$/.test(s);
const newId = () => { const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 7; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const DAY = 864e5, KEEP = 30 * DAY;
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'POST') {
      let b = req.body; if (typeof b === 'string') b = JSON.parse(b || '{}');
      const k = b && b.k === 'z' ? 'z' : 'r', c = b && b.c;
      if (!ok(c)) return res.status(400).json({ error: 'bad' });
      const id = newId();
      const o = { addRandomSuffix: false, contentType: 'text/plain' };
      try { await put('r/' + id + '.txt', k + ':' + c, { ...o, access: 'public' }); }
      catch (e) { await put('r/' + id + '.txt', k + ':' + c, { ...o, access: 'private' }); } // store made as Private
      // tidy up: links older than 30 days are removed
      try { const L = await list({ prefix: 'r/', limit: 200 }); const old = L.blobs.filter(x => Date.now() - new Date(x.uploadedAt).getTime() > KEEP).map(x => x.url); if (old.length) await del(old); } catch (e) {}
      return res.status(200).json({ id });
    }
    const id = String((req.query && req.query.id) || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
    if (!id) return res.redirect(302, '/');
    let txt = '';
    try { const h = await head('r/' + id + '.txt'); let r = await fetch(h.url, { cache: 'no-store' }); if (!r.ok && process.env.BLOB_READ_WRITE_TOKEN) r = await fetch(h.url, { cache: 'no-store', headers: { Authorization: 'Bearer ' + process.env.BLOB_READ_WRITE_TOKEN } }); txt = await r.text(); } catch (e) { txt = ''; }
    const m = txt.match(/^([rz]):([A-Za-z0-9_\-]+)$/);
    if (req.query && req.query.json) return m ? res.status(200).json({ k: m[1], c: m[2] }) : res.status(404).json({ error: 'gone' });
    if (!m) return res.redirect(302, '/#gone');
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, '/#' + m[1] + '=' + m[2]);
  } catch (e) { return res.status(500).json({ error: 'server' }); }
}

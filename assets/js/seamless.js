/* abby: product photos sit directly on the page, as in the wholesale catalogue.
   Measures the studio backdrop, divides it out, trims the empty edges. The piece and its shadow stay as photographed. */
(() => {
  const small = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * img.naturalHeight / img.naturalWidth); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height); return [c, x, x.getImageData(0, 0, c.width, c.height)]; };
  const terms = (u, v) => [1, u, v, u * u, u * v, v * v];
  const solve = (A, b) => { const n = 6, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k <= n; k++) M[r][k] -= f * M[i][k]; } } return M.map((r, i) => r[n] / r[i]); };
  /* backdrop = smooth surface through the bright, colourless pixels */
  const backdrop = ({ data: d, width: w, height: h }) => {
    let fit = null;
    for (let pass = 0; pass < 6; pass++) {
      const A = Array.from({ length: 6 }, () => Array(6).fill(0)), B = [0, 1, 2].map(() => Array(6).fill(0)); let n = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], u = x / w - .5, v = y / h - .5, t = terms(u, v);
        if (Math.max(r, g, b) - Math.min(r, g, b) > 20 || g < 150) continue;
        if (!fit) { if (Math.abs(u) < .42 && Math.abs(v) < .42) continue; }
        else { const e = g - t.reduce((s, q, k) => s + q * fit[1][k], 0); if (e < -(8 - pass) || e > 10) continue; }
        n++; for (let a = 0; a < 6; a++) { for (let k = 0; k < 6; k++) A[a][k] += t[a] * t[k]; B[0][a] += t[a] * r; B[1][a] += t[a] * g; B[2][a] += t[a] * b; }
      }
      if (n < w * h * .06) return fit;
      fit = B.map(q => solve(A, q));
    }
    return fit;
  };
  const clean = async src => {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = src; await img.decode();
    const fit = backdrop(small(img, 80)[2]); if (!fit) return null;
    const [c, ctx, im] = small(img, Math.min(img.naturalWidth, 1600)), d = im.data, w = c.width, h = c.height;
    const S = Math.max(4, Math.round(w / 110)), gw = Math.ceil(w / S), gh = Math.ceil(h / S), hit = new Uint8Array(gw * gh);
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    const [R, G, B] = fit;
    for (let y = 0, i = 0; y < h; y++) {
      const v = y / h - .5, r0 = R[0] + v * (R[2] + R[5] * v), g0 = G[0] + v * (G[2] + G[5] * v), b0 = B[0] + v * (B[2] + B[5] * v), r1 = R[1] + R[4] * v, g1 = G[1] + G[4] * v, b1 = B[1] + B[4] * v, row = (y / S | 0) * gw;
      for (let x = 0; x < w; x++, i += 4) {
        const u = x / w - .5, r = d[i] * 255 / (r0 + u * (r1 + R[3] * u)), g = d[i + 1] * 255 / (g0 + u * (g1 + G[3] * u)), b = d[i + 2] * 255 / (b0 + u * (b1 + B[3] * u));
        const lo = r < g ? (r < b ? r : b) : (g < b ? g : b), sat = (r > g ? (r > b ? r : b) : (g > b ? g : b)) - lo;
        let k = 0; if (sat < 16 && lo > 216) { const q = lo > 249 ? 1 : (lo - 216) / 33; k = q * q * (3 - 2 * q); }
        d[i] = r + (255 - r) * k; d[i + 1] = g + (255 - g) * k; d[i + 2] = b + (255 - b) * k;
        if (lo < 214 || sat > 34) hit[row + (x / S | 0)] = 1;
      }
    }
    /* keep the piece, wipe isolated dust */
    ctx.putImageData(im, 0, 0); ctx.fillStyle = '#fff'; const dust = [];
    for (let s = 0; s < hit.length; s++) if (hit[s] === 1) {
      const q = [s]; hit[s] = 2; for (let n = 0; n < q.length; n++) { const cx = q[n] % gw, cy = q[n] / gw | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = cx + a, Y = cy + b, k = Y * gw + X; if (X >= 0 && Y >= 0 && X < gw && Y < gh && hit[k] === 1) { hit[k] = 2; q.push(k); } } }
      for (const k of q) { const X = k % gw * S, Y = (k / gw | 0) * S; if (q.length < 7) dust.push([X, Y]); else { x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X + S); y1 = Math.max(y1, Y + S); } }
    }
    if (x1 <= x0) return null;
    for (const [X, Y] of dust) if (X < x0 - S * 3 || X > x1 + S * 2 || Y < y0 - S * 3 || Y > y1 + S * 2) ctx.fillRect(X - S / 2, Y - S / 2, S * 2, S * 2);
    const p = w * .07, cut = [y0 < 3, x1 >= w - 3, y1 >= h - 3, x0 < 3];
    x0 = Math.round(Math.max(0, x0 - p)); y0 = Math.round(Math.max(0, y0 - p)); x1 = Math.round(Math.min(w, x1 + p)); y1 = Math.round(Math.min(h, y1 + p));
    const t = document.createElement('canvas'), g = t.getContext('2d'), W = t.width = x1 - x0, H = t.height = y1 - y0; g.drawImage(c, -x0, -y0);
    /* soft edge: only the empty margin fades, or a longer fade where a chain runs out of the photo */
    [[0, 0, 0, 1, H], [W, 0, -1, 0, W], [0, H, 0, -1, H], [0, 0, 1, 0, W]].forEach(([x, y, dx, dy, n], i) => { const f = cut[i] ? n * .16 : p * .9, q = g.createLinearGradient(x, y, x + dx * f, y + dy * f); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
    return { url: URL.createObjectURL(await new Promise(r => t.toBlob(r, 'image/webp', .92))), w: t.width, h: t.height };
  };
  document.documentElement.classList.add('seamless');
  const apply = async el => {
    if (el.dataset.clean) return;
    const late = setTimeout(() => el.classList.add('is-raw'), 6000);
    await strip(el); clearTimeout(late);
    if (!el.classList.contains('is-clean')) el.classList.add('is-raw');
  };
  const strip = async el => {
    if (el.dataset.clean) return; el.dataset.clean = '1';
    try {
      const r = await clean(el.currentSrc || el.src); if (!r) return;
      el.loading = 'eager'; el.removeAttribute('srcset'); el.src = r.url; el.width = r.w; el.height = r.h; await el.decode().catch(() => {});
      el.classList.add('is-clean'); el.parentElement.classList.add('has-clean');
    } catch (e) { /* photo stays as it was */ }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); const i = e.target, go = () => apply(i); i.complete && i.naturalWidth ? go() : i.addEventListener('load', go, { once: true }); } }), { rootMargin: '900px' });
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
  const near = new IntersectionObserver(es => es.forEach(async e => {
    if (!e.isIntersecting) return; near.unobserve(e.target);
    await new Promise(r => setTimeout(r, 500));
    for (const i of [...e.target.querySelectorAll('.tile__ph img:not(.tile__alt)')].slice(0, 40)) if (!i.getClientRects().length && !i.dataset.clean) { await new Promise(r => idle(r)); await apply(i); }
  }), { rootMargin: '600px' });
  const scan = () => {
    document.querySelectorAll('.home .mosaic, .mosaic--stock').forEach(g => { near.unobserve(g); near.observe(g); });
    document.querySelectorAll(':is(.home, .mosaic--stock, .mosaic--past) .tile__ph img:not(.tile__alt), .home .feature__ph img, .home .sell__ph img').forEach(i => { if (!i.dataset.seen) { i.dataset.seen = '1'; io.observe(i); } });
  };
  document.addEventListener('load', e => { const i = e.target; if (i.matches?.(':is(.home, .mosaic--stock) .tile__alt') && i.src && !i.dataset.clean) apply(i); }, true);
  /* Preview only: ?tone=grey shows the grey version. Delete this line once a colour is chosen */
  if (new URLSearchParams(location.search).get('tone') === 'grey') document.documentElement.dataset.tone = 'grey';
  /* first five past pieces become the catalogue spread, the rest stay in the sliding row */
  const row = document.querySelector('.home .past-more');
  if (row && !document.querySelector('.spread')) { const s = document.createElement('div'); s.className = 'spread'; row.before(s); s.append(...[...row.querySelectorAll('.tile')].slice(0, 5)); }
  scan(); const live = document.querySelector('.home .pieces, .mosaic--stock'); if (live) new MutationObserver(scan).observe(live, { childList: true, subtree: true });
})();

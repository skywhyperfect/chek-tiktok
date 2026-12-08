(function () {
  const $ = (id) => document.getElementById(id);
  const SITE = location.host || 'chek-tiktok.vercel.app';
  let S = null;

  // ───── батл: в ссылке только итоговые цифры, без архива ─────
  const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (t) => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
  function readChallenge() {
    const m = /[#&]b=([\w-]+)/.exec(location.hash);
    if (!m) return null;
    try {
      const o = b64d(m[1]);
      const num = (x) => (Number.isFinite(+x) && +x >= 0 ? Math.round(+x) : 0);
      const n = String(o.n || '').replace(/[^\w.]/g, '').slice(0, 24);
      return { n: n || 'друг', y: String(o.y || '').replace(/\D/g, '').slice(0, 4), v: num(o.v), h: num(o.h), l: num(o.l), ni: num(o.ni), dc: num(o.dc) };
    } catch (_) { return null; }
  }
  const CH = readChallenge();
  const mine = (s) => ({ n: s.username || 'ты', y: s.period || '', v: s.views, h: s.hours, l: s.likes, ni: s.nights, dc: s.topDayCount });
  const challengeUrl = (s) => `${location.origin}${location.pathname}#b=${b64e(mine(s))}`;
  const BATTLE_ROWS = [['h', 'Часов в ленте'], ['v', 'Видео'], ['l', 'Лайков'], ['ni', 'Ночей после 00:00'], ['dc', 'Рекорд за день']];
  function battleVerdict(me, op) {
    const a = me.h || 0, b = op.h || 0;
    if (Math.max(a, b) === 0 || Math.abs(a - b) <= Math.max(a, b) * 0.05) return 'Ничья. Вы одинаково потеряны 🤝';
    const k = (Math.max(a, b) / Math.max(1, Math.min(a, b))).toFixed(1).replace('.', ',').replace(',0', '');
    return a > b ? `Ты залипаешь в ${k} раза больше, чем @${op.n} 💀` : `@${op.n} залипает в ${k} раза больше. Ты держишься 💪`;
  }

  const fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, ' ');
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const dayStr = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const hourStr = (h) => `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00`;

  function vibe(s) {
    if (s.topHour < 5) return 'ночная сова 🦉';
    if (s.topHour < 12) return 'утренний скроллер ☀️';
    if (s.topHour < 18) return 'дневной залипатель 📱';
    return 'вечерний скроллер 🌙';
  }

  function verdict(s) {
    const perDay = s.views / Math.max(1, s.activeDays);
    if (perDay > 300) return 'Диагноз: TikTok — это ты';
    if (perDay > 120) return 'Диагноз: зависимость, но стильная';
    if (perDay > 40) return 'Диагноз: «ещё одно видео и спать»';
    return 'Диагноз: заходишь по делу';
  }

  // Строки чека — одни и те же для экрана и для картинки
  function lines(s, withSearch) {
    const L = [];
    const period = s.period ? `за ${s.period} год` : `${s.from.toLocaleDateString('ru-RU')} – ${s.to.toLocaleDateString('ru-RU')}`;
    L.push({ t: 'center', a: 'ЧЕК ЗА TIKTOK' });
    L.push({ t: 'center', a: period, small: true });
    if (s.username) L.push({ t: 'center', a: `кассир: @${s.username}`, small: true });
    L.push({ t: 'rule' });
    L.push({ t: 'row', a: 'Видео посмотрено', b: fmt(s.views) });
    if (s.likes) L.push({ t: 'row', a: 'Лайков', b: fmt(s.likes) });
    if (s.likes) L.push({ t: 'note', a: `лайкал каждое ${Math.max(1, Math.round(s.views / s.likes))}-е видео` });
    if (s.saved) L.push({ t: 'row', a: 'Сохранено', b: fmt(s.saved) });
    if (s.shares) L.push({ t: 'row', a: 'Скинуто друзьям', b: fmt(s.shares) });
    if (s.comments) L.push({ t: 'row', a: 'Комментариев', b: fmt(s.comments) });
    if (s.searches) L.push({ t: 'row', a: 'Поисков', b: fmt(s.searches) });
    L.push({ t: 'rule' });
    L.push({ t: 'row', a: 'Самый залипательный день', b: dayStr(s.topDay) });
    L.push({ t: 'note', a: `${fmt(s.topDayCount)} ${plural(s.topDayCount, 'видео', 'видео', 'видео')} за день` });
    L.push({ t: 'row', a: 'Любимое время', b: hourStr(s.topHour) });
    L.push({ t: 'note', a: vibe(s) });
    if (s.nights) L.push({ t: 'row', a: 'Ночей не спал из-за ленты', b: fmt(s.nights) });
    if (withSearch && s.topSearches.length) {
      L.push({ t: 'rule' });
      L.push({ t: 'label', a: 'Чаще всего искал' });
      s.topSearches.forEach((q, i) => L.push({ t: 'note', a: `${i + 1}. ${q}` }));
    }
    L.push({ t: 'rule' });
    L.push({ t: 'total', a: 'ИТОГО', b: `${fmt(s.hours)} ч` });
    L.push({ t: 'note', a: `≈ ${fmt(Math.round(s.hours / 24 * 10) / 10)} ${plural(Math.round(s.hours / 24), 'сутки', 'суток', 'суток')} жизни без перерыва`, center: true });
    L.push({ t: 'center', a: verdict(s), bold: true });
    L.push({ t: 'barcode' });
    L.push({ t: 'center', a: `Сделай свой чек: ${SITE}`, small: true });
    return L;
  }

  function renderDOM(L) {
    const el = $('receipt');
    el.innerHTML = '';
    L.forEach((l, i) => {
      const d = document.createElement('div');
      d.style.setProperty('--i', i);
      if (l.t === 'row' || l.t === 'total') {
        d.className = l.t === 'row' ? 'r-row' : 'r-total';
        d.innerHTML = '<span></span><b></b>';
        d.children[0].textContent = l.a; d.children[1].textContent = l.b;
      } else if (l.t === 'rule') d.className = 'r-rule';
      else if (l.t === 'barcode') d.className = 'r-barcode';
      else {
        d.className = l.t === 'note' ? (l.center ? 'r-note r-c' : 'r-note') : l.t === 'label' ? 'r-label' : 'r-center' + (l.small ? ' r-small' : '') + (l.bold ? ' r-bold' : '');
        d.textContent = l.a;
      }
      el.appendChild(d);
    });
    el.classList.remove('printing'); void el.offsetWidth; el.classList.add('printing');
  }

  // Картинка 1080×1920 для сторис
  async function renderPNG(L) {
    await document.fonts.ready;
    const W = 1080, H = 1920, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#2b3fff'; g.fillRect(0, 0, W, H);
    const PW = 900, PX = (W - PW) / 2, PAD = 56;
    const mono = (w, s) => `${w} ${s}px "JetBrains Mono", monospace`;
    // высота содержимого
    const hOf = (l) => ({ rule: 44, barcode: 130, total: 96, row: 58, note: 48, label: 54, center: l.small ? 46 : 62 }[l.t]);
    let ch = PAD * 2 + L.reduce((s, l) => s + hOf(l), 0);
    const scale = Math.min(1, (H - 200) / ch);
    const PH = ch, PY = 0;
    g.save();
    g.translate(W / 2, H / 2); g.scale(scale, scale); g.translate(-W / 2, -PH / 2);
    g.shadowColor = 'rgba(0,0,30,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 24;
    g.fillStyle = '#f7f7f3'; g.fillRect(PX, PY, PW, PH);
    g.shadowColor = 'transparent';
    // рваный низ
    g.fillStyle = '#2b3fff';
    for (let x = PX; x < PX + PW; x += 24) { g.beginPath(); g.moveTo(x, PY + PH + 1); g.lineTo(x + 12, PY + PH - 12); g.lineTo(x + 24, PY + PH + 1); g.fill(); }
    g.fillStyle = '#18181a'; g.textBaseline = 'middle';
    let y = PY + PAD;
    const L0 = PX + PAD, R0 = PX + PW - PAD;
    const fit = (txt, font, max) => { let s = parseInt(font.match(/(\d+)px/)[1]); let f = font; g.font = f; while (g.measureText(txt).width > max && s > 18) { s -= 2; f = font.replace(/\d+px/, s + 'px'); g.font = f; } return f; };
    for (const l of L) {
      const h = hOf(l), cy = y + h / 2;
      if (l.t === 'rule') { g.setLineDash([10, 8]); g.strokeStyle = '#18181a'; g.lineWidth = 3; g.beginPath(); g.moveTo(L0, cy); g.lineTo(R0, cy); g.stroke(); g.setLineDash([]); }
      else if (l.t === 'row' || l.t === 'total') {
        const big = l.t === 'total';
        if (big) { g.fillStyle = '#fff35c'; g.fillRect(L0 - 14, y + 6, R0 - L0 + 28, h - 12); g.fillStyle = '#18181a'; }
        g.font = mono(big ? 800 : 700, big ? 64 : 38); const bw = g.measureText(l.b).width;
        g.textAlign = 'right'; g.fillText(l.b, R0, cy);
        g.textAlign = 'left'; g.font = fit(l.a, mono(big ? 800 : 400, big ? 64 : 34), R0 - L0 - bw - 30); g.fillText(l.a, L0, cy);
        if (!big) { const aw = g.measureText(l.a).width; g.font = mono(400, 34); g.fillStyle = '#9a9a94'; let dots = ''; while (g.measureText(dots + '.').width < R0 - bw - 14 - (L0 + aw + 14)) dots += '.'; g.fillText(dots, L0 + aw + 10, cy); g.fillStyle = '#18181a'; }
      } else if (l.t === 'barcode') {
        let x = L0 + 60; let i = 0;
        while (x < R0 - 60) { const w = 2 + ((i * 7919) % 5); if (i % 2 === 0) g.fillRect(x, y + 14, w, h - 28); x += w + 2; i++; }
      } else {
        const center = l.t === 'center' || l.center;
        g.textAlign = center ? 'center' : 'left';
        const size = l.t === 'center' ? (l.small ? 30 : 44) : l.t === 'label' ? 34 : 30;
        g.fillStyle = l.t === 'note' ? '#55554f' : '#18181a';
        g.font = fit(l.a, mono(l.t === 'center' && !l.small || l.bold || l.t === 'label' ? 800 : 400, size), R0 - L0);
        g.fillText(l.a, center ? W / 2 : L0 + (l.t === 'note' ? 24 : 0), cy);
        g.fillStyle = '#18181a';
      }
      y += h;
    }
    g.restore();
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }

  // ───── карточки в стиле «итогов года» ─────
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function slides(s) {
    const perDay = Math.round(s.views / Math.max(1, s.activeDays));
    const days = Math.round(s.hours / 24 * 10) / 10;
    const year = s.period ? `${s.period}` : 'этот год';
    const out = [];
    out.push({ bg: '#2b3fff', html: `<div class="big-emoji">🧾</div><div class="kicker">Твой ${esc(year)} в TikTok</div><p class="punch">Мы посчитали всё. Некоторые цифры будет больно видеть.</p>` });
    out.push({ bg: '#fff35c', fg: '#18181a', html: `<div class="kicker">Ты посмотрел</div><div class="num" data-to="${s.views}">0</div><div class="unit">${plural(s.views, 'видео', 'видео', 'видео')}</div><p class="punch">Это <b>${fmt(perDay)}</b> видео в каждый день, когда ты заходил.</p>` });
    out.push({ bg: '#ff3d7f', html: `<div class="kicker">На это ушло</div><div class="num" data-to="${s.hours}">0</div><div class="unit">${plural(s.hours, 'час', 'часа', 'часов')}</div><p class="punch">≈ <b>${fmt(days)}</b> суток жизни подряд. Можно было выучить язык. Или два.</p>` });
    out.push({ bg: '#14b866', html: `<div class="kicker">Самый жёсткий день</div><div class="num word">${dayStr(s.topDay)}</div><p class="punch"><b>${fmt(s.topDayCount)}</b> видео за один день. Что тогда случилось?</p>` });
    out.push({ bg: '#120f3a', html: `<div class="big-emoji">${s.topHour < 5 ? '🦉' : s.topHour < 12 ? '☀️' : s.topHour < 18 ? '📱' : '🌙'}</div><div class="kicker">Чаще всего ты залипал в</div><div class="num word">${String(s.topHour).padStart(2, '0')}:00</div><p class="punch">${s.nights ? `<b>${fmt(s.nights)}</b> ${plural(s.nights, 'ночь', 'ночи', 'ночей')} ты листал ленту после полуночи.` : 'Ни одной ночи после полуночи. Уважаем.'}</p>` });
    if (s.likes) out.push({ bg: '#ff7a1a', html: `<div class="kicker">Ты поставил</div><div class="num" data-to="${s.likes}">0</div><div class="unit">${plural(s.likes, 'лайк', 'лайка', 'лайков')}</div><p class="punch">Лайкал каждое <b>${Math.max(1, Math.round(s.views / s.likes))}-е</b> видео.${s.shares ? ` И скинул друзьям <b>${fmt(s.shares)}</b>.` : ''}</p>` });
    if (s.searches) out.push({ bg: '#7b2cff', html: `<div class="kicker">Ты искал</div><div class="num" data-to="${s.searches}">0</div><div class="unit">${plural(s.searches, 'раз', 'раза', 'раз')}</div>${s.topSearches[0] ? `<p class="punch">Твой топ-запрос:<br><span class="spoiler" data-spoiler><span>${esc(s.topSearches[0])}</span></span><br><small>нажми, чтобы увидеть. В чек он не попадёт.</small></p>` : ''}` });
    if (CH) {
      const me = mine(s);
      const rows = BATTLE_ROWS.map(([k, label]) => {
        const a = me[k] || 0, b = CH[k] || 0;
        return `<div class="b-row"><span class="${a > b ? 'win' : ''}">${fmt(a)}</span><em>${label}</em><span class="${b > a ? 'win' : ''}">${fmt(b)}</span></div>`;
      }).join('');
      out.push({ bg: '#ff3d7f', html: `<div class="kicker">Батл ⚔️</div><div class="b-head"><b>${esc(me.n === 'ты' ? 'ты' : '@' + me.n)}</b><b>@${esc(CH.n)}</b></div>${rows}<p class="punch"><b>${esc(battleVerdict(me, CH))}</b></p>` });
    }
    out.push({ bg: '#18181a', html: `<div class="kicker">Диагноз</div><div class="num word">${esc(verdict(s).replace('Диагноз: ', ''))}</div><p class="punch">Дальше твой чек. Покажи его друзьям и узнай, кто залипает сильнее.</p><button class="btn primary cta" data-receipt>Смотреть чек</button>` });
    return out;
  }

  let cur = 0, timer = null, list = [];
  const DUR = 5500;
  function countUp(el) {
    if (fmt(+el.dataset.to).length > 5) el.classList.add('long');
    const to = +el.dataset.to, t0 = performance.now(), d = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100;
    const tick = (t) => { const k = d ? Math.min(1, (t - t0) / d) : 1; el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function go(i) {
    if (i < 0) i = 0;
    if (i >= list.length) return openReceipt();
    cur = i;
    [...$('slides').children].forEach((el, k) => el.classList.toggle('on', k === i));
    [...$('bars').children].forEach((el, k) => { el.className = k < i ? 'done' : k === i ? 'now' : ''; });
    $('story').style.color = list[i].fg || '#fff';
    const slide = $('slides').children[i];
    slide.querySelectorAll('[data-to]').forEach(countUp);
    clearTimeout(timer);
    if (i < list.length - 1) timer = setTimeout(() => go(cur + 1), DUR);
  }
  function startStory(s) {
    list = slides(s);
    $('slides').innerHTML = list.map((x) => `<section class="slide" style="--bg:${x.bg};--fg:${x.fg || '#fff'}">${x.html}</section>`).join('');
    $('bars').innerHTML = list.map(() => '<i><b></b></i>').join('');
    $('bars').style.setProperty('--dur', DUR + 'ms');
    $('home').hidden = true; $('result').hidden = true; $('story').hidden = false;
    go(0);
  }
  function openReceipt() {
    clearTimeout(timer);
    $('story').hidden = true; $('result').hidden = false;
    window.scrollTo(0, 0);
    renderDOM(lines(S, $('showSearch').checked));
    $('battleBox').hidden = !CH;
    if (CH) $('battleVerdict').textContent = battleVerdict(mine(S), CH);
  }
  $('skip').addEventListener('click', (e) => { e.stopPropagation(); openReceipt(); });
  $('replay').addEventListener('click', () => startStory(S));
  let downAt = 0;
  $('slides').addEventListener('pointerdown', () => { downAt = Date.now(); $('story').classList.add('paused'); clearTimeout(timer); });
  $('slides').addEventListener('pointerup', (e) => {
    $('story').classList.remove('paused');
    const t = e.target;
    if (t.closest('[data-receipt]')) return openReceipt();
    const sp = t.closest('[data-spoiler]');
    if (sp) { sp.classList.add('open'); if (cur < list.length - 1) timer = setTimeout(() => go(cur + 1), DUR); return; }
    if (Date.now() - downAt > 400) { if (cur < list.length - 1) timer = setTimeout(() => go(cur + 1), DUR / 2); return; } // долгое нажатие = пауза
    go(e.clientX < innerWidth * 0.3 ? cur - 1 : cur + 1);
  });
  document.addEventListener('keydown', (e) => {
    if ($('story').hidden) return;
    if (e.key === 'ArrowRight' || e.key === ' ') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
    if (e.key === 'Escape') openReceipt();
  });

  function showError(msg) { const e = $('error'); e.textContent = msg; e.hidden = !msg; }

  async function readFile(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
    if (!isZip) return [JSON.parse(new TextDecoder().decode(buf))];
    const files = fflate.unzipSync(buf, { filter: (f) => /\.(json|txt)$/i.test(f.name) });
    const names = Object.keys(files);
    const jsons = names.filter((n) => /\.json$/i.test(n));
    if (!jsons.length) {
      if (names.length) throw new Error('txt');
      throw new Error('empty');
    }
    return jsons.map((n) => JSON.parse(new TextDecoder().decode(files[n])));
  }

  async function handle(file) {
    showError('');
    const drop = $('drop');
    drop.classList.add('busy');
    drop.querySelector('.drop-title').textContent = 'Считаю...';
    try {
      const docs = await readFile(file);
      const s = TTParse.stats(docs.length === 1 ? docs[0] : docs);
      if (s.error) throw new Error(s.error);
      S = s;
      startStory(S);
    } catch (e) {
      const m = e.message;
      showError(
        m === 'txt' ? 'Это архив в формате TXT. Запроси данные заново и выбери формат JSON.' :
        m === 'noviews' ? 'В архиве нет истории просмотров. Проверь, что это архив TikTok в формате JSON.' :
        m === 'empty' ? 'В архиве нет файлов TikTok. Загрузи zip, который скачал из TikTok.' :
        'Не получилось прочитать файл. Загрузи zip или json из раздела «Скачать данные» в TikTok.'
      );
    } finally {
      drop.classList.remove('busy');
      drop.querySelector('.drop-title').textContent = 'Загрузить архив';
      $('file').value = '';
    }
  }

  $('file').addEventListener('change', (e) => e.target.files[0] && handle(e.target.files[0]));
  const drop = $('drop');
  ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); e.dataTransfer.files[0] && handle(e.dataTransfer.files[0]); });

  $('showSearch').addEventListener('change', () => S && renderDOM(lines(S, $('showSearch').checked)));
  $('again').addEventListener('click', () => { $('result').hidden = true; $('home').hidden = false; S = null; });

  async function blob() { return renderPNG(lines(S, $('showSearch').checked)); }
  function download(b) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'chek-tiktok.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  $('save').addEventListener('click', async () => download(await blob()));
  $('share').addEventListener('click', async () => {
    const b = await blob();
    const f = new File([b], 'chek-tiktok.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], text: `Мой чек за TikTok. Сделай свой: ${SITE}` }); } catch (_) {}
    } else download(b);
  });

  async function battlePNG() {
    await document.fonts.ready;
    const me = mine(S), W = 1080, H = 1920, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#ff3d7f'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 120px Unbounded, sans-serif'; g.fillText('БАТЛ ⚔️', W / 2, 260);
    g.font = '600 40px Unbounded, sans-serif'; g.fillText('кто больше залипает в TikTok', W / 2, 370);
    const nameA = me.n === 'ты' ? 'ты' : '@' + me.n, nameB = '@' + CH.n;
    const fitFont = (t, w, size) => { let z = size; do { g.font = `800 ${z}px Unbounded, sans-serif`; z -= 2; } while (g.measureText(t).width > w && z > 20); };
    fitFont(nameA, 420, 56); g.fillText(nameA, 280, 520);
    fitFont(nameB, 420, 56); g.fillText(nameB, 800, 520);
    let y = 650;
    for (const [k, label] of BATTLE_ROWS) {
      const a = me[k] || 0, b = CH[k] || 0;
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(60, y - 90, W - 120, 180);
      g.font = '400 34px "JetBrains Mono", monospace'; g.fillStyle = '#fff'; g.fillText(label, W / 2, y - 50);
      for (const [v, x, win] of [[a, 280, a > b], [b, 800, b > a]]) {
        g.font = `800 ${win ? 84 : 64}px Unbounded, sans-serif`; g.fillStyle = win ? '#fff35c' : 'rgba(255,255,255,.75)';
        g.fillText(fmt(v), x, y + 25);
      }
      y += 192;
    }
    g.fillStyle = '#18181a'; g.fillRect(60, y - 40, W - 120, 200);
    g.fillStyle = '#fff'; fitFont(battleVerdict(me, CH), W - 200, 46); g.fillText(battleVerdict(me, CH), W / 2, y + 60);
    g.font = '400 36px "JetBrains Mono", monospace'; g.fillText(`Устрой свой батл: ${SITE}`, W / 2, H - 70);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }
  async function shareFile(b, name, text) {
    const f = new File([b], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text }); } catch (_) {} }
    else download(b);
  }
  $('shareBattle').addEventListener('click', async () => shareFile(await battlePNG(), 'batl-tiktok.png', `Батл в TikTok: ${battleVerdict(mine(S), CH)}`));
  $('challenge').addEventListener('click', async () => {
    const url = challengeUrl(S);
    const text = `Я отдал TikTok ${fmt(S.hours)} ч. Слабо больше? Батл:`;
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); $('challenge').textContent = 'Ссылка скопирована ✓'; setTimeout(() => ($('challenge').textContent = 'Вызвать друга на батл ⚔️'), 2500); }
    catch (_) { prompt('Скопируй ссылку и отправь другу:', url); }
  });

  if (CH) {
    $('challengeBanner').hidden = false;
    $('challengeText').textContent = `@${CH.n} отдал TikTok ${fmt(CH.h)} ч${CH.y ? ` за ${CH.y}` : ''}. Загрузи свой архив и узнай, кто залипает больше.`;
  }

  window.__chek = { lines, renderPNG, handle, go, battlePNG, challengeUrl: () => challengeUrl(S) };
})();

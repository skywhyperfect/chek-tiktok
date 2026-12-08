// Разбор архива TikTok. Работает и в браузере, и в Node (для тестов).
(function (root) {
  // Ищем все массивы записей с полем Date и раскладываем по смыслу пути, где они лежат.
  function collect(json) {
    const buckets = { views: [], likes: [], saved: [], shares: [], comments: [], searches: [] };
    let username = null;

    const kind = (path) => {
      const p = path.toLowerCase();
      if (p.includes('login')) return null;
      if (p.includes('brows') || p.includes('watch')) return 'views';
      if (p.includes('search')) return 'searches';
      if (p.includes('share')) return 'shares';
      if (p.includes('comment')) return 'comments';
      if (p.includes('like')) return 'likes';
      if (p.includes('favorite') && p.includes('video')) return 'saved';
      return null;
    };

    const walk = (node, path) => {
      if (Array.isArray(node)) {
        const k = kind(path);
        const isRecs = node.length && node.every((x) => x && typeof x === 'object' && !Array.isArray(x));
        if (k && isRecs && node.some((x) => getDate(x))) {
          buckets[k].push(...node);
          return;
        }
        node.forEach((x, i) => walk(x, path + '/' + i));
        return;
      }
      if (node && typeof node === 'object') {
        for (const [key, val] of Object.entries(node)) {
          if (!username && /^user ?name$/i.test(key) && typeof val === 'string' && val) username = val;
          walk(val, path + '/' + key);
        }
      }
    };
    walk(json, '');
    return { buckets, username };
  }

  function getDate(rec) {
    const v = rec.Date ?? rec.date ?? rec.Time ?? rec.time;
    return typeof v === 'string' ? v : null;
  }

  // «2026-03-14 01:22:05» — в архиве время в UTC
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s || '');
    if (!m) return null;
    return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  }

  const dated = (list) => list.map((r) => ({ r, d: parseDate(getDate(r)) })).filter((x) => x.d);

  function stats(json, opts = {}) {
    const { buckets, username } = collect(json);
    const views0 = dated(buckets.views);
    if (!views0.length) return { error: 'noviews' };

    // Год: текущий, если за него достаточно просмотров, иначе весь архив
    const now = opts.now || new Date();
    const year = now.getFullYear();
    const inYear = views0.filter((x) => x.d.getFullYear() === year);
    const useYear = inYear.length >= 50;
    const pick = (list) => (useYear ? dated(list).filter((x) => x.d.getFullYear() === year) : dated(list));

    const views = (useYear ? inYear : views0).sort((a, b) => a.d - b.d);
    const likes = pick(buckets.likes), saved = pick(buckets.saved), shares = pick(buckets.shares);
    const comments = pick(buckets.comments), searches = pick(buckets.searches);

    // Время: суммируем паузы между соседними просмотрами, длинные паузы (> 3 мин) — конец сессии
    let seconds = 0, nightViews = 0;
    const days = new Map(), hours = new Array(24).fill(0);
    let nights = new Set();
    for (let i = 0; i < views.length; i++) {
      const d = views[i].d;
      if (i > 0) {
        const gap = (d - views[i - 1].d) / 1000;
        seconds += gap > 0 && gap <= 180 ? gap : 20;
      } else seconds += 20;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      days.set(key, (days.get(key) || 0) + 1);
      const h = d.getHours();
      hours[h]++;
      if (h >= 0 && h < 5) { nightViews++; nights.add(key); }
    }
    let topDay = null, topDayCount = 0;
    for (const [k, c] of days) if (c > topDayCount) { topDay = k; topDayCount = c; }
    const topHour = hours.indexOf(Math.max(...hours));

    const terms = new Map();
    for (const { r } of searches) {
      const t = String(r.SearchTerm ?? r.searchTerm ?? r.Term ?? '').trim().toLowerCase();
      if (t) terms.set(t, (terms.get(t) || 0) + 1);
    }
    const topSearches = [...terms.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);

    const [ty, tm, td] = topDay.split('-').map(Number);
    return {
      username,
      period: useYear ? String(year) : null,
      from: views[0].d, to: views[views.length - 1].d,
      views: views.length,
      hours: Math.round(seconds / 3600),
      likes: likes.length, saved: saved.length, shares: shares.length,
      comments: comments.length, searches: searches.length,
      topDay: new Date(ty, tm, td), topDayCount,
      topHour, nights: nights.size, nightViews,
      activeDays: days.size,
      topSearches,
    };
  }

  root.TTParse = { stats, collect, parseDate };
  if (typeof module !== 'undefined') module.exports = root.TTParse;
})(typeof window !== 'undefined' ? window : globalThis);

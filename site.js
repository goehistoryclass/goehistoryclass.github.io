/* 홈페이지에 앱의 소식, 공개 행사, 공개 자료를 불러와 보여 줍니다. 못 불러오면 처음 적힌 내용이 그대로 보입니다. */
(function () {
  'use strict';
  var app = typeof APP === 'string' && /^https:\/\/script\.google\.com\/[\w\/.\-]+\/exec$/.test(APP.trim()) ? APP.trim() : '';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, css, text) { var n = document.createElement(tag); if (css) n.style.cssText = css; if (text != null) n.textContent = text; return n; }
  function link(href, css, text) { var a = el('a', css, text); a.href = href; return a; }
  function safe(u) { return /^https:\/\//.test(u || '') ? u : ''; }
  function dot(d) { return d.split('-').map(Number).join('. ') + '.'; }
  function day(d) { var t = new Date(d + 'T00:00:00Z'); return (t.getUTCMonth() + 1) + '월 ' + t.getUTCDate() + '일 ' + '일월화수목금토'.charAt(t.getUTCDay()) + '요일'; }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ',') + '원'; }

  document.querySelectorAll('[data-app]').forEach(function (a) {
    if (app) a.href = app + a.dataset.app;
    else if (a.dataset.app) a.href = 'mailto:goehistoryclass@gmail.com?subject=' + encodeURIComponent('역사교실 가입 문의');
    else a.hidden = true;
  });
  if (!app) return;

  /* 지난번에 받아 둔 내용을 먼저 보여 주고, 새 내용을 받으면 바꿉니다. */
  var was = '';
  try { was = localStorage.getItem('hc.feed') || ''; if (was) draw(JSON.parse(was)); } catch (e) { was = ''; }
  fetch(app + '?feed=1').then(function (r) { return r.text(); }).then(function (t) {
    if (t === was) return;
    var f = JSON.parse(t);
    if (!f.site) return;
    draw(f);
    try { localStorage.setItem('hc.feed', t); } catch (e) { /* 저장하지 못해도 보는 데는 문제가 없습니다. */ }
  }).catch(function () { /* 처음 적힌 내용을 그대로 둡니다. */ });

  function draw(f) {
    page(f.text || {});
    if (f.news && f.news.length) news(f.news);
    events(f.events || []);
    items(f.items || []);
    photos(f.photos || []);
    if (f.site && f.site.length) site(f.site);
    if (f.issues && f.issues.length) issues(f.issues);
    if (f.fee) document.querySelectorAll('[data-fee]').forEach(function (n) { n.textContent = f.fee; });
    if (f.contact) { $('mail').href = 'mailto:' + f.contact; $('mail').textContent = f.contact; }
    if (safe(f.policy)) { $('policy').href = f.policy; $('policy').hidden = false; }
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      var to = $(a.getAttribute('href').slice(1));
      a.hidden = !a.textContent || !to || to.hidden;
    });
  }
  /* 운영진이 고친 글과 사진을 넣습니다. 고치지 않은 것은 처음 글로 둡니다. */
  var first = {};
  function put(n, text) {
    var keep = n.querySelector('[data-keep]'), word = keep && keep.textContent;
    n.textContent = '';
    text.split('\n').forEach(function (line, i) {
      if (i) n.append(document.createElement('br'));
      line.split('{회비}').forEach(function (part, k) {
        if (k) { var fee = el('span', '', '11만 원'); fee.setAttribute('data-fee', ''); n.append(fee); }
        var at = keep ? part.indexOf(word) : -1;
        if (at < 0) { n.append(part); return; }
        n.append(part.slice(0, at), keep, part.slice(at + word.length)); keep = null;
      });
    });
  }
  function page(text) {
    document.querySelectorAll('[data-t]').forEach(function (n) {
      var k = n.dataset.t, v = text[k];
      if (!(k in first)) first[k] = n.innerHTML;
      n.innerHTML = first[k];
      if (typeof v === 'string') put(n, v);
      n.hidden = v === '';
    });
    document.querySelectorAll('[data-l]').forEach(function (n) {
      var k = n.dataset.l, v = text[k];
      if (!(k in first)) first[k] = n.innerHTML;
      n.innerHTML = first[k];
      if (!Array.isArray(v)) return;
      var old = [].slice.call(n.children);
      n.textContent = '';
      v.forEach(function (cells, i) {
        var line = old[Math.min(i, old.length - 1)].cloneNode(true);
        [].forEach.call(line.children, function (c, j) { put(c, String(cells[j] || '')); });
        n.append(line);
      });
    });
    document.querySelectorAll('[data-p]').forEach(function (n) {
      var k = n.dataset.p, v = text[k];
      if (!(k in first)) first[k] = { src: n.getAttribute('src'), alt: n.alt, at: n.style.objectPosition };
      n.referrerPolicy = 'no-referrer';
      var to = v && v.i ? 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(v.i) + '=w2000' : first[k].src;
      if (n.getAttribute('src') !== to) n.src = to;
      n.alt = v ? v.a || '' : first[k].alt;
      n.style.objectPosition = v ? v.x + '% ' + v.y + '%' : first[k].at;
    });
    document.querySelectorAll('[data-s]').forEach(function (n) { n.hidden = text['hide.' + n.dataset.s] === '1'; });
  }

  function news(list) {
    var box = $('newsList'); box.textContent = '';
    list.forEach(function (n) {
      var li = el('li', 'border-top:1px solid #C9B9AC;padding:8px 0;display:flex;flex-wrap:wrap;align-items:center;gap:0 20px'), css = 'min-height:44px;display:inline-flex;align-items:center;font-size:18px;line-height:1.6;font-weight:500';
      var to = n.event ? app + '?event=' + encodeURIComponent(n.event) : safe(n.link);
      li.append(el('span', 'flex:none;width:104px;font-size:16px;color:#6E5A4D', n.label || dot(n.date)), to ? link(to, css, n.text) : el('span', css, n.text));
      box.append(li);
    });
  }
  function events(list) {
    $('eventList').textContent = ''; $('events').hidden = !list.length;
    list.forEach(function (e) {
      var c = el('article', 'background:#FFFFFF;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:8px');
      c.append(el('b', 'font-size:16px;color:#80601F', e.kind), el('h3', 'margin:0;font-size:22px;line-height:1.4', e.title), el('p', 'margin:0;font-size:16px;line-height:1.7', day(e.date) + ' ' + e.time + ', ' + e.place));
      c.append(el('p', 'margin:0 0 8px;font-size:16px;line-height:1.7', (e.from ? '비회원은 ' + day(e.from) + '부터, ' : '') + day(e.due) + '까지 신청. 비회원 참가비 ' + (e.fee ? won(e.fee) : '없음')));
      c.append(link(app + '?event=' + encodeURIComponent(e.id), 'margin-top:auto;min-height:50px;border-radius:14px;background:#543727;color:#FFFFFF;font-size:16px;font-weight:700;text-decoration:none;display:flex;align-items:center;justify-content:center', '신청하기'));
      $('eventList').append(c);
    });
  }
  function items(list) {
    $('shareList').textContent = '';
    list.forEach(function (x) {
      var to = x.play ? app + '?play=' + encodeURIComponent(x.play) : x.file ? 'https://drive.google.com/open?id=' + encodeURIComponent(x.file) : safe(x.link);
      if (!to) return;
      var li = el('li', 'border-top:1px solid #C9B9AC;padding:18px 0;display:flex;flex-wrap:wrap;align-items:center;gap:12px 28px'), m = el('div', 'flex:1 1 240px;min-width:0;display:flex;flex-direction:column;gap:3px');
      m.append(el('span', 'font-size:20px;line-height:1.4;font-weight:700', x.title), el('span', 'font-size:16px;line-height:1.5', [x.level, x.era, x.by && x.by !== '모임 자료' ? x.by + ' 선생님' : ''].filter(Boolean).join(', ')));
      var a = link(to, 'min-height:48px;padding:0 22px;box-sizing:border-box;border:1.5px solid #543727;border-radius:14px;font-size:16px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center', x.play ? '해 보기' : '받기');
      a.setAttribute('aria-label', x.title + ' ' + a.textContent);
      li.append(el('b', 'flex:none;width:84px;font-size:18px;color:#80601F', x.kind), m, a);
      $('shareList').append(li);
    });
    $('share').hidden = !$('shareList').children.length;
  }
  /* 운영진이 누구나 보게 고른 사진만 옵니다. */
  function photos(list) {
    function src(id, w) { return 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + w; }
    var box = $('seePhoto'), img = box.querySelector('img'), cap = box.querySelector('p'), go = box.querySelectorAll('button'), now = null, at = 0;
    function see(a, i) {
      now = a; at = i;
      img.src = src(a.photos[i][0], 1600); img.alt = a.photos[i][1] || a.title + ' 사진 ' + (i + 1);
      cap.textContent = (a.photos[i][1] ? a.photos[i][1] + ', ' : '') + a.title + ' (' + (i + 1) + '/' + a.photos.length + ')';
      go[0].disabled = !i; go[1].disabled = i === a.photos.length - 1;
      if (!box.open) box.showModal();
    }
    go.forEach(function (b) { b.onclick = function () { var n = Number(b.dataset.go); if (n) see(now, at + n); else box.close(); }; });
    box.onclick = function (e) { if (e.target === box) box.close(); };
    box.onkeydown = function (e) { if (e.key === 'ArrowLeft' && at) see(now, at - 1); if (e.key === 'ArrowRight' && at < now.photos.length - 1) see(now, at + 1); };
    $('photoList').textContent = '';
    list.forEach(function (a) {
      var w = el('article', 'display:flex;flex-direction:column;gap:14px'), g = el('div'), h = el('div');
      g.className = 'pics';
      h.append(el('h3', 'margin:0;font-size:22px;line-height:1.4', a.title), el('p', 'margin:0;font-size:16px;color:#6E5A4D', a.date.slice(0, 4) + '년 ' + day(a.date)));
      function add(from, to) { a.photos.slice(from, to).forEach(function (p, k) { var i = from + k, b = el('button'), m = el('img'); b.type = 'button'; m.loading = 'lazy'; m.referrerPolicy = 'no-referrer'; m.src = src(p[0], 500); m.alt = p[1] || a.title + ' 사진 ' + (i + 1); b.append(m); b.onclick = function () { see(a, i); }; g.append(b); }); }
      add(0, 8); w.append(h, g);
      if (a.photos.length > 8) { var more = el('button', 'align-self:flex-start', '사진 ' + a.photos.length + '장 모두 보기'); more.type = 'button'; more.className = 'more'; more.onclick = function () { add(8); more.remove(); }; w.append(more); }
      $('photoList').append(w);
    });
    img.referrerPolicy = 'no-referrer';
    $('photos').hidden = !list.length;
  }
  /* 회지 표지는 앱의 회지 목록을 그대로 따릅니다. */
  function issues(list) {
    var box = $('covers'), one = box.children[0];
    list = list.filter(function (i) { return safe(i.cover); });
    if (!one || !list.length) return;
    var made = list.map(function (i) {
      var n = one.cloneNode(true), img = n.querySelector('img');
      img.referrerPolicy = 'no-referrer'; img.src = i.cover; img.alt = '회지 역사교실 ' + i.name + ' 표지';
      n.querySelector('figcaption').textContent = i.name;
      return n;
    });
    box.textContent = ''; made.forEach(function (n) { box.append(n); });
  }
  function site(rows) {
    function of(k) { return rows.filter(function (r) { return r[0] === k; }); }
    var h = of('연혁'), m = of('회원 수'), t = of('답사');
    /* 처음 있던 줄의 모양을 본떠 새 줄을 만듭니다. */
    function fill(id, list, set) {
      var box = $(id), was = [].slice.call(box.children);
      if (!list.length || !was.length) return;
      var made = list.map(function (r, i) { var n = was[Math.min(i, was.length - 1)].cloneNode(true); set(n, r, i); return n; });
      box.textContent = ''; made.forEach(function (n) { box.append(n); });
    }
    var color = ['#C89F53', '#5195C2', '#904C3E', '#948F51'], max = Math.max.apply(null, m.map(function (r) { return Number(r[2]) || 1; }));
    fill('history', h, function (n, r, i) { n.style.borderTopColor = color[i % 4]; n.children[0].textContent = r[1]; n.children[1].textContent = r[2]; });
    fill('trips', t.slice(-4), function (n, r) { n.children[0].textContent = r[1] + '년'; n.children[1].textContent = r[2]; });
    fill('members', m, function (n, r, i) {
      var last = i === m.length - 1, bg = last ? '#543727' : ['#EFE8E2', '#E3CFA6', '#E0B868'][Math.min(i, 2)];
      n.children[0].textContent = last ? '지금' : r[1] + '년';
      var b = n.children[1]; b.textContent = r[2] + '여 명'; b.style.width = Math.max(35, Math.round(Number(r[2]) / max * 100)) + '%'; b.style.background = bg; b.style.color = last ? '#FFFFFF' : '#3A261B';
    });
  }
})();

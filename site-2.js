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

  fetch(app + '?feed=1').then(function (r) { return r.json(); }).then(function (f) {
    if (f.news && f.news.length) news(f.news);
    if (f.events && f.events.length) events(f.events);
    if (f.items && f.items.length) items(f.items);
    if (f.site && f.site.length) site(f.site);
    if (f.photos && f.photos.length) photos(f.photos);
    if (f.issues && f.issues.length) issues(f.issues);
    if (f.fee) document.querySelectorAll('[data-fee]').forEach(function (n) { n.textContent = f.fee; });
    if (safe(f.policy)) { $('policy').href = f.policy; $('policy').hidden = false; }
  }).catch(function () { /* 처음 적힌 내용을 그대로 둡니다. */ });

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
    list.forEach(function (e) {
      var c = el('article', 'background:#FFFFFF;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:8px');
      c.append(el('b', 'font-size:16px;color:#80601F', e.kind), el('h3', 'margin:0;font-size:22px;line-height:1.4', e.title), el('p', 'margin:0;font-size:16px;line-height:1.7', day(e.date) + ' ' + e.time + ', ' + e.place));
      c.append(el('p', 'margin:0 0 8px;font-size:16px;line-height:1.7', (e.from ? '비회원은 ' + day(e.from) + '부터, ' : '') + day(e.due) + '까지 신청. 비회원 참가비 ' + (e.fee ? won(e.fee) : '없음')));
      c.append(link(app + '?event=' + encodeURIComponent(e.id), 'margin-top:auto;min-height:50px;border-radius:14px;background:#543727;color:#FFFFFF;font-size:16px;font-weight:700;text-decoration:none;display:flex;align-items:center;justify-content:center', '신청하기'));
      $('eventList').append(c);
    });
    $('events').hidden = false;
  }
  function items(list) {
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
    if ($('shareList').children.length) { $('share').hidden = false; $('shareMenu').hidden = false; }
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
    $('photos').hidden = false; $('photoMenu').hidden = false;
  }
  /* 새로 펴낸 회지가 있으면 표지를 맨 앞에 더합니다. */
  function issues(list) {
    var box = $('covers'), first = box && box.children[0];
    if (!first) return;
    var have = [].map.call(box.querySelectorAll('figcaption'), function (c) { return c.textContent; });
    list.filter(function (i) { return have.indexOf(i.name) < 0 && safe(i.cover); }).reverse().forEach(function (i) {
      var n = first.cloneNode(true), img = n.querySelector('img');
      img.src = i.cover; img.alt = '회지 역사교실 ' + i.name + ' 표지'; img.referrerPolicy = 'no-referrer';
      n.querySelector('figcaption').textContent = i.name;
      box.insertBefore(n, box.firstChild);
    });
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

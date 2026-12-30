// Меню, баннер cookie, Метрика и её цели. Без библиотек.
(function () {
  // выпадающие списки в шапке: клик открывает, Esc и клик мимо закрывают
  var btns = document.querySelectorAll('.nav-a[aria-controls]');
  function closeAll(except) {
    btns.forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      document.getElementById(b.getAttribute('aria-controls')).classList.remove('open');
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = b.getAttribute('aria-expanded') !== 'true';
      closeAll(b);
      b.setAttribute('aria-expanded', String(open));
      document.getElementById(b.getAttribute('aria-controls')).classList.toggle('open', open);
    });
  });
  // «Написать»: панель Telegram / WhatsApp / MAX под кнопкой
  var wrs = document.querySelectorAll('.wr');
  function closeWr(except) {
    wrs.forEach(function (w) { if (w === except) return; w.classList.remove('open'); w.querySelector('.wr-btn').setAttribute('aria-expanded', 'false'); });
  }
  wrs.forEach(function (w) {
    var b = w.querySelector('.wr-btn');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !w.classList.contains('open');
      closeWr(w); closeAll();
      w.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
    });
    w.querySelector('.wr-pop').addEventListener('click', function (e) { if (e.target.closest('a')) setTimeout(function () { closeWr(); }, 150); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.wr-pop')) closeWr();
    closeAll();
    // клик мимо открытого мобильного меню (по затемнённому фону) закрывает его
    if (m && m.classList.contains('open') && !m.contains(e.target) && !e.target.closest('[data-mnav],[data-menu]')) closeM();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeM(); closeWr(); } });

  // мобильное меню
  var m = document.getElementById('mnav');
  function closeM() { if (m) { m.classList.remove('open'); document.body.style.overflow = ''; document.documentElement.classList.remove('mnav-open'); } }
  document.querySelectorAll('[data-mnav]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.dataset.mnav === 'open';
      m.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      document.documentElement.classList.toggle('mnav-open', open);
      if (open) m.querySelector('.mnav-close').focus();
    });
  });

  // Метрика загружается только после согласия на cookie.
  var ID = window.YM_ID, KEY = 'cookie-ok';
  function loadMetrika() {
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments) };
      m[i].l = 1 * new Date(); k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a) })
      (window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    ym(ID, 'init', { ssr: true, webvisor: true, clickmap: true, accurateTrackBounce: true, trackLinks: true });
  }
  var ok = null;
  try { ok = localStorage.getItem(KEY); } catch (e) {}
  var banner = document.getElementById('cookie');
  if (ok === '1') loadMetrika();
  else if (ok !== '0' && banner) banner.classList.add('show');
  document.querySelectorAll('[data-cookie]').forEach(function (b) {
    b.addEventListener('click', function () {
      var yes = b.dataset.cookie === 'yes';
      try { localStorage.setItem(KEY, yes ? '1' : '0'); } catch (e) {}
      banner.classList.remove('show');
      if (yes) loadMetrika();
    });
  });

  // цели: позвонить, Telegram, WhatsApp, MAX — по атрибуту data-goal
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goal]');
    if (g && window.ym) ym(ID, 'reachGoal', g.getAttribute('data-goal'));
  });
})();

// Заявка «Перезвоните мне»: отправка без перезагрузки, цель Метрики lead_form.
(function () {
  if(document.querySelector('.quick-lead')){
    function draft(){
      const subject=document.querySelector('h1')?.textContent.replace(/\s+/g,' ').trim() || document.title;
      const text='Здравствуйте, Дмитрий! '+(location.pathname==='/'||location.pathname==='/kontakty/'?'Хочу обсудить сделку с недвижимостью.':'У меня вопрос по теме «'+subject+'».');
      document.querySelectorAll('a[href^="https://t.me/RealtyMinaev"],a[href^="https://wa.me/79263977775"]').forEach(a=>{
        const url=new URL(a.href);
        if(!['/RealtyMinaev','/79263977775'].includes(url.pathname))return;
        url.searchParams.set('text',text);
        a.href=url.href;
        a.dataset.goal=url.hostname==='t.me'?'write_telegram':'write_whatsapp';
      });
    }
    document.querySelectorAll('a[href^="https://max.ru/u/"],a[href="tel:+79263977775"]').forEach(a=>{
      a.dataset.goal=a.protocol==='tel:'?'call':'write_max';
    });
    draft();
  }
  document.querySelectorAll('form[data-lead]').forEach(function (f) {
    var h1 = document.querySelector('h1');
    var comment = f.querySelector('textarea[name="comment"]');
    var counter = f.querySelector('.lead-c-count');
    var syncCount = function () {
      if (comment && counter) counter.textContent = comment.value.length + ' / ' + comment.maxLength;
    };
    if (comment) comment.addEventListener('input', syncCount);
    syncCount();
    f.page.value = location.pathname;
    f.topic.value = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : document.title;
    const contact=f.elements.phone, error=f.querySelector('#contact-error');
    const bar=document.querySelector('.sticky-bar');
    if(bar && window.IntersectionObserver){
      new IntersectionObserver(entries=>{
        bar.classList.toggle('form-visible',entries[0].isIntersecting);
      },{rootMargin:'-65px 0px -70px'}).observe(f);
    }
    f.addEventListener('input',()=>{
      if(pending)return;
      f.querySelector('.lead-msg').textContent='';
      contact.removeAttribute('aria-invalid');
      error.textContent='';
    });
    var pending = false;
    var ready = null;
    var issued = 0;
    async function request(options, url) {
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 18000);
      try {
        options.signal = controller.signal;
        options.headers = { 'X-Requested-With': 'fetch' };
        options.cache = 'no-store';
        var response = await fetch(url, options);
        return await response.json();
      } finally {
        clearTimeout(timeout);
      }
    }

    function prepare() {
      if (!ready || Date.now() - issued > 840000) {
        issued = Date.now();
        ready = request({}, f.action + '?form_token=1').catch(function () {
          ready = null;
          return {};
        });
      }
      return ready;
    }
    f.addEventListener('focusin', function () { if (!pending) prepare(); });
    f.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (pending) return;
      var msg = f.querySelector('.lead-msg');
      var btn = f.querySelector('button[type=submit]');
      const value=contact.value.trim();
      const digits=value.replace(/\D/g,'');
      const validPhone=/^\+?[0-9 ()-]+$/.test(value) && digits.length>=10 && digits.length<=15;
      if (!validPhone) {
        error.textContent='Введите номер телефона от 10 до 15 цифр.';
        contact.setAttribute('aria-invalid','true');
        contact.focus();
        return;
      }
      pending = true;
      f.dataset.sending = '1';
      btn.disabled = true;
      msg.className = 'lead-msg';
      msg.textContent = 'Отправляю…';
      var data = new FormData(f);
      const body=f.querySelector('.lead-body');
      body.setAttribute('aria-busy','true');
      const locked=[...body.querySelectorAll('input,textarea,select')].filter(e=>!e.disabled);
      locked.forEach(e=>e.disabled=true);
      const buttonText=btn.textContent;
      btn.textContent='Отправляю…';
      try {
        var ticket = await prepare();
        ready = null;
        if (!ticket.token) throw new Error(ticket.error || 'network');
        data.set('form_token', ticket.token);
        var send = function () { return request({ method: 'POST', body: data }, f.action); };
        var result = await send();
        if (result.error === 'token') {
          ticket = await prepare();
          ready = null;
          if (!ticket.token) throw new Error(ticket.error || 'network');
          data.set('form_token', ticket.token);
          result = await send();
        }
        if (result.error === 'wait') {
          await new Promise(function (resolve) { setTimeout(resolve, 2100); });
          result = await send();
        }
        if (!result.ok) throw new Error(result.error || 'send');
        msg.className = 'lead-msg ok';
        msg.textContent = result.duplicate ? 'Эта заявка уже принята.' : 'Спасибо! Заявка принята.';
        var previousTopic = f.topic.value;
        f.reset();
        f.page.value = location.pathname;
        f.topic.value = previousTopic;
        syncCount();
      } catch (error) {
        msg.className = 'lead-msg err';
        msg.innerHTML = (error.message === 'busy' ? 'Повторите через минуту.' : 'Не удалось подтвердить отправку. Попробуйте ещё раз.') +
          ' Или позвоните: <a href="tel:+79263977775">+7 (926) 397-77-75</a>';
        return;
      } finally {
        locked.forEach(e=>e.disabled=false);
        body.removeAttribute('aria-busy');
        btn.textContent=buttonText;
        pending = false;
        delete f.dataset.sending;
        btn.disabled = !f.consent.checked;
      }
      if (!result.duplicate && window.ym) ym(window.YM_ID, 'reachGoal', 'lead_form', {channel:'call'});
    });
  });
})();

// Кнопка «Жду звонка» активна только после галочки согласия.
// Делается скриптом: без JavaScript кнопка не блокируется, а галочку проверит браузер (required).
(function () {
  document.querySelectorAll('form[data-lead]').forEach(function (f) {
    var box = f.querySelector('input[name=consent]'), btn = f.querySelector('button[type=submit]');
    if (!box || !btn) return;
    var sync = function () { btn.disabled = !!f.dataset.sending || !box.checked; btn.title = box.checked ? '' : 'Отметьте согласие на обработку данных'; };
    box.addEventListener('change', sync);
    f.addEventListener('reset', function () { setTimeout(sync, 0); });
    sync();
  });
})();

// Политика и согласие открываются окном поверх страницы.
// По прямой ссылке (и без JavaScript) это обычные страницы.
(function () {
  var DOCS = /^\/(politika-konfidencialnosti|soglasie)\/$/, dlg;
  var CSS = '.docdlg{width:min(720px,calc(100vw - 24px));max-height:min(86vh,900px);padding:0;border:0;border-radius:22px;background:#fff;color:#101A2C;box-shadow:0 30px 80px -20px rgba(16,26,44,.45);overflow:hidden}'
    + '.docdlg::backdrop{background:rgba(16,26,44,.55);backdrop-filter:blur(3px)}'
    + '.docdlg-b{max-height:min(86vh,900px);overflow:auto;padding:28px clamp(18px,4vw,40px) 30px;font-size:14.5px;line-height:1.6;color:#525C6B}'
    + '.docdlg-x{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:0;background:#F4F5F7;font-size:24px;line-height:1;color:#101A2C;cursor:pointer}'
    + '.docdlg h1{font-size:22px;line-height:1.25;letter-spacing:-.02em;color:#101A2C;margin:6px 48px 12px 0}'
    + '.docdlg h2{font-size:15px;font-weight:600;color:#101A2C;margin:20px 0 6px}'
    + '.docdlg p+p{margin-top:8px}.docdlg a{color:var(--accent-ink);text-decoration:underline}'
    + '.docdlg .doc-k{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#6E7785}'
    + '.docdlg .doc-f{margin-top:20px;padding-top:12px;border-top:1px solid rgba(16,26,44,.08);font-size:13px}'
    + '.docdlg table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13.5px}'
    + '.docdlg th,.docdlg td{text-align:left;vertical-align:top;padding:8px 8px;border-bottom:1px solid rgba(16,26,44,.08)}.docdlg th{color:#101A2C;font-weight:600}'
    + '@media (max-width:640px){.docdlg table,.docdlg tbody,.docdlg tr,.docdlg th,.docdlg td{display:block}.docdlg tr{padding:6px 0;border-bottom:1px solid rgba(16,26,44,.08)}.docdlg th,.docdlg td{border:0;padding:2px 0}}';

  function box() {
    if (dlg) return dlg;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.className = 'docdlg';
    dlg.innerHTML = '<button class="docdlg-x" type="button" aria-label="Закрыть">×</button><div class="docdlg-b"></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.docdlg-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    return dlg;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !DOCS.test(u.pathname) || u.pathname === location.pathname) return;
    e.preventDefault();
    var d = box(), body = d.querySelector('.docdlg-b');
    body.innerHTML = '<p>Загружаю…</p>';
    if (!d.open) d.showModal();
    fetch(u.pathname).then(function (r) { return r.text(); }).then(function (h) {
      var doc = new DOMParser().parseFromString(h, 'text/html').getElementById('doc');
      if (!doc) { location.href = u.pathname; return; }
      body.innerHTML = doc.innerHTML; body.scrollTop = 0;
    }).catch(function () { location.href = u.pathname; });
  });
})();

// Движение дополняет готовую разметку. Без него все блоки остаются доступны.
(function () {
  if (!window.matchMedia) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover:hover) and (pointer:fine)');
  const all = selector => Array.from(document.querySelectorAll(selector));
  const active = new Set();
  const counters = new Map();
  const ease = 'cubic-bezier(.25,.1,.25,1)';
  let observer, progress, frame = 0, pointerFrame = 0;
  const story = document.querySelector('article .post-text')?.closest('article');
  const cover = story?.querySelector('picture');

  function stop() {
    observer?.disconnect();
    all('.rm-prepared').forEach(el=>el.classList.remove('rm-prepared'));
    active.forEach(animation => animation.cancel());
    counters.forEach((value,node) => { node.textContent=value; });
    counters.clear();
    cancelAnimationFrame(pointerFrame);
    cancelAnimationFrame(frame);
    frame=pointerFrame=0;
    removeEventListener('scroll',queueProgress);
    removeEventListener('resize',queueProgress);
    progress?.remove();
    if (cover) cover.style.viewTransitionName='';
    all('.post picture').forEach(el=>el.style.viewTransitionName='');
  }

  function count(el) {
    const text=el.textContent, number=text.match(/\d+/);
    if (!number || Number(number[0])>=1900) return; // год начала работы всегда точный
    const end=Number(number[0]), start=performance.now();
    counters.set(el,text);
    function tick(now) {
      if (!counters.has(el)) return;
      const t=Math.max(0,Math.min(1,(now-start)/1100));
      el.textContent=text.replace(number[0],Math.round(end*(1-(1-t)**3)));
      if (t<1) requestAnimationFrame(tick);
      else counters.delete(el);
    }
    requestAnimationFrame(tick);
  }

  function enter(entries) {
    const order=new Map();
    const headings=new Set();
    for (const entry of entries) {
      const el=entry.target;
      if (!entry.isIntersecting) {
        // До появления за нижним краем подготовить блок без вспышки текста.
        if (entry.boundingClientRect.top >= innerHeight && !reduced.matches)
          el.classList.add('rm-prepared');
        continue;
      }
      el.classList.remove('rm-prepared');
      observer.unobserve(el);
      if (reduced.matches || el.matches(':focus-within,:target')) continue;
      const stat=el.querySelector('.stat b');
      if (stat) count(stat);
      // Сразу показываем обложки и текст первого экрана.
      if (entry.boundingClientRect.top < innerHeight*.65 && scrollY<1) continue;
      // Когда заголовок и карточки входят вместе, заголовок начинает первым.
      const section=el.closest('.section');
      const heading=el.matches('.h2');
      if (heading && section) headings.add(section);
      const n=order.get(el.parentElement)||0;
      order.set(el.parentElement,n+1);
      const delay=heading ? 0 : Math.min(n,4)*75+(headings.has(section)?75:0);
      const certificate=el.matches('.trust-thumb') && el.querySelector('img');
      const start=certificate ? {opacity:0,translate:'0 8px'} :
        {opacity:.4,translate:el.matches('.cx,.algo-step')?'-8px 0':'0 12px'};
      const animation=el.animate([start,{}],{
        duration:certificate ? 950 : 700,delay,easing:ease,fill:'backwards'
      });
      // Не расходуем время появления аттестата, пока загружается миниатюра.
      if (certificate && certificate.decode) {
        animation.pause();
        const resume=()=>{if (animation.playState==='paused') animation.play();};
        certificate.decode().then(resume,resume);
        el.addEventListener('focus',()=>{if (active.has(animation)) animation.finish();},{once:true});
      }
      active.add(animation);
      animation.onfinish=animation.oncancel=()=>active.delete(animation);
    }
  }

  function queueProgress() {
    if (frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const box=story.getBoundingClientRect();
      const ratio=(innerHeight-box.top)/Math.max(innerHeight,box.height);
      progress.style.transform='scaleX('+Math.min(1,Math.max(0,ratio))+')';
    });
  }

  function start() {
    if (reduced.matches) return;
    if (cover) cover.style.viewTransitionName='article-cover';
    if (story) {
      progress=document.createElement('div');
      progress.className='reading-line';
      progress.setAttribute('aria-hidden','true');
      document.body.append(progress);
      addEventListener('scroll',queueProgress,{passive:true});
      addEventListener('resize',queueProgress);
      queueProgress();
    }
    if (!window.IntersectionObserver || !Element.prototype.animate) return;
    observer=new IntersectionObserver(enter,{rootMargin:'0px 0px -44px 0px'});
    all('.pair,.algo-step,.cards > .card,.post,.case,.cx,.tile,.stat,.faq > details,.check > a,.checks > li,.algo-out li,.att-rows > li,.ch,.trust-thumb,.pstrip,.section .h2,.lead-c-txt,.lead-direct').forEach(el=>observer.observe(el));
  }

  // Группировка по фактическим строкам с сохранением разметки и пробелов.
  const title=document.querySelector('.ph .h1,.doc h1');
  if (title && !reduced.matches) {
    const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words=[];
    nodes.forEach(node=>{
      const parts=node.textContent.split(/( +)/).map(text=>{
        if (!text.trim()) return text;
        const word=document.createElement('span');
        word.textContent=text;
        word.className='rm-line';
        words.push(word);
        return word;
      });
      node.replaceWith(...parts);
    });
    let y=-Infinity,line=-1;
    const offsets=words.map(word=>word.offsetTop);
    words.forEach((word,i)=>{
      if (offsets[i]>y+4) {line++;y=offsets[i];}
      word.style.setProperty('--delay',Math.min(4,line)*80+'ms');
    });
    // После входа возвращаем естественный перенос текста при изменении ширины.
    setTimeout(()=>{words.forEach(word=>word.replaceWith(word.textContent));title.normalize();},1200);
  }
  all('.hero-pills .pill').forEach((el,i)=>el.style.setProperty('--delay',165+i*56+'ms'));
  all('.post picture').forEach(el=>{
    el.closest('a')?.addEventListener('click',e=>{
      if (reduced.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      all('.post picture').forEach(pic=>pic.style.viewTransitionName='');
      el.style.viewTransitionName='article-cover';
    });
  });

  // Все измерения курсора выполняются максимум один раз за кадр.
  all('.card,.post,.pair,.tile,.case,.cx,.stat,.ch,.author-card,.hero-pills .pill,.btn-tel,.hdr-tel,.hdr-write,.hero-actions .btn,.trust-cta .btn').forEach(el=>{
    const button=el.matches('.btn');
    el.classList.add(button?'rm-pull':'rm-light');
    if (el.matches('.post,.tile,.card,.case')) el.classList.add('rm-tilt');
    el.addEventListener('pointermove',e=>{
      if (e.pointerType!=='mouse'||!mouse.matches||reduced.matches) return;
      cancelAnimationFrame(pointerFrame);
      pointerFrame=requestAnimationFrame(()=>{
        pointerFrame=0;
        const r=el.getBoundingClientRect();
        if (!r.width||!r.height) return;
        const x=e.clientX-r.left,y=e.clientY-r.top;
        const u=x/r.width-.5,v=y/r.height-.5;
        if (button) el.style.setProperty('--pull',u*7+'px '+v*5+'px');
        else {
          el.style.setProperty('--x',x+'px');
          el.style.setProperty('--y',y+'px');
          el.style.setProperty('--angle',(-v)+' '+u+' 0 '+Math.min(3,Math.hypot(u,v)*5)+'deg');
        }
      });
    });
    el.addEventListener('pointerleave',()=>{
      cancelAnimationFrame(pointerFrame);
      pointerFrame=0;
      el.style.removeProperty('--angle');
      el.style.removeProperty('--pull');
    });
  });
  reduced.addEventListener?.('change',()=>{stop();start();});
  start();
})();

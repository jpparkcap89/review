/* 차오르는 로딩 화면 — 한 해 돌아보기 상영회
   Lucian UX/UI Prompt #020 '제품 색상 고르기'의 아래부터 차오르는 액체 표현을 바탕으로 만든 로딩 화면입니다.
   Lucian UX/UI Prompt #020 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#020
   사용: Loader.start('문구') / Loader.end()  (여러 번 겹쳐 불러도 마지막 end에서 닫힘) */
(function () {
  var css = [
    '.fl-ov{border:0;padding:0;margin:auto;background:transparent;max-width:none;max-height:none;overflow:visible;color:#24324a;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
    '.fl-ov::backdrop{background:rgba(248,251,255,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}',
    '.fl-ov[open]{display:grid;place-items:center}',
    '.fl-card{width:min(86vw,330px);padding:30px 24px 26px;border-radius:30px;text-align:center;background:rgba(255,255,255,.82);border:1px solid rgba(255,255,255,.95);box-shadow:0 20px 60px rgba(67,89,146,.22);animation:fl-in .4s cubic-bezier(.34,1.45,.64,1)}',
    '@keyframes fl-in{from{opacity:0;transform:translateY(12px) scale(.96)}}',
    '.fl-glass{position:relative;width:150px;height:150px;margin:0 auto;border-radius:50%;overflow:hidden;background:#eef3ff;box-shadow:inset 0 0 0 4px #fff,0 0 0 1px rgba(59,99,246,.16),0 14px 30px -12px rgba(59,99,246,.45);isolation:isolate}',
    '.fl-glow{position:absolute;left:50%;top:58%;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;background:#38bdf8;filter:blur(40px);opacity:.35;z-index:-1}',
    '.fl-liq{position:absolute;inset:0;transform:translateY(calc(100% - var(--lv,0%)));transition:transform .25s linear}',
    '.fl-liq::after{content:"";position:absolute;inset:14px 0 0;background:linear-gradient(180deg,#38bdf8,#3b63f6 75%)}',
    '.fl-liq i{position:absolute;left:50%;top:0;width:330px;height:330px;margin-left:-165px;border-radius:43%;animation:fl-spin 5s linear infinite}',
    '.fl-liq i:first-child{background:rgba(56,189,248,.55);top:-6px}',
    '.fl-liq i:last-child{background:#38bdf8;top:2px;border-radius:40%;animation-duration:7s;animation-direction:reverse}',
    '.fl-liq i{transform-origin:50% 50%}',
    '@keyframes fl-spin{to{transform:rotate(360deg)}}',
    '.fl-shine{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 30% 22%,rgba(255,255,255,.85) 0 7%,transparent 18%),linear-gradient(90deg,rgba(255,255,255,.18),transparent 40%,rgba(0,0,0,.05))}',
    '.fl-ic{position:absolute;left:0;right:0;top:30px;font-size:34px;line-height:1;animation:fl-bob 2.4s ease-in-out infinite}',
    '@keyframes fl-bob{50%{transform:translateY(-5px) rotate(-6deg)}}',
    '.fl-pct{position:absolute;left:0;right:0;bottom:36px;font-size:30px;font-weight:850;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:#24324a;text-shadow:0 1px 0 rgba(255,255,255,.6);transition:color .3s}',
    '.fl-ov.hi .fl-pct{color:#fff;text-shadow:0 1px 6px rgba(20,40,120,.35)}',
    '.fl-t{margin:20px 0 0;font-size:16px;font-weight:750;line-height:1.5;letter-spacing:-.02em}',
    '.fl-t em{font-style:normal;background:linear-gradient(100deg,#3b63f6 0%,#38bdf8 52%,#f59e0b 100%);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.fl-dots::after{content:"..";animation:fl-dot 1.2s steps(3) infinite}',
    '@keyframes fl-dot{0%{content:""}33%{content:"."}66%{content:".."}100%{content:"..."}}',
    '.fl-ov.out .fl-card{transition:opacity .3s,transform .3s;opacity:0;transform:scale(.97)}',
    '@media (prefers-reduced-motion:reduce){.fl-liq i,.fl-ic,.fl-dots::after,.fl-card{animation:none!important}.fl-liq{transition:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var MSG = '<em>우리 반의 1년</em>을<br>추억 상자에서 꺼내는 중<span class="fl-dots"></span>';
  var dlg, liq, pct, txt, count = 0, lv = 0, target = 0, raf = 0, shownAt = 0, closing = 0, MIN = 1100;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'fl-ov';
    dlg.setAttribute('aria-live', 'polite');
    dlg.innerHTML = '<div class="fl-card"><div class="fl-glass"><span class="fl-glow"></span><div class="fl-liq"><i></i><i></i></div><span class="fl-ic" aria-hidden="true">📖</span><b class="fl-pct">0%</b><span class="fl-shine"></span></div><p class="fl-t"></p></div>';
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); });
    document.body.appendChild(dlg);
    liq = dlg.querySelector('.fl-liq'); pct = dlg.querySelector('.fl-pct'); txt = dlg.querySelector('.fl-t');
  }
  function paint() {
    liq.style.setProperty('--lv', lv.toFixed(1) + '%');
    pct.textContent = Math.round(lv) + '%';
    dlg.classList.toggle('hi', lv > 62);
  }
  function tick() {
    // 기다리는 동안은 92%까지 천천히 차오르고, 끝나면 100%까지 단숨에 채웁니다
    lv += (target - lv) * (target === 100 ? 0.16 : 0.018);
    if (target === 100 && lv > 99.4) {
      lv = 100; paint(); cancelAnimationFrame(raf); raf = 0;
      dlg.classList.add('out');
      closing = setTimeout(function () { closing = 0; try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } dlg.classList.remove('out'); }, 320);
      return;
    }
    paint(); raf = requestAnimationFrame(tick);
  }
  window.Loader = {
    start: function (html) {
      if (!dlg) build();
      count++;
      if (closing) { clearTimeout(closing); closing = 0; dlg.classList.remove('out'); }
      txt.innerHTML = html || MSG;
      if (!dlg.open) {
        lv = 0; target = 92; shownAt = Date.now(); paint();
        try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
      } else if (target === 100) target = 92;
      if (!raf) raf = requestAnimationFrame(tick);
    },
    end: function () {
      if (!dlg || count <= 0) return;
      count--;
      if (count) return;
      var wait = Math.max(0, MIN - (Date.now() - shownAt));
      setTimeout(function () { if (!count) { target = 100; if (!raf) raf = requestAnimationFrame(tick); } }, wait);
    },
    wrap: function (p, html) { Loader.start(html); return Promise.resolve(p).finally(function () { Loader.end(); }); }
  };
})();

/* 3D 메뉴 — 한 해 돌아보기 상영회
   슬라이드 알약은 Lucian UX/UI Prompt #039 '미끄러지는 알약 탭'의 늘어나며 미끄러지는 움직임,
   기울기와 반사광은 #050 '빛을 따라 기우는 뉴스 카드'의 표현을 바탕으로 했습니다.
   Lucian UX/UI Prompt #039, #050 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
   사용: <nav class="nav3d"> 안에 .btn 들을 넣으면 됩니다. */
(function () {
  var css = [
    '.nav3d{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:6px;border-radius:28px;background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.95);box-shadow:0 12px 32px rgba(67,89,146,.14),inset 0 1px 0 #fff;perspective:700px}',
    '.nav3d-pill{position:absolute;left:0;top:0;border-radius:999px;background:#fff;box-shadow:0 10px 20px -8px rgba(59,99,246,.45),0 0 0 1px rgba(59,99,246,.14),inset 0 -2px 0 rgba(59,99,246,.08);opacity:0;pointer-events:none;z-index:0;transition:transform .55s cubic-bezier(.3,1.3,.45,1),width .45s cubic-bezier(.3,1.3,.45,1),height .3s,opacity .25s}',
    '.nav3d.on .nav3d-pill{opacity:1}',
    '.nav3d .btn{position:relative;z-index:1;background:transparent;border-color:transparent;box-shadow:none;transform-style:preserve-3d;transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s,background .3s,color .2s}',
    '.nav3d .btn:hover{transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateZ(8px);box-shadow:none;color:#3b63f6}',
    '.nav3d .btn::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.75),transparent 55%)}',
    '.nav3d .btn:hover::after{opacity:1}',
    '.nav3d .btn.pri{background:linear-gradient(180deg,#4f75ff,#3b63f6);color:#fff;border-color:#3b63f6;box-shadow:0 4px 0 #2343c4,0 12px 22px -6px rgba(59,99,246,.55);margin-bottom:4px}',
    '.nav3d .btn.pri:hover{color:#fff;box-shadow:0 6px 0 #2343c4,0 18px 28px -8px rgba(59,99,246,.6)}',
    '.nav3d .btn.pri:active{transform:translateY(4px);box-shadow:0 0 0 #2343c4,0 6px 12px -6px rgba(59,99,246,.5)}',
    '.nav3d .btn:not(.pri):active{transform:translateZ(0) scale(.95)}',
    '.nav3d select.btn{background:rgba(255,255,255,.75)}',
    '@media (prefers-reduced-motion:reduce){.nav3d .btn,.nav3d-pill{transition:none!important}.nav3d .btn:hover{transform:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setup(nav) {
    var pill = document.createElement('span'); pill.className = 'nav3d-pill'; pill.setAttribute('aria-hidden', 'true');
    nav.insertBefore(pill, nav.firstChild);
    var cur = null;
    function move(b) {
      if (!b || b.offsetParent === null || b.classList.contains('pri') || b.tagName === 'SELECT') { nav.classList.remove('on'); cur = null; return; }
      var first = !nav.classList.contains('on');
      if (first) pill.style.transition = 'none';
      pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px';
      pill.style.transform = 'translate(' + b.offsetLeft + 'px,' + b.offsetTop + 'px)';
      if (first) { void pill.offsetWidth; pill.style.transition = ''; }
      nav.classList.add('on'); cur = b;
    }
    nav.addEventListener('pointerover', function (e) { var b = e.target.closest('.btn'); if (b && nav.contains(b) && b !== cur) move(b); });
    nav.addEventListener('pointerleave', function () { nav.classList.remove('on'); cur = null; });
    nav.addEventListener('focusin', function (e) { var b = e.target.closest('.btn'); if (b) move(b); });
    nav.addEventListener('focusout', function (e) { if (!nav.contains(e.relatedTarget)) { nav.classList.remove('on'); cur = null; } });
    // 커서 쪽으로 살짝 기울고, 반사광이 커서를 따라옵니다
    nav.addEventListener('pointermove', function (e) {
      var b = e.target.closest('.btn'); if (!b || rm) return;
      var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.setProperty('--ry', ((x - .5) * 16).toFixed(1) + 'deg');
      b.style.setProperty('--rx', ((.5 - y) * 18).toFixed(1) + 'deg');
      b.style.setProperty('--gx', (x * 100).toFixed(0) + '%');
      b.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
    });
    window.addEventListener('resize', function () { if (cur) move(cur); });
  }
  function init() { document.querySelectorAll('.nav3d').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

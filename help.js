/* 사용법 모달 — help.html을 교사/학생 모달로 띄웁니다.
   사용: Help.open('teacher' | 'student', { only: true })  // only면 탭 없이 그 안내만 */
(function () {
  var css = [
    '.hp-dlg{border:0;padding:0;width:min(94vw,780px);height:min(88vh,860px);max-width:none;max-height:none;border-radius:30px;background:rgba(255,255,255,.96);color:#24324a;box-shadow:0 24px 70px rgba(67,89,146,.3);overflow:hidden;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
    '.hp-dlg[open]{display:flex;flex-direction:column;animation:hp-in .35s cubic-bezier(.34,1.45,.64,1)}',
    '@keyframes hp-in{from{opacity:0;transform:translateY(14px) scale(.97)}}',
    '.hp-dlg::backdrop{background:rgba(36,50,74,.35);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
    '.hp-dlg:focus-visible{outline:none}',
    '.hp-hd{display:flex;align-items:center;gap:10px;padding:16px 18px 12px;border-bottom:1px solid rgba(36,50,74,.08);flex-wrap:wrap}',
    '.hp-hd h2{margin:0;font-size:19px;font-weight:850;letter-spacing:-.02em;flex:1 1 140px}',
    '.hp-seg{position:relative;display:flex;padding:4px;border-radius:999px;background:#f4f7ff;box-shadow:inset 0 0 0 1px rgba(36,50,74,.07)}',
    '.hp-seg[hidden]{display:none}',
    '.hp-th{position:absolute;top:4px;bottom:4px;border-radius:999px;background:#3b63f6;box-shadow:0 8px 16px -6px rgba(59,99,246,.55);transition:left .45s cubic-bezier(.3,1.3,.45,1),width .45s cubic-bezier(.3,1.3,.45,1)}',
    '.hp-seg button{position:relative;z-index:1;border:0;background:none;padding:8px 16px;min-height:40px;border-radius:999px;font:inherit;font-size:14px;font-weight:750;color:#667085;cursor:pointer;transition:color .25s}',
    '.hp-seg button[aria-selected=true]{color:#fff}',
    '.hp-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(36,50,74,.1);background:#fff;font-size:20px;line-height:1;color:#667085;cursor:pointer}',
    '.hp-x:hover{color:#3b63f6}',
    '.hp-fr{flex:1;width:100%;border:0;background:transparent}',
    '@media (prefers-reduced-motion:reduce){.hp-dlg[open]{animation:none}.hp-th{transition:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var dlg, fr, seg, th, h2, cur = 'teacher', only = false;
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'hp-dlg'; dlg.setAttribute('aria-labelledby', 'hpTitle');
    dlg.innerHTML = '<div class="hp-hd"><h2 id="hpTitle">사용법</h2><div class="hp-seg" role="tablist" aria-label="사용법 고르기"><span class="hp-th" aria-hidden="true"></span>' +
      '<button type="button" role="tab" data-v="teacher">👩‍🏫 교사</button><button type="button" role="tab" data-v="student">🎓 학생</button></div>' +
      '<button type="button" class="hp-x" aria-label="닫기">×</button></div><iframe class="hp-fr" title="사용법"></iframe>';
    document.body.appendChild(dlg);
    fr = dlg.querySelector('.hp-fr'); seg = dlg.querySelector('.hp-seg'); th = dlg.querySelector('.hp-th'); h2 = dlg.querySelector('h2');
    dlg.querySelector('.hp-x').onclick = function () { dlg.close(); };
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    seg.querySelectorAll('button').forEach(function (b) { b.onclick = function () { pick(b.dataset.v); }; });
    seg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pick(cur === 'teacher' ? 'student' : 'teacher'); seg.querySelector('[aria-selected=true]').focus(); } });
  }
  function thumb() { var b = seg.querySelector('[data-v="' + cur + '"]'); th.style.left = b.offsetLeft + 'px'; th.style.width = b.offsetWidth + 'px'; }
  function pick(v) {
    cur = v;
    seg.querySelectorAll('button').forEach(function (b) { var on = b.dataset.v === v; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    h2.textContent = only ? (v === 'student' ? '🎓 학생 사용법' : '👩‍🏫 교사 사용법') : '사용법';
    fr.src = 'help.html?embed=1' + (only ? '&only=' + v : '') + '#' + v;
    requestAnimationFrame(thumb);
  }
  window.Help = {
    open: function (v, opt) {
      if (!dlg) build();
      only = !!(opt && opt.only); seg.hidden = only;
      try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
      pick(v || 'teacher');
    }
  };
})();

(function () {
  var side = document.getElementById('side');
  document.getElementById('menu').onclick = function () { side.classList.toggle('open'); };
  side.addEventListener('click', function (e) { if (e.target.tagName === 'A') side.classList.remove('open'); });
  // 目錄標出目前讀到哪一節
  var links = {}, cur = null;
  side.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var heads = [].slice.call(document.querySelectorAll('.body h1[id]')), busy = false;
  function mark() {
    busy = false;
    var lo = 0, hi = heads.length - 1, at = -1;
    while (lo <= hi) { var m = (lo + hi) >> 1; if (heads[m].getBoundingClientRect().top < 90) { at = m; lo = m + 1; } else hi = m - 1; }
    var a = at >= 0 ? links[heads[at].id] : null;
    if (a === cur) return;
    if (cur) cur.classList.remove('on');
    cur = a;
    if (a) { a.classList.add('on'); var t = a.offsetTop; if (t < side.scrollTop + 40 || t > side.scrollTop + side.clientHeight - 60) side.scrollTop = t - side.clientHeight / 2; }
  }
  addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
})();

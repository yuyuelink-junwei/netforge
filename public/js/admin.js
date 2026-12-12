(function () {
  'use strict';

  var burger = document.getElementById('burger');
  var side = document.getElementById('side');
  if (burger && side) {
    burger.addEventListener('click', function () {
      side.classList.toggle('open');
    });
    document.addEventListener('click', function (e) {
      if (side.classList.contains('open') && !side.contains(e.target) && e.target !== burger) {
        side.classList.remove('open');
      }
    });
  }

  function toast(text) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#16202f;color:#fff;padding:10px 18px;border-radius:10px;font-size:.85rem;z-index:99;box-shadow:0 16px 40px rgba(0,0,0,.3);opacity:0;transition:opacity .2s';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.opacity = '0'; }, 1600);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var text = btn.getAttribute('data-copy') || '';
    var done = function () { toast('已复制'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text, done); });
    } else {
      fallback(text, done);
    }
  });

  function fallback(text, done) {
    var i = document.createElement('input');
    i.value = text;
    document.body.appendChild(i);
    i.select();
    try { document.execCommand('copy'); done(); } catch (err) { toast('复制失败'); }
    document.body.removeChild(i);
  }
})();

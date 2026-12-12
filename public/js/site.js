(function () {
  'use strict';

  // 移动菜单
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 复制按钮
  function toast(text) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (!btn) return;
    var text = btn.getAttribute('data-copy') || '';
    var done = function () { toast('已复制到剪贴板'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        var i = document.createElement('input');
        i.value = text; document.body.appendChild(i); i.select();
        try { document.execCommand('copy'); done(); } catch (err) { toast('复制失败，请手动选择'); }
        document.body.removeChild(i);
      });
    } else {
      var i = document.createElement('input');
      i.value = text; document.body.appendChild(i); i.select();
      try { document.execCommand('copy'); done(); } catch (err) { toast('复制失败，请手动选择'); }
      document.body.removeChild(i);
    }
  });

  // 工单页：把 token 保留在表单里（防止某些浏览器丢失 query）
  var form = document.querySelector('form[action*="/reply"]');
  if (form && !form.querySelector('input[name="t"]')) {
    var q = new URLSearchParams(location.search).get('t');
    if (q) {
      var hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = 't'; hidden.value = q;
      form.appendChild(hidden);
    }
  }
})();

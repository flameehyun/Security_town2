/* 화면 도우미: 안전한 DOM 만들기, 그림, 토스트.
 * 사용자 입력(용어·설명·태그)은 반드시 h()의 문자열 자식으로 넣는다.
 * h()는 문자열을 textContent(텍스트 노드)로만 넣기 때문에 XSS가 생기지 않는다. */
(function () {
  'use strict';

  // h('div', { class: 'card', onclick: fn }, '텍스트', childNode, [더 많은 자식])
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  function append(el, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(el, c); }); return; }
    if (child instanceof Node) { el.appendChild(child); return; }
    el.appendChild(document.createTextNode(String(child)));   // 문자열은 항상 텍스트로
  }

  /* ---------- 그림 (코드에 고정된 SVG만 사용, 사용자 입력은 들어가지 않음) ---------- */
  var ART = {
    wall:
      '<svg viewBox="0 0 64 56"><g fill="#D98E5B" stroke="#9C5A33" stroke-width="2">' +
      '<path d="M6 12h10v6h8v-6h10v6h8v-6h10v6h6v34H6z"/></g>' +
      '<g stroke="#9C5A33" stroke-width="2"><path d="M6 27h52M6 37h52M6 47h52M22 18v9M40 18v9M14 27v10M31 27v10M48 27v10M22 37v10M40 37v10"/></g></svg>',
    crack:
      '<svg viewBox="0 0 64 56"><path d="M33 14l-5 10 7 6-6 9 5 9" fill="none" stroke="#F2994A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    port:
      '<svg viewBox="0 0 64 56"><rect x="22" y="8" width="20" height="16" rx="1" fill="#5BA845" stroke="#3D7A2C" stroke-width="2"/>' +
      '<rect x="6" y="24" width="24" height="18" rx="1" fill="#4A7BD0" stroke="#2F5698" stroke-width="2"/>' +
      '<rect x="32" y="24" width="24" height="18" rx="1" fill="#F2994A" stroke="#B9692A" stroke-width="2"/>' +
      '<path d="M28 12v8M32 12v8M36 12v8M12 28v10M18 28v10M24 28v10M38 28v10M44 28v10M50 28v10" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>' +
      '<rect x="4" y="44" width="56" height="4" rx="2" fill="#7FB3E6"/></svg>',
    server:
      '<svg viewBox="0 0 64 56"><rect x="16" y="2" width="32" height="52" rx="5" fill="#3E4A3D" stroke="#2A3329" stroke-width="2"/>' +
      '<g fill="#2A3329"><rect x="21" y="9" width="22" height="10" rx="2"/><rect x="21" y="23" width="22" height="10" rx="2"/><rect x="21" y="37" width="22" height="10" rx="2"/></g>' +
      '<g fill="#8BD36E"><circle cx="38" cy="14" r="2"/><circle cx="38" cy="28" r="2"/><circle cx="38" cy="42" r="2"/></g>' +
      '<g stroke="#6C7A6A" stroke-width="2"><path d="M25 14h8M25 28h8M25 42h8"/></g></svg>',
    tree:
      '<svg viewBox="0 0 44 56"><rect x="19" y="32" width="6" height="20" fill="#8A5A3B"/><circle cx="22" cy="22" r="16" fill="#4E9A3A"/><circle cx="16" cy="16" r="6" fill="#62B04B"/></svg>',
    lock:
      '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    flame:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#E07B39" stroke-width="2" stroke-linejoin="round"><path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-3 1-6 1-9z"/></svg>',
    shield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#5BA845" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12 4 4 8-8"/></svg>',
    timer:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#3D7A2C" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>',
    brick:
      '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="8" width="18" height="9" rx="2" fill="#E9A77B" stroke="#fff" stroke-width="1.5"/></svg>',
    shieldBig:
      '<svg viewBox="0 0 120 120"><path d="M60 14 22 28v28c0 26 17 42 38 50 21-8 38-24 38-50V28z" fill="#5BA845"/>' +
      '<path d="M60 26 32 36v20c0 19 12 31 28 38 16-7 28-19 28-38V36z" fill="#7CC35F"/>' +
      '<path d="m44 60 11 11 22-22" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g fill="#F6E27A"><path d="m16 26 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="m100 22 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="m96 88 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>',
    shieldSmall:
      '<svg viewBox="0 0 48 52"><path d="M24 2 4 9v14c0 13 9 22 20 27 11-5 20-14 20-27V9z" fill="#5BA845"/>' +
      '<path d="m14 26 7 7 13-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warnSmall:
      '<svg viewBox="0 0 48 52"><circle cx="24" cy="26" r="22" fill="#F2994A"/><path d="M24 14v15" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="37" r="3" fill="#fff"/></svg>',
    hackers:
      '<svg viewBox="0 0 140 110"><g fill="#0D1117" stroke="#5D6B7A" stroke-width="2">' +
      '<path d="M20 108V60a22 22 0 0 1 44 0v48z"/><path d="M70 108V48a26 26 0 0 1 52 0v60z"/></g>' +
      '<g fill="#2B3644"><ellipse cx="42" cy="64" rx="12" ry="8"/><ellipse cx="96" cy="56" rx="14" ry="9"/></g>' +
      '<g fill="#F2994A"><circle cx="38" cy="64" r="2.5"/><circle cx="46" cy="64" r="2.5"/><circle cx="91" cy="56" r="3"/><circle cx="101" cy="56" r="3"/></g></svg>'
  };

  function art(name, cls) {
    var tpl = document.createElement('template');
    tpl.innerHTML = ART[name];   // 고정 문자열만 들어간다
    var node = tpl.content.firstChild;
    if (cls) node.setAttribute('class', cls);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  var toastTimer = null;
  function toast(message) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var t = h('div', { class: 'toast', role: 'status' }, message);
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 2200);
  }

  window.UI = { h: h, art: art, toast: toast };
})();

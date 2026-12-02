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
    tower:
      '<svg viewBox="0 0 64 56"><path d="M24 54 27 18h10l3 36z" fill="#E9E1D0" stroke="#8C8270" stroke-width="2"/>' +
      '<rect x="20" y="8" width="24" height="12" rx="2" fill="#4A7BD0" stroke="#2F5698" stroke-width="2"/>' +
      '<path d="M26 12h12" stroke="#BFE0FF" stroke-width="2"/><path d="M32 8V2" stroke="#8C8270" stroke-width="2"/><circle cx="32" cy="2" r="2" fill="#F2994A"/>' +
      '<path d="M32 28l-6 2.5v4c0 3 2.6 5.4 6 6.5 3.4-1.1 6-3.5 6-6.5v-4z" fill="#5BA845"/><path d="m29 34 2 2 4-4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lab:
      '<svg viewBox="0 0 64 56"><path d="M8 24 32 8l24 16" fill="#C96F4A" stroke="#8E4A2E" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="12" y="24" width="40" height="28" fill="#F3E3C3" stroke="#B49A6E" stroke-width="2"/>' +
      '<rect x="18" y="30" width="10" height="9" fill="#9FD3F0" stroke="#5E8FB0" stroke-width="1.5"/><rect x="36" y="30" width="10" height="9" fill="#9FD3F0" stroke="#5E8FB0" stroke-width="1.5"/>' +
      '<rect x="27" y="41" width="10" height="11" fill="#8A5A3B"/><circle cx="32" cy="18" r="3" fill="#F6E27A"/></svg>',
    // 오른쪽 마을 풍경용: 작은 집, 도시 건물
    house:
      '<svg viewBox="0 0 64 56"><path d="M6 28 32 8l26 20" fill="#C96F4A" stroke="#8E4A2E" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="12" y="27" width="40" height="26" fill="#FFF3DF" stroke="#B49A6E" stroke-width="2"/>' +
      '<rect x="18" y="33" width="9" height="8" fill="#9FD3F0"/><rect x="37" y="36" width="9" height="17" fill="#8A5A3B"/>' +
      '<rect x="42" y="12" width="6" height="10" fill="#8E4A2E"/></svg>',
    apartment:
      '<svg viewBox="0 0 48 72"><rect x="6" y="6" width="36" height="64" rx="2" fill="#A9B8C8" stroke="#6F7F90" stroke-width="2"/>' +
      '<g fill="#FFF3B0"><rect x="12" y="13" width="8" height="7"/><rect x="28" y="13" width="8" height="7"/><rect x="12" y="27" width="8" height="7"/>' +
      '<rect x="28" y="27" width="8" height="7"/><rect x="12" y="41" width="8" height="7"/><rect x="28" y="41" width="8" height="7"/></g>' +
      '<rect x="19" y="56" width="10" height="14" fill="#5E6B7A"/></svg>',
    // 지킴이 뒤 기초 마을: 겹친 산 + 언덕 + 밭 고랑
    mountains:
      '<svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMax meet">' +
      '<path d="M0 150 70 52l46 54 44-70 70 96 40-46 90 64v20H0z" fill="#7FA88F"/>' +
      '<path d="M160 36l-14 20 10-4 8 8 6-10 8 6z" fill="#E8F0EA"/>' +
      '<path d="M0 160c40-34 90-44 140-30s90 4 130-14 70-6 90 10v44H0z" fill="#8DC36E"/>' +
      '<path d="M0 170c60-26 120-30 180-18s130 4 180-6v24H0z" fill="#79B65C"/>' +
      '<g stroke="#6AA44F" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M40 160l60-12M60 166l64-12M250 160l60-10M270 166l58-10"/></g>' +
      '</svg>',
    // 시큐어 시티: 돌 성벽 + 탑 + 앞쪽의 큰 방패
    fortress:
      '<svg viewBox="0 0 48 48"><path d="M4 44V22h5v-4h5v4h5v-4h4v26zM25 44V18h4v-4h5v4h4v-4h5v30z" fill="#8E97A3" stroke="#4C5562" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M18 44V10l6-6 6 6v34z" fill="#A9B2BD" stroke="#4C5562" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M24 1v4" stroke="#4C5562" stroke-width="2"/><path d="M24 1h6l-2 2 2 2h-6" fill="#F2994A"/>' +
      '<path d="M24 22l-11 4v8c0 7 5 11 11 13 6-2 11-6 11-13v-8z" fill="#5BA845" stroke="#2F6B22" stroke-width="2"/>' +
      '<path d="m18.5 33.5 4 4 7.5-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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
    gear:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/>' +
      '<path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    scene:
      '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">' +
      '<rect width="320" height="180" fill="#DFF1F7"/>' +
      '<circle cx="270" cy="38" r="20" fill="#F6E27A"/>' +
      '<g fill="#fff"><ellipse cx="70" cy="34" rx="26" ry="9"/><ellipse cx="88" cy="28" rx="16" ry="9"/><ellipse cx="200" cy="52" rx="20" ry="7"/></g>' +
      '<path d="M0 118q80-36 160-10t160-14V180H0z" fill="#9FD27E"/>' +
      '<path d="M0 138q90-22 170-4t150-8V180H0z" fill="#7FC160"/>' +
      '<g transform="translate(38 70) scale(.9)"><path d="M6 12h10v6h8v-6h10v6h8v-6h10v6h6v34H6z" fill="#D98E5B" stroke="#9C5A33" stroke-width="2"/>' +
      '<path d="M6 27h52M6 37h52M22 18v9M40 18v9M14 27v10M31 27v10M48 27v10M22 37v15M40 37v15" stroke="#9C5A33" stroke-width="2"/></g>' +
      '<g transform="translate(128 74) scale(.85)"><rect x="22" y="8" width="20" height="16" fill="#5BA845" stroke="#3D7A2C" stroke-width="2"/>' +
      '<rect x="6" y="24" width="24" height="18" fill="#4A7BD0" stroke="#2F5698" stroke-width="2"/><rect x="32" y="24" width="24" height="18" fill="#F2994A" stroke="#B9692A" stroke-width="2"/></g>' +
      '<g transform="translate(214 58) scale(.85)"><rect x="16" y="2" width="32" height="52" rx="5" fill="#3E4A3D" stroke="#2A3329" stroke-width="2"/>' +
      '<g fill="#2A3329"><rect x="21" y="9" width="22" height="10" rx="2"/><rect x="21" y="23" width="22" height="10" rx="2"/><rect x="21" y="37" width="22" height="10" rx="2"/></g>' +
      '<g fill="#8BD36E"><circle cx="38" cy="14" r="2"/><circle cx="38" cy="28" r="2"/><circle cx="38" cy="42" r="2"/></g></g>' +
      '<g><rect x="280" y="84" width="5" height="22" fill="#8A5A3B"/><circle cx="282" cy="78" r="14" fill="#4E9A3A"/>' +
      '<rect x="12" y="92" width="4" height="18" fill="#8A5A3B"/><circle cx="14" cy="86" r="11" fill="#4E9A3A"/></g>' +
      '</svg>',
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

  /* ---------- 지킴이 캐릭터 (기분: happy | sad) ---------- */
  var CHARACTERS = [
    { key: 'guard', name: '동글 방범대원', desc: '방패 배지 모자를 쓴 동네 지킴이' },
    { key: 'cat', name: '고양이 보안관', desc: '수상한 낌새를 먼저 알아채요' },
    { key: 'lock', name: '자물쇠 잠금이', desc: '마을 문단속 담당' }
  ];

  function face(cx, cy, mood) {
    var mouth = mood === 'sad'
      ? '<path d="M' + (cx - 7) + ' ' + (cy + 12) + 'q7 -6 14 0" fill="none" stroke="#2F3B2A" stroke-width="3" stroke-linecap="round"/>'
      : '<path d="M' + (cx - 7) + ' ' + (cy + 8) + 'q7 7 14 0" fill="none" stroke="#2F3B2A" stroke-width="3" stroke-linecap="round"/>';
    var tear = mood === 'sad' ? '<path d="M' + (cx + 18) + ' ' + (cy + 4) + 'q-4 7 0 9q4 -2 0 -9z" fill="#7FB3E6"/>' : '';
    return '<circle cx="' + (cx - 11) + '" cy="' + cy + '" r="5.5" fill="#2F3B2A"/><circle cx="' + (cx + 11) + '" cy="' + cy + '" r="5.5" fill="#2F3B2A"/>' +
      '<circle cx="' + (cx - 9.5) + '" cy="' + (cy - 2) + '" r="2" fill="#fff"/><circle cx="' + (cx + 12.5) + '" cy="' + (cy - 2) + '" r="2" fill="#fff"/>' +
      '<ellipse cx="' + (cx - 20) + '" cy="' + (cy + 8) + '" rx="6" ry="3.5" fill="#E8A58A"/><ellipse cx="' + (cx + 20) + '" cy="' + (cy + 8) + '" rx="6" ry="3.5" fill="#E8A58A"/>' +
      mouth + tear;
  }

  function characterSvg(key, mood) {
    var shadow = '<ellipse cx="60" cy="112" rx="34" ry="5" fill="#000" fill-opacity=".12"/>';
    if (key === 'cat') {
      return '<svg viewBox="0 0 120 120">' + shadow +
        '<path d="M98 96q16-4 10-22" fill="none" stroke="#EFA45E" stroke-width="9" stroke-linecap="round"/>' +
        '<ellipse cx="60" cy="90" rx="30" ry="22" fill="#F2B06B"/>' +
        '<path d="M26 44 30 6l26 26zM94 44 90 6 64 32z" fill="#F2B06B"/><path d="M32 34l2-18 12 12zM88 34l-2-18-12 12z" fill="#EF9A9A"/>' +
        '<ellipse cx="60" cy="52" rx="36" ry="32" fill="#F2B06B"/>' +
        '<path d="M50 26q10-5 20 0M48 32q12-5 24 0" fill="none" stroke="#D9824A" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="60" cy="64" rx="15" ry="11" fill="#FFF3DF"/><path d="M57 59h6l-3 4z" fill="#E57373"/>' +
        '<path d="M22 58h14M22 66l14-3M98 58H84M98 66l-14-3" stroke="#D9824A" stroke-width="2.5" stroke-linecap="round"/>' +
        face(60, 50, mood) +
        '<path d="M60 82l-11 4v7c0 6 5 10 11 13 6-3 11-7 11-13v-7z" fill="#5BA845"/><path d="m54 93 4 4 8-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<ellipse cx="46" cy="110" rx="10" ry="5" fill="#FFF3DF"/><ellipse cx="74" cy="110" rx="10" ry="5" fill="#FFF3DF"/></svg>';
    }
    if (key === 'lock') {
      return '<svg viewBox="0 0 120 120">' + shadow +
        '<path d="M36 52V36a24 24 0 0 1 48 0v16" fill="none" stroke="#B4C0CA" stroke-width="12"/>' +
        '<path d="M42 30a18 18 0 0 1 12-10" fill="none" stroke="#E3E9EE" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="44" cy="108" rx="11" ry="6" fill="#4E9A3A"/><ellipse cx="76" cy="108" rx="11" ry="6" fill="#4E9A3A"/>' +
        '<rect x="20" y="48" width="80" height="60" rx="18" fill="#7BC35A"/>' +
        '<ellipse cx="38" cy="56" rx="10" ry="4" fill="#fff" fill-opacity=".35"/>' +
        face(60, 70, mood) +
        '<circle cx="60" cy="94" r="4" fill="#3D7A2C"/><path d="M58 96h4l1.5 8h-7z" fill="#3D7A2C"/></svg>';
    }
    // guard: 동글 방범대원
    return '<svg viewBox="0 0 120 120">' + shadow +
      '<ellipse cx="18" cy="72" rx="8" ry="12" fill="#6AB54C"/><ellipse cx="102" cy="72" rx="8" ry="12" fill="#6AB54C"/>' +
      '<ellipse cx="44" cy="108" rx="12" ry="6" fill="#4E9A3A"/><ellipse cx="76" cy="108" rx="12" ry="6" fill="#4E9A3A"/>' +
      '<circle cx="60" cy="68" r="42" fill="#7BC35A"/><ellipse cx="60" cy="84" rx="26" ry="22" fill="#B8E39E"/>' +
      '<path d="M22 40q38-38 76 0z" fill="#2E4A6E"/><path d="M14 42h92q-2 7-10 7H24q-8 0-10-7z" fill="#22385A"/>' +
      '<path d="M60 12l-9 4v7c0 5 4 9 9 11 5-2 9-6 9-11v-7z" fill="#F2C14E"/>' +
      face(60, 62, mood) + '</svg>';
  }

  function character(key, mood, cls) {
    var tpl = document.createElement('template');
    tpl.innerHTML = characterSvg(key, mood || 'happy');   // 고정 문자열만 조합한다
    var node = tpl.content.firstChild;
    if (cls) node.setAttribute('class', cls);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  function characterInfo(key) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].key === key) return CHARACTERS[i];
    return CHARACTERS[0];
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

  window.UI = { h: h, art: art, toast: toast, CHARACTERS: CHARACTERS, character: character, characterInfo: characterInfo };
})();

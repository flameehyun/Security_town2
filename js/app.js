/* 시큐어 타운 앱: 화면 전환과 각 화면(마을 / 노트 / 점검 / 결과 / 습격). */
(function () {
  'use strict';

  var h = UI.h, art = UI.art;
  var screen = document.getElementById('screen');
  var tabs = document.querySelectorAll('.tab');

  var state = {
    tab: 'title',      // 앱을 열면 항상 게임 타이틀 화면부터
    onboardChar: 'guard',
    onboardName: '',
    noteSubject: null, // 노트에서 고른 분야 (없으면 첫 분야)
    manageSubjects: false,
    showAllNotes: false,
    session: null,     // 진행 중인 점검
    result: null       // 방금 끝난 점검 결과
  };
  var timer = null;
  var SCORE = { correct: 2, patchBonus: 3, wrong: -3 };   // 보안 점수(방패) 변화량
  var STAGE_EMOJI = ['🌾', '🏘️', '🏢', '🌇', null];     // 시골 마을 · 읍내 · 신도시 · 스마트 시티 · 시큐어 시티(전용 그림)

  function streakMessage(s) {
    return '연속 공부 ' + s.streak + '일! ' + (s.streak % 30 === 0 ? '한 달' : '일주일') + ' 개근 보너스 방패 +' + s.bonus;
  }

  // 단계 아이콘: 1~4단계는 이모티콘, 시큐어 시티는 방패와 성채를 합친 전용 그림
  function stageIcon(step, cls) {
    var emoji = STAGE_EMOJI[step - 1];
    return h('span', { class: cls, 'aria-hidden': 'true' }, emoji || art('fortress', 'fortress-icon'));
  }
  var RAID_TIPS = [
    '습격 문제는 직접 입력이에요. 용어는 철자까지 정확히 외워 두세요.',
    '금 간 건물은 습격 때 점거당할 수 있어요. 습격 전에 복습으로 취약점부터 패치하세요.',
    '피싱 단은 사칭과 속임수를 노려요. 수상한 링크는 누르기 전에 주소부터 확인!',
    '랜섬웨어 단은 백업 없는 마을을 노려요. 중요한 데이터는 따로 백업해 두는 습관을 들여요.',
    '매일 조금씩 쓴 노트가 가장 튼튼한 방어벽이에요. 연속 공부일(불)을 지켜 보세요.'
  ];

  /* ---------- 공통 ---------- */
  function go(tab) {
    if (tab !== 'raid') state.raidResult = null;   // 다른 화면으로 가면 습격 결과는 닫는다
    state.showStages = false;                      // 단계 안내는 마을에 들어올 때마다 접힌 채로
    state.tab = tab;
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    clearInterval(timer);
    screen.textContent = '';
    document.body.classList.toggle('raid-mode', state.tab === 'raid');
    document.body.classList.toggle('no-tabs', state.tab === 'title' || state.tab === 'onboard' || state.tab === 'about');
    var activeTab = state.tab === 'result' ? 'check' : state.tab;
    // 습격이 와 있으면 습격 탭에 주황 점
    var raidTab = document.querySelector('.tab[data-tab="raid"]');
    raidTab.classList.toggle('alert', raidStatus(Store.loadTown(), Store.loadCards()).ready);
    tabs.forEach(function (t) {
      var on = t.dataset.tab === activeTab;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    var view = { title: renderTitle, onboard: renderOnboard, about: renderAbout, town: renderTown, note: renderNote, check: renderCheck, result: renderResult, raid: renderRaid }[state.tab];
    screen.appendChild(view());
  }

  function header(eyebrow, title, right) {
    return h('header', { class: 'head' },
      h('div', null, h('p', { class: 'eyebrow' }, eyebrow), h('h1', { class: 'title' }, title)),
      right || null);
  }

  function starsEl(n) {
    var wrap = h('span', { class: 'stars', 'aria-label': '숙련도 별 ' + n + '개' });
    for (var i = 0; i < 3; i++) wrap.appendChild(h('span', { class: i < n ? '' : 'off' }, '★'));
    return wrap;
  }

  function todayCards(cards) {
    var t = Store.today();
    return cards.filter(function (c) { return c.createdAt.slice(0, 10) === t; });
  }

  // 받침에 따라 조사를 고른다 (방범대원과 / 잠금이와, 방범대원이 / 잠금이가)
  function josa(word, withFinal, withoutFinal) {
    var code = word.charCodeAt(word.length - 1) - 0xAC00;
    var hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
    return word + (hasFinal ? withFinal : withoutFinal);
  }
  function withJosa(word) { return josa(word, '과', '와'); }

  /* ---------- 타이틀 (게임 메인 화면) ---------- */
  function renderTitle() {
    var town = Store.loadTown();
    var started = !!town.character;
    var scene = h('div', { class: 'title-scene' }, art('scene', 'scene-bg'),
      h('div', { class: 'scene-chars' },
        UI.CHARACTERS.map(function (c) { return UI.character(c.key, 'happy', 'scene-char'); })));

    var frag = document.createDocumentFragment();
    frag.appendChild(h('section', { class: 'title-screen' },
      h('p', { class: 'eyebrow' }, '보안·IT 공부 마을 키우기'),
      h('h1', { class: 'logo' }, '시큐어 타운'),
      h('p', { class: 'tagline' }, '공부한 만큼 마을이 자라고, 복습한 만큼 단단해져요'),
      scene,
      started
        ? h('div', { class: 'title-actions' },
            h('button', { class: 'btn lemon big', type: 'button', onclick: function () { go('town'); } }, '이어하기'),
            h('p', { class: 'title-sub' }, townTitle(town) + ' · ' + Town.stage(town).name + ' · 연속 ' + town.streak + '일'))
        : h('div', { class: 'title-actions' },
            h('button', { class: 'btn lemon big', type: 'button', onclick: function () { state.editing = false; go('onboard'); } }, '시작하기'),
            h('p', { class: 'title-sub' }, '지킴이와 함께 첫 마을을 만들어요'))));
    frag.appendChild(h('button', { class: 'help-btn', type: 'button', onclick: openAbout }, h('span', { 'aria-hidden': 'true' }, '?'), '게임 설명'));
    return frag;
  }

  // 마을 이름은 '<이름>의 시큐어 타운'으로 고정한다. 사용자는 이름(닉네임)만 정한다.
  var TOWN_SUFFIX = '의 시큐어 타운';
  var OWNER_MAX = 10;
  function ownerOf(town) {
    if (town.owner) return town.owner;
    // 예전 버전에서 마을 이름 전체를 저장한 경우 '~의 시큐어 타운'을 떼어 낸다
    return (town.name || '').replace(/의?\s*시큐어\s*타운$/, '').trim().slice(0, OWNER_MAX);
  }
  function townTitle(town) {
    var owner = ownerOf(town);
    return owner ? owner + TOWN_SUFFIX : '나의 시큐어 타운';
  }

  /* ---------- 게임 설명 (개발 계기 + 사용 설명서) ---------- */
  function openAbout() {
    state.aboutFrom = state.tab;
    go('about');
  }

  function renderAbout() {
    var frag = document.createDocumentFragment();
    frag.appendChild(h('button', { class: 'back-btn', type: 'button', onclick: function () { go(state.aboutFrom || 'title'); } }, '← 돌아가기'));
    frag.appendChild(header('게임 설명', '시큐어 타운 사용 설명서'));

    frag.appendChild(h('section', { class: 'card about' },
      h('h2', null, '왜 만들었나요'),
      h('p', null, '부트캠프에서 보안·IT를 배우며 매일 필기를 정리했지만, 정리한 노트를 다시 펴 보는 날은 거의 없었어요. 정리와 복습이 따로 놀면 복습은 자꾸 미뤄지더라고요.'),
      h('p', null, '그래서 오늘 정리한 개념이 바로 퀴즈가 되고, 공부한 만큼 마을이 자라는 게임을 만들었어요. 남이 만든 문제집이 아니라 내가 쓴 노트가 문제가 되니까, 공부할수록 게임도 함께 커져요.'),
      h('p', null, '보안 엔지니어를 꿈꾸는 만큼 마을을 지키는 일을 시스템을 지키는 일에 빗댔어요. 틀린 개념은 취약점, 다시 맞히는 복습은 패치예요.')));

    // 첫 카드(왜 만들었나요)만 펼쳐 두고, 나머지는 제목을 눌러야 열린다
    var fold = function (title, cls) {
      var children = Array.prototype.slice.call(arguments, 2);
      return h('details', { class: 'card about fold' + (cls ? ' ' + cls : '') }, h('summary', null, title), children);
    };
    frag.appendChild(fold('이렇게 놀아요', null,
      h('ol', { class: 'steps' },
        h('li', null, h('b', null, '노트 쓰기'), '공부할 분야를 고르고(분야는 직접 추가·수정할 수 있어요) 개념을 "용어 — 설명" 카드로 적어요. 카드 한 장이 벽돌 한 장이 돼요.'),
        h('li', null, h('b', null, '점검하기'), '전체 또는 분야별로 오늘 쓴 카드와 복습할 카드를 풀어요. 같은 분야 카드가 4장 이상이면 4지선다, 그보다 적으면 직접 입력 문제예요.'),
        h('li', null, h('b', null, '마을 보기'), '맞히면 벽돌이 쌓여 건물이 자라요. 틀리면 그 분야 건물에 금(취약점)이 가요.'),
        h('li', null, h('b', null, '다음 날 복습'), '틀린 카드는 다음 날 다시 나와요. 맞히면 패치 완료!'))));

    var rule = function (color, mark, title, text) {
      return h('li', null, h('span', { class: 'ic', style: { background: color }, 'aria-hidden': 'true' }, mark), h('span', null, h('b', null, title), text));
    };
    frag.appendChild(fold('마을 규칙', null,
      h('ul', { class: 'rules' },
        rule('#D98E5B', '▤', '벽돌과 레벨', '건물은 공사 전으로 시작해서 첫 벽돌을 쌓으면 완공(Lv1)돼요. 그 뒤로 벽돌 5장마다 1레벨씩 올라가고, 최고 레벨은 5예요.'),
        rule('#F2994A', '!', '취약점', '틀린 카드가 남아 있는 건물은 패치하기 전까지 레벨업이 멈춰요.'),
        rule('#6B4F3A', '★', '숙련도 별', '맞힐 때마다 별이 하나씩 늘고, 틀리면 0개가 돼요. 별이 많을수록 복습 간격이 3일 · 7일 · 14일로 길어져요.'),
        rule('#D9A93A', '●', '코인', '정답이면 2코인, 5초 안에 맞히면 5코인이에요. 코인은 앞으로 꾸미기에 쓸 수 있게 할 예정이에요.'),
        rule('#F2994A', '☠', '해커 습격', '2분 안에 직접 입력 문제(최대 10개)를 70% 이상 맞히면 방어 성공! 실패하면 금 간 건물 1곳이 점거되고, 그 분야 점검에서 한 문제를 맞히면 되찾아요. 연습 습격은 카드 5장부터 언제든 할 수 있어요.'))));

    // 불(연속 공부일)과 방패(보안 점수)가 오르내리는 방법
    var row = function (what, value, good) {
      return h('tr', null, h('td', null, what), h('td', { class: good ? 'up' : 'down' }, value));
    };
    frag.appendChild(fold('불과 방패 올리기', null,
      h('div', { class: 'stat-head' }, art('flame'), h('b', null, '불 · 연속 공부일')),
      h('table', { class: 'value-table' }, h('tbody', null,
        row('노트를 1장 이상 쓰거나 점검을 끝낸 날', '+1일', true),
        row('같은 날 또 공부 (하루에 한 번만 올라요)', '+0', true),
        row('하루를 건너뛰면', '1일부터 다시', false))),
      h('div', { class: 'stat-head' }, art('shield'), h('b', null, '방패 · 보안 점수 (0~100, 처음 50 = 기본 보안 상태)')),
      h('table', { class: 'value-table' }, h('tbody', null,
        row('점검에서 정답', '+' + SCORE.correct, true),
        row('연속 공부 7일마다 (일주일 개근)', '+' + Store.STREAK_BONUS.week, true),
        row('연속 공부 30일마다 (한 달 개근)', '+' + Store.STREAK_BONUS.month, true),
        row('복습으로 취약점 패치 (틀렸던 카드를 다시 맞힘)', '+' + (SCORE.correct + SCORE.patchBonus), true),
        row('해커 습격 방어 성공 (+ 코인 50, 기념비)', '+' + RAID.winScore, true),
        row('해커 습격 방어 실패', '−' + Math.abs(RAID.loseScore), false),
        row('점검에서 오답', '−' + Math.abs(SCORE.wrong), false))),
      h('p', { class: 'muted' }, '불과 방패가 높을수록 받을 수 있는 보상은 준비 중이에요.')));

    frag.appendChild(fold('알아 두세요', 'beige',
      h('p', null, '기록은 지금 쓰는 기기의 브라우저에만 저장돼요. 다른 기기나 브라우저에서는 이어지지 않고, 브라우저 데이터를 지우면 사라져요.')));
    return frag;
  }

  // 마을 화면의 설정 버튼: 지금 지킴이와 이름을 채운 채로 설정 화면을 연다
  function openSettings() {
    var town = Store.loadTown();
    state.editing = true;
    state.onboardChar = town.character || 'guard';
    state.onboardName = ownerOf(town);
    go('onboard');
  }

  /* ---------- 첫 설정 / 마을 설정: 지킴이 + 마을 이름 ---------- */
  function renderOnboard() {
    var editing = !!state.editing;
    var frag = document.createDocumentFragment();
    frag.appendChild(header(editing ? '마을 설정' : '시작하기', editing ? '지킴이와 이름' : '함께할 지킴이를 골라요'));
    frag.appendChild(h('p', { class: 'lead' }, editing
      ? '바꾸고 저장하면 마을에 바로 반영돼요. 쌓은 건물과 노트는 그대로예요.'
      : '고른 친구가 점검 결과에 맞춰 같이 웃고 울어요. 나중에 바꿀 수 있어요.'));

    var group = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': '지킴이' });
    UI.CHARACTERS.forEach(function (c) {
      var on = c.key === state.onboardChar;
      group.appendChild(h('button', {
        class: 'choice', type: 'button', role: 'radio', 'aria-checked': String(on),
        onclick: function () { state.onboardChar = c.key; render(); }
      }, UI.character(c.key, 'happy', 'choice-art'),
        h('span', null, h('b', null, c.name), h('span', { class: 'muted' }, c.desc))));
    });
    frag.appendChild(group);

    var info = UI.characterInfo(state.onboardChar);
    var name = h('input', { class: 'name-input', id: 'owner-name', maxlength: OWNER_MAX, autocomplete: 'off', placeholder: '예: 블루',
      'aria-describedby': 'owner-suffix', value: state.onboardName,
      oninput: function () { state.onboardName = name.value; } });
    var error = h('p', { class: 'form-error on-dark', role: 'alert' });
    frag.appendChild(h('form', { class: 'onboard-form', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var value = name.value.trim();
      if (!value) { error.textContent = '이름을 적어 주세요.'; name.focus(); return; }
      var town = Store.loadTown();
      town.owner = value.slice(0, OWNER_MAX);
      town.name = townTitle(town);
      town.character = state.onboardChar;
      Store.saveTown(town);
      state.editing = false;
      go('town');
      UI.toast(editing ? '마을 설정을 저장했어요' : '마을이 생겼어요! 첫 노트를 써 볼까요?');
    } },
      h('label', { class: 'field', for: 'owner-name' }, h('span', { class: 'on-dark' }, '이름 (닉네임)'),
        h('span', { class: 'name-group' }, name, h('span', { class: 'name-suffix', id: 'owner-suffix' }, TOWN_SUFFIX))),
      error,
      h('button', { class: 'btn lemon big', type: 'submit' }, editing ? '저장하기' : withJosa(info.name) + ' 마을 만들기')));

    if (editing) {
      frag.appendChild(h('div', { class: 'btn-row' },
        h('button', { class: 'btn outline on-dark-outline', type: 'button', onclick: function () { state.editing = false; go('town'); } }, '취소'),
        h('button', { class: 'btn outline on-dark-outline', type: 'button', onclick: function () { state.editing = false; go('title'); } }, '타이틀 화면으로')));
      frag.appendChild(h('button', { class: 'title-link', type: 'button', style: { display: 'block', margin: '12px auto 0' }, onclick: openAbout }, '게임 설명 보기'));
    }
    return frag;
  }

  /* ---------- 마을 ---------- */
  function renderTown() {
    var town = Store.loadTown();
    var cards = Store.loadCards();
    var before = town.stageReached || 1;
    var stage = Town.stage(town);
    var due = Quiz.dueCards(cards);
    if (stage.step > before) {   // 방금 단계가 올랐다
      Store.saveTown(town);
      setTimeout(function () { UI.toast(stage.name + '(으)로 성장했어요! 건물 자리가 ' + stage.slots + '칸이 됐어요'); }, 0);
    }

    var frag = document.createDocumentFragment();
    // 윗줄: 단계 + 설정 버튼 / 아랫줄: 마을 이름 + 불·방패 (서로 겹치지 않게 줄을 나눈다)
    // 단계 이름 옆 아이콘을 누르면 5단계 안내가 펼쳐진다
    var stageInfo = h('section', { class: 'card stage-info', id: 'stage-info', hidden: !state.showStages },
      h('p', { class: 'stage-lead' }, Town.STAGES.map(function (s) { return s.name; }).join(' → ') + ', ' + Town.STAGES.length + '단계로 자라요.'),
      h('ol', { class: 'stage-list' }, Town.STAGES.map(function (s) {
        var n = s.need;
        var cond = !n ? '시작' : ['레벨 합계 ' + n.level].concat(
          n.raidWins ? ['습격 방어 ' + n.raidWins + '회'] : [], n.streak ? ['연속 공부 ' + n.streak + '일'] : [], n.shield ? ['방패 ' + n.shield] : []).join(' + ');
        return h('li', { class: s.step === stage.step ? 'now' : s.step < stage.step ? 'past' : '' },
          stageIcon(s.step, 'stage-emoji'),
          h('span', null, h('b', null, s.step + '. ' + s.name + (s.step === stage.step ? ' · 지금' : '')), h('span', { class: 'muted' }, cond + ' · 건물 ' + s.slots + '칸')));
      })),
      h('p', { class: 'muted' }, '한 번 오른 단계는 내려가지 않아요.'));
    frag.appendChild(h('div', { class: 'topbar' },
      h('button', { class: 'stage-btn', type: 'button', 'aria-expanded': String(!!state.showStages), 'aria-controls': 'stage-info',
        onclick: function () { state.showStages = !state.showStages; stageInfo.hidden = !state.showStages; this.setAttribute('aria-expanded', String(state.showStages)); } },
        h('span', { class: 'eyebrow' }, stage.step + '단계 · ' + stage.name),
        stageIcon(stage.step, 'stage-emoji-btn'),
        h('span', { class: 'stage-more' }, '단계 보기')),
      h('button', { class: 'settings-btn', type: 'button', 'aria-label': '마을 설정 (이름·지킴이 바꾸기, 타이틀 화면)', title: '마을 설정', onclick: openSettings }, art('gear'))));
    frag.appendChild(stageInfo);
    var buddy = UI.characterInfo(town.character);
    frag.appendChild(h('header', { class: 'head' },
      h('h1', { class: 'title town-title' },
        h('span', { class: 'buddy-badge', title: '내 지킴이 · ' + buddy.name }, UI.character(buddy.key, 'happy')),
        h('span', null, townTitle(town))),
      h('div', { class: 'pills' },
        h('span', { class: 'pill', title: '연속 공부일' }, art('flame'), town.streak + '일'),
        h('span', { class: 'pill', title: '보안 점수' }, art('shield'), String(town.securityScore)))));

    // 다음 단계까지: 레벨 합계 막대 + 그 밖의 조건 칩
    if (stage.next) {
      var lv = stage.checks[0];
      frag.appendChild(h('section', { class: 'card' },
        h('div', { class: 'row' },
          h('strong', null, stage.next + '까지'),
          h('span', { class: 'muted' }, '건물 레벨 합계 ' + lv.have + ' / ' + lv.goal)),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': lv.goal, 'aria-valuenow': lv.have },
          h('span', { style: { width: Math.min(100, lv.have / lv.goal * 100) + '%' } })),
        stage.checks.length > 1 ? h('div', { class: 'goal-chips' }, stage.checks.slice(1).map(function (c) {
          return h('span', { class: 'goal-chip' + (c.done ? ' done' : '') }, (c.done ? '✓ ' : '') + c.label + ' ' + Math.min(c.have, c.goal) + (c.unit || '') + ' / ' + c.goal + (c.unit || ''));
        })) : null));
    } else {
      frag.appendChild(h('section', { class: 'card' },
        h('strong', null, '시큐어 시티 완성!'),
        h('div', { class: 'muted' }, '마을이 끝까지 자랐어요. 칭호 \'시큐어 시티 시장\'을 얻었어요.')));
    }

    // 마을 격자
    var shaken = town.shakenOn === Store.today();   // 오늘 습격에 뚫렸다 → 마을이 흔들리고 금이 간다
    var grid = h('section', { class: 'town stage-' + stage.step + (shaken ? ' shaken' : ''), 'aria-label': stage.name + (shaken ? ', 습격으로 흔들림' : '') });
    var vulnNames = [];
    var built = Town.built(town);
    built.forEach(function (s) {
      var b = Town.building(town, s.name);
      var vuln = Town.vulnerableCards(s.name, cards).length;
      if (vuln) vulnNames.push(s.building);
      var artBox = h('div', { class: 'art', style: { position: 'relative' } }, art(s.art));
      if (vuln) {
        var crack = art('crack');
        crack.style.position = 'absolute';
        crack.style.inset = '0';
        artBox.appendChild(crack);
      }
      var badge = vuln
        ? h('span', { class: 'badge warn', 'aria-label': '취약점 ' + vuln + '개' }, '!')
        : (b.bricks > 0 ? h('span', { class: 'badge good', 'aria-label': '안전' }, art('check')) : null);
      var unbuilt = b.level === 0;
      var occupied = town.occupied === s.name;
      if (occupied) badge = h('span', { class: 'badge occupied', 'aria-label': '해커에게 점거됨' }, '☠');
      grid.appendChild(h('button', {
        class: 'tile' + (vuln || occupied ? ' cracked' : '') + (unbuilt ? ' unbuilt' : ''), type: 'button',
        'aria-label': s.building + ', ' + s.name + (unbuilt ? ' 공사 전' : ' 레벨 ' + b.level) + (vuln ? ', 취약점 있음' : ''),
        onclick: function () { state.noteSubject = s.name; go('note'); }
      }, badge, artBox, h('span', { class: 'name' }, s.building),
        h('span', { class: 'meta' }, s.name + ' · ' + (occupied ? '점거됨' : unbuilt ? '공사 전' : 'Lv' + b.level))));
    });
    // 지금 단계 자리 중 빈 곳 → 분야를 추가하면 지어진다
    for (var e = built.length; e < stage.slots; e++) {
      grid.appendChild(h('button', { class: 'tile locked', type: 'button', onclick: function () { state.manageSubjects = true; go('note'); } },
        h('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), h('span', null, '빈 땅'), h('span', null, '분야를 추가해요')));
    }
    // 다음 단계에서 열리는 자리
    var locked = stage.nextSlots - stage.slots;
    var waiting = Town.subjects().slice(stage.slots);
    for (var l = 0; l < locked; l++) {
      var next = waiting[l];
      grid.appendChild(h('div', { class: 'tile locked' }, art('lock'),
        next ? h('span', null, next.name) : null, h('span', null, stage.next + '에서 열림')));
    }
    frag.appendChild(grid);
    if (waiting.length > locked) {
      frag.appendChild(h('p', { class: 'grid-note' }, '분야 ' + (waiting.length - locked) + '개가 더 기다리고 있어요. 마을이 자라면 지어져요.'));
    }

    // 오늘 할 일
    var vulnCount = cards.filter(function (c) { return c.vulnerable; }).length;
    var todo = h('ul', { class: 'todo' });
    if (shaken) todo.appendChild(h('li', null, h('span', { class: 'dot warn' }), '해커 습격에 뚫려 마을이 흔들렸어요 · 복습으로 다시 다져요'));
    if (town.occupied) todo.appendChild(h('li', null, h('span', { class: 'dot warn' }),
      Town.subjectInfo(town.occupied).building + ' 점거됨 · ' + town.occupied + ' 점검에서 맞히면 되찾아요'));
    if ((town.decorations || []).length) todo.appendChild(h('li', null, h('span', { class: 'dot good' }),
      '방화벽 기념비 ' + town.decorations.length + '개 · 습격을 막아 낸 기록이에요'));
    if (vulnCount) todo.appendChild(h('li', null, h('span', { class: 'dot warn' }), '취약점 패치 ' + vulnCount + '개 · ' + vulnNames.join(', ')));
    todo.appendChild(h('li', null, h('span', { class: 'dot good' }),
      '오늘 노트 ' + todayCards(cards).length + '장 → 점검 ' + due.length + '문제'));
    frag.appendChild(h('section', { class: 'card' },
      h('h2', { class: 'card-title' }, '오늘 할 일'),
      todo,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn outline', type: 'button', onclick: function () { go('note'); } }, '노트 쓰기'),
        h('button', { class: 'btn', type: 'button', disabled: due.length === 0, onclick: function () { startCheck(); } }, '점검 시작'))));
    return frag;
  }

  /* ---------- 노트 작성 ---------- */
  function renderNote() {
    var cards = Store.loadCards();
    var town = Store.loadTown();
    var now = new Date();
    var todays = todayCards(cards);
    var list = Town.subjects();
    if (!list.some(function (s) { return s.name === state.noteSubject; })) state.noteSubject = list[0].name;
    var subject = Town.subjectInfo(state.noteSubject);

    var frag = document.createDocumentFragment();
    frag.appendChild(header((now.getMonth() + 1) + '월 ' + now.getDate() + '일 · 오늘 ' + todays.length + '장째', '노트 작성'));

    var chips = h('div', { class: 'chips', role: 'group', 'aria-label': '분야' });
    list.forEach(function (s) {
      chips.appendChild(h('button', {
        class: 'chip', type: 'button', 'aria-pressed': String(s.name === state.noteSubject),
        onclick: function () { state.noteSubject = s.name; render(); }
      }, s.name));
    });
    chips.appendChild(h('button', {
      class: 'chip chip-edit', type: 'button', 'aria-expanded': String(!!state.manageSubjects),
      onclick: function () { state.manageSubjects = !state.manageSubjects; render(); }
    }, state.manageSubjects ? '분야 편집 닫기' : '＋ 분야 추가 · 편집'));
    frag.appendChild(chips);
    if (state.manageSubjects) frag.appendChild(subjectManager(list, cards));

    var term = h('input', { class: 'input', id: 'term', maxlength: 60, autocomplete: 'off', placeholder: '예: 방화벽' });
    var desc = h('textarea', { class: 'input', id: 'desc', maxlength: 300, placeholder: '예: 네트워크 경계에서 정해진 규칙에 따라 트래픽을 허용하거나 차단하는 장치' });
    var cert = h('input', { class: 'input', id: 'cert', maxlength: 60, autocomplete: 'off', placeholder: '예: 정보보안기사 > 네트워크 보안' });
    var error = h('p', { class: 'form-error', role: 'alert' });

    var form = h('form', { class: 'card', novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      if (!term.value.trim() || !desc.value.trim()) {
        error.textContent = '용어와 설명을 모두 적어 주세요.';
        (term.value.trim() ? desc : term).focus();
        return;
      }
      var all = Store.loadCards();
      var dup = all.some(function (c) {
        return c.subject === state.noteSubject && c.term.trim().toLowerCase() === term.value.trim().toLowerCase();
      });
      if (dup) { error.textContent = '같은 분야에 이미 있는 용어예요.'; term.focus(); return; }

      Store.addCard({ term: term.value, desc: desc.value, certTag: cert.value, subject: state.noteSubject });
      var t = Store.loadTown();
      var up = Town.addBricks(t, state.noteSubject, 1, Store.loadCards());
      var streak = Store.markStudied(t);
      Store.saveTown(t);
      render();
      document.getElementById('term').focus();
      UI.toast(streak ? streakMessage(streak)
        : !up ? '벽돌 +1 · ' + subject.building
        : up.from === 0 ? subject.building + ' 완공!' : subject.building + ' Lv' + up.from + ' → Lv' + up.to + '!');
    } },
      h('label', { class: 'field', for: 'term' }, h('span', null, '용어'), term),
      h('label', { class: 'field', for: 'desc' }, h('span', null, '설명'), desc),
      h('label', { class: 'field', for: 'cert' }, h('span', null, '자격증 태그 (선택)'), cert),
      error,
      h('button', { class: 'btn', type: 'submit' }, art('brick'), '벽돌로 쌓기 +1'));
    frag.appendChild(form);

    // 건물 진행 상황
    var b = Town.building(town, subject.name);
    var p = Town.progress(town, subject.name);
    var open = Town.isBuilt(town, subject.name);
    // 다음 레벨까지 필요한 벽돌 칸 수만큼 그리고, 쌓인 만큼 채운다 (예: 7 / 10)
    var cells = h('div', { class: 'bricks', 'aria-hidden': 'true' });
    for (var i = 0; i < p.need; i++) cells.appendChild(h('i', { class: i < p.have ? 'on' : '' }));
    var vuln = Town.vulnerableCards(subject.name, cards).length;
    var line = !open ? '마을이 자라면 지어져요. 벽돌은 미리 쌓여요 · ' + b.bricks + '장'
      : b.level === 0 ? '공사 전이에요. 첫 벽돌을 쌓으면 완공돼요'
      : p.max ? '최고 레벨이에요 · 벽돌 ' + b.bricks + '장'
      : vuln && p.have >= p.need ? '취약점 ' + vuln + '개를 패치해야 레벨업해요'
      : p.have + ' / ' + p.need + ' · 다음 레벨까지 ' + Math.max(0, p.need - p.have) + '장';
    frag.appendChild(h('section', { class: 'card row', style: { justifyContent: 'flex-start', gap: '14px' } },
      h('div', { class: 'art', style: { width: '56px', height: '50px', flexShrink: 0 } }, art(open ? subject.art : 'lock')),
      h('div', { style: { flex: 1 } },
        h('strong', null, subject.building + '에 벽돌이 쌓여요'),
        cells,
        h('div', { class: 'muted' }, line))));

    // 카드 목록
    var list = state.showAllNotes ? cards.slice().reverse() : todays.slice().reverse();
    frag.appendChild(h('div', { class: 'section-head' },
      h('h2', null, state.showAllNotes ? '전체 카드 ' + cards.length + '장' : '오늘 쓴 카드'),
      h('button', { class: 'link-btn', type: 'button', onclick: function () { state.showAllNotes = !state.showAllNotes; render(); } },
        state.showAllNotes ? '오늘만 보기' : '전체 보기 →')));
    if (!list.length) frag.appendChild(h('p', { class: 'empty' }, '아직 쓴 카드가 없어요. 첫 벽돌을 쌓아 보세요.'));
    list.forEach(function (c) { frag.appendChild(noteItem(c)); });
    return frag;
  }

  // 분야 추가 · 이름 바꾸기 · 지우기
  function subjectManager(list, cards) {
    var msg = h('p', { class: 'form-error', role: 'alert' });
    var done = function (err, ok) {
      if (err) { msg.textContent = err; return; }
      render();
      UI.toast(ok);
    };
    var rows = list.map(function (s) {
      var count = cards.filter(function (c) { return c.subject === s.name; }).length;
      var input = h('input', { class: 'input', value: s.name, maxlength: Town.NAME_MAX, 'aria-label': s.name + ' 분야 이름' });
      return h('form', { class: 'subject-row', onsubmit: function (e) {
        e.preventDefault();
        var from = s.name;
        var err = Town.renameSubject(from, input.value);
        if (!err && state.noteSubject === from) state.noteSubject = input.value.replace(/\s+/g, ' ').trim();
        done(err, '분야 이름을 바꿨어요');
      } },
        input,
        h('span', { class: 'muted count' }, count + '장'),
        h('button', { class: 'mini', type: 'submit' }, '저장'),
        h('button', { class: 'mini danger', type: 'button', 'aria-label': s.name + ' 분야 지우기', onclick: function () {
          if (!window.confirm('"' + s.name + '" 분야를 지울까요?')) return;
          done(Town.deleteSubject(s.name), '분야를 지웠어요');
        } }, '삭제'));
    });
    var add = h('input', { class: 'input', maxlength: Town.NAME_MAX, placeholder: '새 분야 (예: 웹 해킹)', 'aria-label': '새 분야 이름' });
    return h('section', { class: 'card subject-manager' },
      h('h2', { class: 'card-title' }, '내 공부 분야'),
      h('p', { class: 'muted' }, '분야마다 마을에 건물이 하나씩 지어져요. 앞쪽 ' + Town.SLOTS[1] + '개가 먼저 지어지고, 나머지는 마을이 자라면 지어져요.'),
      rows,
      h('form', { class: 'subject-row add', onsubmit: function (e) {
        e.preventDefault();
        var name = add.value.replace(/\s+/g, ' ').trim();
        var err = Town.addSubject(add.value);
        if (!err) state.noteSubject = name;
        done(err, '"' + name + '" 분야를 추가했어요');
      } }, add, h('button', { class: 'mini add-btn', type: 'submit' }, '추가')),
      msg);
  }

  function noteItem(c) {
    var tags = h('div', { class: 'tags' }, h('span', { class: 'tag' }, c.subject));
    if (c.certTag) tags.appendChild(h('span', { class: 'tag' }, c.certTag));
    if (c.vulnerable) tags.appendChild(h('span', { class: 'tag warn' }, '취약점 · 복습 필요'));
    return h('article', { class: 'note-item' },
      h('div', { class: 'body' },
        h('div', { class: 'row' }, h('strong', null, c.term), starsEl(c.stars)),
        h('div', null, c.desc),
        tags),
      h('button', { class: 'del', type: 'button', 'aria-label': c.term + ' 카드 삭제', onclick: function () {
        if (!window.confirm('"' + c.term + '" 카드를 지울까요? 쌓인 벽돌은 그대로 남아요.')) return;
        Store.deleteCard(c.id);
        render();
      } }, '×'));
  }

  /* ---------- 점검 ---------- */
  // subject를 주면 그 분야만 점검한다
  function startCheck(subject) {
    subject = typeof subject === 'string' ? subject : null;
    var questions = Quiz.buildSession(Store.loadCards(), subject);
    if (!questions.length) { UI.toast('오늘 점검할 카드가 없어요'); return; }
    state.session = { subject: subject, questions: questions, index: 0, correct: 0, coins: 0, score: 0, events: [], answered: null, startedAt: Date.now() };
    go('check');
  }

  function renderCheck() {
    var s = state.session;
    var frag = document.createDocumentFragment();
    if (!s) {
      var cards = Store.loadCards();
      var due = Quiz.dueCards(cards);
      frag.appendChild(header('마을 점검', '오늘의 점검'));

      // 위: 전체 점검 (크게)
      frag.appendChild(h('section', { class: 'check-hero' + (due.length ? '' : ' empty') },
        h('div', { class: 'check-count' }, due.length ? String(due.length) : '0', h('small', null, '장')),
        h('h2', null, due.length ? '오늘 점검할 카드가 있어요' : '오늘 점검할 카드가 없어요'),
        h('p', null, due.length
          ? '오늘 쓴 카드와 복습 날짜가 된 카드를 모두 풀어요. 5초 안에 맞히면 코인 보너스!'
          : '노트를 쓰면 바로 점검할 수 있어요. 틀린 카드는 다음 날 다시 나와요.'),
        due.length
          ? h('button', { class: 'btn slim', type: 'button', onclick: function () { startCheck(); } }, '전체 점검 시작')
          : h('button', { class: 'btn slim', type: 'button', onclick: function () { go('note'); } }, '노트 쓰러 가기')));

      // 아래: 분야별 점검 버튼
      frag.appendChild(h('div', { class: 'section-head' }, h('h2', null, '분야별 점검')));
      var grid = h('div', { class: 'subject-grid' });
      Town.subjects().forEach(function (sub) {
        var n = Quiz.dueCards(cards, sub.name).length;
        var vuln = Town.vulnerableCards(sub.name, cards).length;
        grid.appendChild(h('button', {
          class: 'subject-btn', type: 'button', disabled: n === 0,
          'aria-label': sub.name + ' 점검, 오늘 ' + n + '장',
          onclick: function () { startCheck(sub.name); }
        },
          h('span', { class: 'art' }, art(sub.art)),
          h('span', { class: 'subject-text' },
            h('b', null, sub.name),
            h('span', null, n ? '오늘 ' + n + '장' + (vuln ? ' · 패치 ' + vuln : '') : '오늘은 다 했어요'))));
      });
      frag.appendChild(grid);
      return frag;
    }

    var q = s.questions[s.index];
    var total = s.questions.length;
    var pill = h('span', { class: 'pill timer-pill' }, art('timer'), h('span', null, '5초 보너스'));
    frag.appendChild(header(s.subject ? s.subject + ' 점검 중' : '마을 점검 중', '점검 ' + (s.index + 1) + ' / ' + total, pill));
    frag.appendChild(h('div', { class: 'bar', style: { marginTop: '-6px', marginBottom: '16px' } },
      h('span', { style: { width: ((s.index + (s.answered ? 1 : 0)) / total * 100) + '%' } })));

    frag.appendChild(h('section', { class: 'card' },
      h('div', { class: 'qtags' }, h('span', { class: 'tag' }, q.card.subject), h('span', { class: 'tag' }, q.label)),
      h('p', { class: 'question' }, q.type === 'term' ? '"' + q.prompt + '"의 뜻은?' : q.prompt + (q.type === 'meaning' ? ' 이것은?' : ''))));

    if (q.type === 'input') {
      var input = h('input', { class: 'input', id: 'answer', autocomplete: 'off', placeholder: '용어를 입력하세요', disabled: !!s.answered });
      if (s.answered) input.value = s.answered.given;
      frag.appendChild(h('form', { class: 'options', onsubmit: function (e) { e.preventDefault(); if (!s.answered) answer(input.value); } },
        h('label', { class: 'field', for: 'answer', style: { marginBottom: 0 } }, h('span', { style: { color: '#fff' } }, '정답 입력'), input),
        s.answered ? null : h('button', { class: 'btn lemon', type: 'submit' }, '확인')));
    } else {
      var opts = h('div', { class: 'options' });
      q.options.forEach(function (o, i) {
        var cls = 'option';
        if (s.answered) {
          if (o.id === q.answerId) cls += ' correct';
          else if (o.id === s.answered.given) cls += ' wrong';
        }
        opts.appendChild(h('button', { class: cls, type: 'button', disabled: !!s.answered, onclick: function () { answer(o.id); } },
          h('span', null, '①②③④'.charAt(i) + ' ', o.text),
          s.answered && o.id === q.answerId ? h('span', { 'aria-label': '정답' }, '✓') : null));
      });
      frag.appendChild(opts);
    }

    if (s.answered) {
      var a = s.answered;
      frag.appendChild(h('section', { class: 'card feedback' + (a.correct ? '' : ' bad'), role: 'status' },
        art(a.correct ? 'shieldSmall' : 'warnSmall', 'icon'),
        h('div', null,
          h('h3', null, a.correct ? '정답! ' + a.seconds + '초 만에 맞혔어요'
            : q.type === 'term' ? '아쉬워요, 초록색 보기가 정답이에요' : '아쉬워요, 정답은 "' + q.card.term + '"'),
          h('p', null, a.correct
            ? (a.patched ? '취약점 패치! ' : '') + Town.subjectInfo(q.card.subject).building + ' 벽돌 +1 · 코인 +' + a.coins + ' · 방패 +' + a.delta
            : Town.subjectInfo(q.card.subject).building + '에 취약점이 생겼어요. 방패 ' + a.delta + ' · 내일 다시 나와요'))));
      var last = s.index === total - 1;
      frag.appendChild(h('button', { class: 'btn', type: 'button', onclick: last ? finishCheck : nextQuestion }, last ? '결과 보기' : '다음 문제'));
    } else {
      s.startedAt = s.startedAt || Date.now();
      timer = setInterval(function () {
        var left = 5 - Math.floor((Date.now() - s.startedAt) / 1000);
        pill.lastChild.textContent = left > 0 ? left + '초 보너스' : '보너스 끝';
        if (left <= 0) clearInterval(timer);
      }, 250);
    }
    return frag;
  }

  function answer(given) {
    var s = state.session;
    var q = s.questions[s.index];
    var seconds = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
    var correct = Quiz.isCorrect(q, given);
    var coins = 0;

    var ev = Quiz.applyResult(q.card, correct);
    if (ev) s.events.push(ev);
    var patched = !!(ev && ev.type === 'patch');
    // 보안 점수: 정답 +2, 취약점을 패치하면(복습 성공) +3 더, 오답 −3
    var delta = correct ? SCORE.correct + (patched ? SCORE.patchBonus : 0) : SCORE.wrong;
    var town = Store.loadTown();
    if (correct) {
      coins = seconds <= 5 ? 5 : 2;
      s.correct++;
      s.coins += coins;
      var up = Town.addBricks(town, q.card.subject, 1, Store.loadCards());
      if (up) s.events.push(up);
      if (town.occupied === q.card.subject) {   // 습격으로 점거된 건물을 되찾는다
        town.occupied = null;
        s.events.push({ type: 'freed', subject: q.card.subject });
      }
    }
    s.score += delta;
    town.coins += coins;
    town.securityScore = Math.max(0, Math.min(100, town.securityScore + delta));
    Store.saveTown(town);

    s.answered = { given: given, correct: correct, seconds: seconds, coins: coins, patched: patched, delta: delta };
    render();
  }

  function nextQuestion() {
    var s = state.session;
    s.index++;
    s.answered = null;
    s.startedAt = Date.now();
    render();
    window.scrollTo(0, 0);
  }

  function finishCheck() {
    var s = state.session;
    var town = Store.loadTown();
    var streak = Store.markStudied(town);
    Store.saveTown(town);
    var events = mergeEvents(s.events);
    if (streak) events.unshift({ type: 'streak', streak: streak.streak, bonus: streak.bonus });
    state.result = { total: s.questions.length, correct: s.correct, coins: s.coins, score: s.score + (streak ? streak.bonus : 0), events: events };
    state.session = null;
    go('result');
  }

  // 같은 건물의 레벨업은 하나로 합친다 (Lv1 → Lv2, Lv2 → Lv3 ⇒ Lv1 → Lv3)
  function mergeEvents(events) {
    var out = [], ups = {};
    events.forEach(function (e) {
      if (e.type === 'levelup') {
        if (ups[e.subject]) { ups[e.subject].to = e.to; return; }
        ups[e.subject] = { type: 'levelup', subject: e.subject, from: e.from, to: e.to };
        out.push(ups[e.subject]);
      } else out.push(e);
    });
    return out;
  }

  /* ---------- 결과 ---------- */
  function renderResult() {
    var r = state.result;
    if (!r) { state.tab = 'check'; return renderCheck(); }
    var frag = document.createDocumentFragment();
    var town = Store.loadTown();
    var good = r.correct * 2 >= r.total;   // 절반 이상 맞히면 지킴이가 웃는다
    var buddy = UI.characterInfo(town.character);
    frag.appendChild(h('div', { class: 'result-hero' },
      h('div', { class: 'hero-art' }, art('shieldBig', 'hero-shield'), UI.character(buddy.key, good ? 'happy' : 'sad', 'hero-char')),
      h('h1', null, '점검 완료!'),
      h('p', null, r.correct === r.total ? '마을이 빈틈없이 단단해졌어요'
        : good ? '마을이 조금 더 단단해졌어요'
        : josa(buddy.name, '이', '가') + ' 걱정하고 있어요. 내일 복습으로 패치해요')));
    frag.appendChild(h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('b', null, r.correct + '/' + r.total), h('span', null, '맞힌 문제')),
      h('div', { class: 'stat' }, h('b', null, '+' + r.coins), h('span', null, '코인')),
      h('div', { class: 'stat' }, h('b', null, (r.score >= 0 ? '+' : '') + r.score), h('span', null, '보안 점수'))));

    var list = h('ul', { class: 'changes' });
    r.events.forEach(function (e) {
      var name = Town.subjectInfo(e.subject).building;
      if (e.type === 'levelup') list.appendChild(h('li', null, h('span', { class: 'ic up', 'aria-hidden': 'true' }, '↑'),
        h('div', null, h('b', null, e.from === 0 ? name + ' 완공 · Lv' + e.to : name + ' Lv' + e.from + ' → Lv' + e.to), h('span', null, '벽돌을 채웠어요'))));
      if (e.type === 'patch') list.appendChild(h('li', null, h('span', { class: 'ic patch', 'aria-hidden': 'true' }, '✓'),
        h('div', null, h('b', null, '패치 완료 · ' + name), h('span', null, josa(e.term, '을', '를') + ' 다시 맞혔어요'))));
      if (e.type === 'streak') list.appendChild(h('li', null, h('span', { class: 'ic up', 'aria-hidden': 'true' }, art('flame')),
        h('div', null, h('b', null, '연속 공부 ' + e.streak + '일 보너스'), h('span', null, '꾸준히 공부해서 방패 +' + e.bonus))));
      if (e.type === 'freed') list.appendChild(h('li', null, h('span', { class: 'ic patch', 'aria-hidden': 'true' }, '⚑'),
        h('div', null, h('b', null, name + ' 되찾음'), h('span', null, '해커를 몰아냈어요'))));
      if (e.type === 'vuln') list.appendChild(h('li', null, h('span', { class: 'ic warn', 'aria-hidden': 'true' }, '!'),
        h('div', null, h('b', null, '새 취약점 · ' + name), h('span', null, josa(e.term, '을', '를') + ' 틀렸어요. 내일 다시 나와요'))));
    });
    if (!r.events.length) list.appendChild(h('li', null, h('span', { class: 'muted' }, '벽돌이 쌓였어요. 조금만 더 모으면 레벨업!')));
    frag.appendChild(h('section', { class: 'card' }, h('h2', { class: 'card-title' }, '마을 변화'), list));
    frag.appendChild(h('div', { class: 'btn-row' },
      h('button', { class: 'btn outline', type: 'button', style: { color: '#fff', borderColor: '#fff' }, onclick: function () { state.showAllNotes = true; go('note'); } }, '노트 다시 보기'),
      h('button', { class: 'btn', type: 'button', onclick: function () { go('town'); } }, '마을로 가기')));
    return frag;
  }

  /* ---------- 해커 습격 ---------- */
  // 규칙: 읍내부터 7일마다 한 번. 직접 입력 최대 10문제, 2분 안에 70% 이상 막으면 방어 성공.
  // 연습 습격은 언제든 할 수 있고 보상·벌칙이 없다.
  var RAID = { size: 10, pass: 0.7, seconds: 120, minCards: 5, cooldown: 7, winScore: 10, winCoins: 50, loseScore: -10 };
  var GANGS = ['피싱 단', '랜섬웨어 단', '디도스 단', 'SQL 인젝션 단'];

  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }

  function raidStatus(town, cards) {
    var unlocked = Town.stage(town).step >= 2;
    var since = town.lastRaidDate ? daysBetween(town.lastRaidDate, Store.today()) : RAID.cooldown;
    var week = Math.floor(Date.parse(Store.today()) / (7 * 864e5));
    return {
      unlocked: unlocked,
      enoughCards: cards.length >= RAID.minCards,
      ready: unlocked && since >= RAID.cooldown && cards.length >= RAID.minCards,
      daysLeft: Math.max(0, RAID.cooldown - since),
      gang: GANGS[week % GANGS.length]
    };
  }

  // 취약점 카드를 먼저, 나머지는 무작위로 최대 10장
  function raidCards(cards) {
    var shuffled = cards.slice().sort(function () { return Math.random() - 0.5; });
    shuffled.sort(function (a, b) { return (b.vulnerable ? 1 : 0) - (a.vulnerable ? 1 : 0); });
    return shuffled.slice(0, RAID.size);
  }

  function startRaid(practice) {
    var cards = Store.loadCards();
    var status = raidStatus(Store.loadTown(), cards);
    var list = raidCards(cards);
    state.raidResult = null;
    state.raid = {
      practice: practice, gang: status.gang, cards: list, index: 0, blocked: 0,
      need: Math.ceil(list.length * RAID.pass), deadline: Date.now() + RAID.seconds * 1000, feedback: null
    };
    go('raid');
  }

  function renderRaid() {
    if (state.raid) return renderRaidPlay();
    if (state.raidResult) return renderRaidResult();
    var town = Store.loadTown();
    var cards = Store.loadCards();
    var st = raidStatus(town, cards);
    var frag = document.createDocumentFragment();

    if (st.ready) {
      frag.appendChild(header('경고 · 마을 가장자리에 침입자', '해커 습격!'));
      frag.appendChild(h('section', { class: 'raid-lock alert' }, art('hackers'),
        h('h2', null, josa(st.gang, '이', '가') + ' 나타났어요!'),
        h('p', null, RAID.seconds / 60 + '분 안에 직접 입력 문제를 ' + Math.round(RAID.pass * 100) + '% 이상 맞혀 마을을 지키세요.'),
        h('button', { class: 'btn warn', type: 'button', style: { marginTop: '14px' }, onclick: function () { startRaid(false); } }, '방어 시작')));
    } else {
      var title = !st.unlocked ? '읍내가 되면 해커가 찾아와요'
        : !st.enoughCards ? '카드가 ' + RAID.minCards + '장 이상이면 습격이 와요'
        : '다음 습격까지 ' + st.daysLeft + '일';
      var lvCheck = Town.stage(town).checks[0];
      var sub = !st.unlocked ? '건물 레벨 합계 ' + lvCheck.have + ' / ' + lvCheck.goal + ' · 마을을 키워서 방어 준비를 하세요.'
        : '지난 습격을 막아 낸 마을이에요. 그동안 복습으로 방어벽을 다져요.';
      frag.appendChild(header('경고 · 아직은 조용해요', '해커 습격'));
      frag.appendChild(h('section', { class: 'raid-lock' }, art('hackers'),
        h('h2', null, title), h('p', null, sub),
        st.enoughCards
          ? h('button', { class: 'btn outline', type: 'button', style: { marginTop: '14px' }, onclick: function () { startRaid(true); } }, '연습 습격 해 보기 (보상 없음)')
          : h('p', { class: 'muted', style: { marginTop: '10px' } }, '연습 습격은 카드 ' + RAID.minCards + '장부터 할 수 있어요. 지금 ' + cards.length + '장')));
    }

    // 습격 팁: 열 때마다 하나를 무작위로, '다른 팁'으로 넘겨 볼 수 있다
    var tipText = h('p', null, RAID_TIPS[Math.floor(Math.random() * RAID_TIPS.length)]);
    frag.appendChild(h('section', { class: 'raid-tip' },
      h('div', { class: 'row' },
        h('b', null, '습격 대비 팁'),
        h('button', { class: 'tip-next', type: 'button', onclick: function () {
          var i = RAID_TIPS.indexOf(tipText.textContent);
          tipText.textContent = RAID_TIPS[(i + 1) % RAID_TIPS.length];
        } }, '다른 팁 ↻')),
      tipText));
    return frag;
  }

  function renderRaidPlay() {
    var r = state.raid;
    var total = r.cards.length;
    var card = r.cards[r.index];
    var wall = Math.round((1 - (r.index - r.blocked) / total) * 100);   // 놓친 만큼 방어벽이 깎인다
    var clock = h('span', { class: 'raid-clock' }, '');
    var frag = document.createDocumentFragment();

    frag.appendChild(header(r.practice ? '연습 습격 · 보상 없음' : '경고 · 마을 가장자리에 침입자', '해커 습격! ' + r.gang, clock));
    frag.appendChild(h('div', { class: 'row raid-meta' }, h('b', null, '방어벽 내구도'), h('span', null, wall + '%')));
    frag.appendChild(h('div', { class: 'bar brown raid-bar' }, h('span', { style: { width: wall + '%' } })));
    frag.appendChild(h('div', { class: 'row raid-meta muted-dark' },
      h('span', null, '문제 ' + (r.index + 1) + ' / ' + total),
      h('span', null, '막아낸 공격 ' + r.blocked + ' · ' + r.need + '개 이상 성공')));
    frag.appendChild(h('div', { class: 'raid-scene', 'aria-hidden': 'true' },
      h('div', { class: 'art' }, art('wall')), h('div', { class: 'art' }, art('shieldSmall')), h('div', { class: 'art hk' }, art('hackers'))));

    var input = h('input', { class: 'input', id: 'raid-answer', autocomplete: 'off', placeholder: '용어를 입력하세요', disabled: !!r.feedback });
    var fb = r.feedback;
    frag.appendChild(h('section', { class: 'card raid-q' },
      h('div', { class: 'qtags' }, h('span', { class: 'tag' }, '직접 입력 · ' + card.subject)),
      h('p', { class: 'question' }, card.desc),
      h('form', { onsubmit: function (e) { e.preventDefault(); if (!r.feedback) raidAnswer(input.value); } },
        h('label', { class: 'field', for: 'raid-answer', style: { margin: '10px 0' } }, h('span', null, '정답 입력'), input),
        fb ? h('p', { class: 'raid-fb ' + (fb.ok ? 'ok' : 'bad'), role: 'status' }, fb.ok ? '방어 성공!' : '뚫렸어요 · 정답은 "' + card.term + '"')
          : h('button', { class: 'btn warn', type: 'submit' }, '방어!'))));
    if (!r.practice) {
      frag.appendChild(h('p', { class: 'raid-note' }, '성공하면 방패 +' + RAID.winScore + ' · 코인 ' + RAID.winCoins + ' · 방화벽 기념비, 실패하면 금 간 건물 1곳이 점거돼요'));
    }

    var tick = function () {
      var left = Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000));
      clock.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
      if (left <= 0) { clearInterval(timer); finishRaid(); }
    };
    tick();
    timer = setInterval(tick, 250);
    if (!fb) setTimeout(function () { var el = document.getElementById('raid-answer'); if (el) el.focus(); }, 0);
    return frag;
  }

  function raidAnswer(given) {
    var r = state.raid;
    var card = r.cards[r.index];
    var ok = Quiz.isCorrect({ type: 'input', answer: card.term }, given);
    if (ok) r.blocked++;
    r.feedback = { ok: ok };
    render();
    setTimeout(function () {
      if (state.raid !== r) return;
      r.feedback = null;
      r.index++;
      if (r.index >= r.cards.length) finishRaid(); else render();
    }, ok ? 700 : 1400);
  }

  function finishRaid() {
    var r = state.raid;
    if (!r) return;
    var win = r.blocked >= r.need;
    var result = { practice: r.practice, gang: r.gang, win: win, blocked: r.blocked, total: r.cards.length, need: r.need, rewards: [] };
    if (!r.practice) {
      var town = Store.loadTown();
      town.lastRaidDate = Store.today();
      var streak = Store.markStudied(town);
      if (streak) setTimeout(function () { UI.toast(streakMessage(streak)); }, 300);
      if (win) {
        town.securityScore = Math.min(100, town.securityScore + RAID.winScore);
        town.coins += RAID.winCoins;
        town.decorations = (town.decorations || []).concat('monument');
        town.raidWins = (town.raidWins || 0) + 1;   // 신도시 조건(습격 방어 1회)에 쓴다
        result.rewards = ['방패 +' + RAID.winScore, '코인 +' + RAID.winCoins, '방화벽 기념비 장식'];
      } else {
        town.securityScore = Math.max(0, town.securityScore + RAID.loseScore);
        var cards = Store.loadCards();
        var built = Town.built(town).filter(function (s) { return Town.building(town, s.name).level > 0; });
        var cracked = built.filter(function (s) { return Town.vulnerableCards(s.name, cards).length; });
        var target = (cracked.length ? cracked : built)[0];
        if (target) town.occupied = target.name;
        town.shakenOn = Store.today();   // 오늘 하루 마을이 흔들리고 금이 간 모습으로 보인다
        result.rewards = ['방패 ' + RAID.loseScore + ' · 마을이 흔들려 성벽에 금이 갔어요'].concat(target ? [target.building + ' 점거됨 · 그 분야 점검에서 맞히면 되찾아요'] : []);
      }
      Store.saveTown(town);
    }
    state.raid = null;
    state.raidResult = result;
    go('raid');
  }

  function renderRaidResult() {
    var r = state.raidResult;
    var buddy = UI.characterInfo(Store.loadTown().character);
    var frag = document.createDocumentFragment();
    frag.appendChild(h('div', { class: 'result-hero' },
      h('div', { class: 'hero-art' }, art(r.win ? 'shieldBig' : 'hackers', 'hero-shield'), UI.character(buddy.key, r.win ? 'happy' : 'sad', 'hero-char')),
      h('h1', null, r.win ? '방어 성공!' : '방어 실패'),
      h('p', null, (r.win ? josa(r.gang, '을', '를') + ' 막아 냈어요' : r.gang + '에게 뚫렸어요') + (r.practice ? ' · 연습이라 마을은 그대로예요' : ''))));
    frag.appendChild(h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('b', null, r.blocked + '/' + r.total), h('span', null, '막아낸 공격')),
      h('div', { class: 'stat' }, h('b', null, String(r.need)), h('span', null, '성공 기준')),
      h('div', { class: 'stat' }, h('b', null, r.practice ? '연습' : r.win ? '+' + RAID.winScore : String(RAID.loseScore)), h('span', null, '방패'))));
    if (r.rewards.length) {
      frag.appendChild(h('section', { class: 'card' }, h('h2', { class: 'card-title' }, r.win ? '받은 보상' : '마을 피해'),
        h('ul', { class: 'todo' }, r.rewards.map(function (t) { return h('li', null, h('span', { class: 'dot ' + (r.win ? 'good' : 'warn') }), t); }))));
    }
    frag.appendChild(h('div', { class: 'btn-row' },
      h('button', { class: 'btn outline on-dark-outline', type: 'button', onclick: function () { state.raidResult = null; render(); } }, '습격 화면'),
      h('button', { class: 'btn', type: 'button', onclick: function () { state.raidResult = null; go('town'); } }, '마을로 가기')));
    return frag;
  }

  /* ---------- 시작 ---------- */
  tabs.forEach(function (t) {
    // 점검 중에 다른 탭을 눌렀다 돌아와도 state.session이 남아 있어 이어서 풀 수 있다
    t.addEventListener('click', function () { go(t.dataset.tab); });
  });
  render();
})();

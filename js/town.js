/* 마을 규칙: 분야 = 건물, 벽돌 수에 따른 레벨, 취약점, 분야 추가·수정. */
(function () {
  'use strict';

  var BRICKS_PER_LEVEL = 5;   // 벽돌 5장마다 1레벨
  var MAX_LEVEL = 5;
  var TOWN_GOAL = 10;         // 처음 4개 건물의 레벨 합계 10이면 읍내 (모두 Lv0에서 시작)
  var SLOTS = { 1: 4, 2: 6 }; // 단계별 건물 자리 수
  var NAME_MAX = 12;          // 분야 이름 최대 글자 수
  var SUBJECT_MAX = 12;       // 분야 최대 개수

  var DEFAULTS = ['네트워크', '클라우드', '데이터베이스', '정보보안'];
  // 이름이 알려진 분야는 어울리는 건물로, 나머지는 '<분야> 연구소'로 짓는다
  var KNOWN = {
    '네트워크': { building: '방화벽 성벽', art: 'wall' },
    '클라우드': { building: '클라우드 항구', art: 'port' },
    '데이터베이스': { building: '데이터 센터', art: 'server' },
    '정보보안': { building: '보안 관제탑', art: 'tower' },
    '도커': { building: '컨테이너 항구', art: 'port' },
    '리눅스': { building: '서버 농장', art: 'server' }
  };

  function makeSubject(name) {
    var k = KNOWN[name];
    return k ? { name: name, building: k.building, art: k.art, auto: false }
      : { name: name, building: name + ' 연구소', art: 'lab', auto: true };
  }

  // 분야 목록. 처음이면 기본 4개 + 예전 버전 카드에 있던 분야를 이어 붙인다.
  function subjects() {
    var list = Store.loadSubjects();
    if (list && list.length) return list;
    list = DEFAULTS.map(makeSubject);
    var names = {};
    list.forEach(function (s) { names[s.name] = true; });
    var extra = Store.loadCards().map(function (c) { return c.subject; })
      .concat(Object.keys(Store.loadTown().buildings || {}));
    extra.forEach(function (n) {
      if (n && !names[n] && list.length < SUBJECT_MAX) { names[n] = true; list.push(makeSubject(n)); }
    });
    Store.saveSubjects(list);
    return list;
  }

  function subjectInfo(name) {
    var list = subjects();
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    return makeSubject(name);
  }

  function cleanName(name) { return String(name || '').replace(/\s+/g, ' ').trim(); }

  function checkName(name, list, except) {
    if (!name) return '분야 이름을 적어 주세요.';
    if (name.length > NAME_MAX) return '분야 이름은 ' + NAME_MAX + '자까지 쓸 수 있어요.';
    var dup = list.some(function (s) { return s.name !== except && s.name.toLowerCase() === name.toLowerCase(); });
    return dup ? '이미 있는 분야예요.' : null;
  }

  // 성공하면 null, 실패하면 이유를 돌려준다
  function addSubject(raw) {
    var name = cleanName(raw);
    var list = subjects();
    if (list.length >= SUBJECT_MAX) return '분야는 ' + SUBJECT_MAX + '개까지 만들 수 있어요.';
    var err = checkName(name, list);
    if (err) return err;
    list.push(makeSubject(name));
    Store.saveSubjects(list);
    return null;
  }

  function renameSubject(from, raw) {
    var name = cleanName(raw);
    if (name === from) return null;
    var list = subjects();
    var err = checkName(name, list, from);
    if (err) return err;
    list.forEach(function (s) {
      if (s.name !== from) return;
      s.name = name;
      if (s.auto) s.building = name + ' 연구소';   // 자동으로 지은 건물 이름만 따라 바꾼다
    });
    Store.saveSubjects(list);
    Store.renameCardsSubject(from, name);
    var town = Store.loadTown();
    if (town.buildings[from]) { town.buildings[name] = town.buildings[from]; delete town.buildings[from]; }
    Store.saveTown(town);
    return null;
  }

  function deleteSubject(name) {
    var list = subjects();
    if (list.length <= 1) return '분야는 하나 이상 있어야 해요.';
    if (Store.loadCards().some(function (c) { return c.subject === name; })) {
      return '카드가 있는 분야는 지울 수 없어요. 카드를 먼저 지우거나 이름을 바꿔 주세요.';
    }
    Store.saveSubjects(list.filter(function (s) { return s.name !== name; }));
    var town = Store.loadTown();
    delete town.buildings[name];
    Store.saveTown(town);
    return null;
  }

  // 건물은 공사 전(Lv0)으로 시작해서 첫 벽돌을 쌓으면 완공(Lv1)된다
  function building(town, subject) {
    var b = town.buildings[subject];
    if (!b) b = town.buildings[subject] = { bricks: 0, level: 0 };
    if (b.bricks === 0 && b.level === 1) b.level = 0;   // 예전 버전은 벽돌 없이 Lv1로 시작했다
    return b;
  }

  function vulnerableCards(subject, cards) {
    return cards.filter(function (c) { return c.subject === subject && c.vulnerable; });
  }

  function levelForBricks(bricks) {
    if (bricks <= 0) return 0;
    return Math.min(MAX_LEVEL, 1 + Math.floor(bricks / BRICKS_PER_LEVEL));
  }

  // 벽돌을 쌓고, 취약점이 없으면 레벨을 올린다. 레벨이 오르면 이벤트를 돌려준다.
  function addBricks(town, subject, n, cards) {
    var b = building(town, subject);
    b.bricks += n;
    return tryLevelUp(town, subject, cards);
  }

  function tryLevelUp(town, subject, cards) {
    var b = building(town, subject);
    var target = levelForBricks(b.bricks);
    if (target <= b.level) return null;
    if (vulnerableCards(subject, cards).length > 0) return null;   // 패치 전엔 업그레이드 잠김
    var from = b.level;
    b.level = target;
    return { type: 'levelup', subject: subject, from: from, to: target };
  }

  // 다음 레벨까지 진행 상황 (예: 7 / 10)
  function progress(town, subject) {
    var b = building(town, subject);
    if (b.level >= MAX_LEVEL) return { have: b.bricks, need: b.bricks, max: true };
    return { have: b.bricks, need: b.level === 0 ? 1 : b.level * BRICKS_PER_LEVEL, max: false };
  }

  function sumOf(town, list) {
    return list.reduce(function (sum, s) { return sum + building(town, s.name).level; }, 0);
  }

  // 단계는 앞쪽 4개 건물의 레벨 합으로 정한다 (분야를 많이 만들어도 단계가 저절로 오르지 않게)
  function stage(town) {
    var first = subjects().slice(0, SLOTS[1]);
    return sumOf(town, first) >= TOWN_GOAL
      ? { step: 2, name: '읍내', next: null, slots: SLOTS[2] }
      : { step: 1, name: '시골 마을', next: '읍내', slots: SLOTS[1] };
  }

  // 지금 단계에서 마을에 지어진 분야
  function built(town) { return subjects().slice(0, stage(town).slots); }

  function isBuilt(town, subject) {
    return built(town).some(function (s) { return s.name === subject; });
  }

  function levelSum(town) { return sumOf(town, subjects().slice(0, SLOTS[1])); }

  window.Town = {
    BRICKS_PER_LEVEL: BRICKS_PER_LEVEL,
    TOWN_GOAL: TOWN_GOAL,
    SLOTS: SLOTS,
    NAME_MAX: NAME_MAX,
    SUBJECT_MAX: SUBJECT_MAX,
    subjects: subjects,
    subjectInfo: subjectInfo,
    addSubject: addSubject,
    renameSubject: renameSubject,
    deleteSubject: deleteSubject,
    building: building,
    built: built,
    isBuilt: isBuilt,
    vulnerableCards: vulnerableCards,
    addBricks: addBricks,
    tryLevelUp: tryLevelUp,
    progress: progress,
    levelSum: levelSum,
    stage: stage
  };
})();

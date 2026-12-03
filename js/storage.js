/* 저장소: 카드·문제 진행·마을·플레이 기록·설정을 localStorage에 보관한다.
 * - 저장할 때마다 '.bak'에 마지막 정상 값을 함께 남기고, 읽다가 값이 깨져 있으면 그 백업으로 복구한다.
 * - 주소에 ?test 를 붙이면 'secureTown.test.' 접두사를 써서 진짜 데이터와 완전히 분리된 공간을 쓴다. */
(function () {
  'use strict';

  var TEST = /[?&]test\b/.test(window.location.search);
  var NS = TEST ? 'secureTown.test.' : 'secureTown.';
  var KEYS = {
    cards: NS + 'cards.v1',
    progress: NS + 'progress.v1',
    subjects: NS + 'subjects.v1',
    renames: NS + 'renames.v1',
    town: NS + 'town.v1',
    log: NS + 'log.v1',
    settings: NS + 'settings.v1'
  };
  var GAME_KEYS = ['cards', 'progress', 'subjects', 'renames', 'town'];   // '새 게임'이 지우는 것

  // 사생활 보호 모드 등에서 localStorage가 막혀도 앱은 메모리로 계속 돈다.
  var memory = {};
  function readRaw(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return key in memory ? memory[key] : null; }
  }
  function writeRaw(key, value) {
    memory[key] = value;
    try { window.localStorage.setItem(key, value); } catch (e) { /* 메모리에만 저장 */ }
  }
  function removeRaw(key) {
    delete memory[key];
    try { window.localStorage.removeItem(key); } catch (e) { /* 무시 */ }
  }

  // 복구 결과를 모아 두었다가 앱이 시작할 때 알려 준다
  var notices = [];

  function parse(raw, check) {
    try {
      var v = JSON.parse(raw);
      return check(v) ? { ok: true, value: v } : { ok: false };
    } catch (e) { return { ok: false }; }
  }

  // 저장값을 읽는다. 깨졌으면 백업 → 그래도 안 되면 기본값. 깨진 원본은 '.broken'에 남긴다.
  function readJSON(key, fallback, check) {
    var raw = readRaw(key);
    if (raw === null) return fallback;
    var main = parse(raw, check);
    if (main.ok) return main.value;
    writeRaw(key + '.broken', raw);
    var bak = readRaw(key + '.bak');
    var backup = bak === null ? { ok: false } : parse(bak, check);
    if (backup.ok) {
      writeRaw(key, bak);
      notices.push({ type: 'recovered', key: key });
      return backup.value;
    }
    removeRaw(key);
    notices.push({ type: 'reset', key: key });
    return fallback;
  }

  function writeJSON(key, value) {
    var raw = JSON.stringify(value);
    writeRaw(key, raw);
    writeRaw(key + '.bak', raw);   // 마지막 정상 상태
  }

  var isArray = function (v) { return Array.isArray(v); };
  var isObject = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };

  /* ---------- 날짜 (로컬 기준 YYYY-MM-DD) ---------- */
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function dateKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function addDays(key, days) {
    var p = key.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + days);
    return dateKey(d);
  }
  function today() { return dateKey(new Date()); }

  /* ---------- 내가 추가한 문제(카드) ---------- */
  // card: { id, term, desc, subject, certTag, stars, createdAt, vulnerable, wrong, lastWrong }
  function isValidCard(c) {
    return c && typeof c.id === 'string' && typeof c.term === 'string' &&
      typeof c.desc === 'string' && typeof c.subject === 'string';
  }
  function loadCards() { return readJSON(KEYS.cards, [], isArray).filter(isValidCard); }
  function saveCards(cards) { writeJSON(KEYS.cards, cards); }

  function newId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function addCard(input) {
    var cards = loadCards();
    var card = {
      id: newId(),
      term: input.term.trim().slice(0, 60),
      desc: input.desc.trim().slice(0, 300),
      subject: input.subject,
      certTag: (input.certTag || '').trim().slice(0, 60),
      stars: 0,
      createdAt: new Date().toISOString(),
      vulnerable: false,
      wrong: 0,
      lastWrong: null
    };
    cards.push(card);
    saveCards(cards);
    return card;
  }

  function updateCard(card) {
    var cards = loadCards();
    for (var i = 0; i < cards.length; i++) if (cards[i].id === card.id) { cards[i] = card; break; }
    saveCards(cards);
  }

  function deleteCard(id) { saveCards(loadCards().filter(function (c) { return c.id !== id; })); }

  /* ---------- 기본 문제 진행 상황 ---------- */
  // progress: { 문제id: { stars, vulnerable, wrong, lastWrong } }
  function loadProgress() { return readJSON(KEYS.progress, {}, isObject); }
  function saveProgress(p) { writeJSON(KEYS.progress, p); }

  /* ---------- 분야 목록과 이름 바꾸기 ---------- */
  // subject: { name, building, art, auto } — 순서대로 마을 건물 자리에 들어간다
  function loadSubjects() {
    var list = readJSON(KEYS.subjects, null, isArray);
    return list ? list.filter(function (s) { return s && typeof s.name === 'string' && s.name; }) : null;
  }
  function saveSubjects(list) { writeJSON(KEYS.subjects, list); }

  // 기본 문제의 원래 분야 이름 → 사용자가 바꾼 이름
  function loadRenames() { return readJSON(KEYS.renames, {}, isObject); }
  function saveRenames(r) { writeJSON(KEYS.renames, r); }

  function renameCardsSubject(from, to) {
    var cards = loadCards();
    cards.forEach(function (c) { if (c.subject === from) c.subject = to; });
    saveCards(cards);
  }

  /* ---------- 마을 ---------- */
  function defaultTown() {
    return {
      owner: '',            // 사용자가 정한 이름(닉네임). 마을 이름은 '<owner>의 시큐어 타운'
      name: '',
      character: null,      // 'guard' | 'cat' | 'lock' — 정해지지 않았으면 첫 설정 화면으로 간다
      coins: 0,
      securityScore: 50,    // 방패: 0~100의 상태 값, 50 = 기본 보안 상태
      streak: 0,
      lastStudyDate: null,
      lastRaidDate: null,   // 마지막 (진짜) 습격 날짜
      occupied: null,       // 습격 실패로 점거된 분야 이름
      decorations: [],      // 습격 방어 성공 장식 ('monument')
      items: { shield: 0, time: 0 },   // 상점에서 산 습격 아이템
      buildings: {}         // 분야 -> { bricks, level }
    };
  }
  function loadTown() {
    var t = readJSON(KEYS.town, null, isObject);
    var base = defaultTown();
    if (!t) return base;
    for (var k in base) if (!(k in t)) t[k] = base[k];
    if (!isObject(t.buildings)) t.buildings = {};
    if (!isObject(t.items)) t.items = { shield: 0, time: 0 };
    return t;
  }
  function saveTown(t) { writeJSON(KEYS.town, t); }

  // 꾸준함 보너스: 연속 공부 7일마다 방패 +5, 30일마다 +15 (30의 배수 날은 +15만)
  var STREAK_BONUS = { week: 5, month: 15 };

  // 오늘 공부했음을 기록한다. 연속 공부일이 보너스 날에 닿으면 { streak, bonus }를 돌려준다.
  function markStudied(town) {
    var t = today();
    if (town.lastStudyDate === t) return null;
    town.streak = town.lastStudyDate === addDays(t, -1) ? town.streak + 1 : 1;
    town.lastStudyDate = t;
    var bonus = town.streak % 30 === 0 ? STREAK_BONUS.month : town.streak % 7 === 0 ? STREAK_BONUS.week : 0;
    if (!bonus) return null;
    town.securityScore = Math.min(100, (town.securityScore || 0) + bonus);
    return { streak: town.streak, bonus: bonus };
  }

  /* ---------- 설정 (난이도 · 효과) ---------- */
  var DEFAULT_SETTINGS = { raidSeconds: 120, bonusSeconds: 5, reduceMotion: false, theme: 'sky', sound: false };
  function loadSettings() {
    var s = readJSON(KEYS.settings, {}, isObject);
    for (var k in DEFAULT_SETTINGS) if (!(k in s)) s[k] = DEFAULT_SETTINGS[k];
    return s;
  }
  function saveSettings(s) { writeJSON(KEYS.settings, s); }

  /* ---------- 플레이 기록 (난이도 비교용) ---------- */
  // entry: { at, mode, subject, total, correct, seconds, raidSeconds, bonusSeconds, result }
  var LOG_MAX = 1000;
  function loadLog() { return readJSON(KEYS.log, [], isArray); }
  function addLog(entry) {
    var log = loadLog();
    log.push(entry);
    writeJSON(KEYS.log, log.slice(-LOG_MAX));
  }
  function clearLog() { writeJSON(KEYS.log, []); }

  /* ---------- 초기화 · 복구 테스트 ---------- */
  // 새 게임: 마을·문제 진행·내 문제를 지운다. 플레이 기록과 설정은 남긴다.
  function resetGame() {
    GAME_KEYS.forEach(function (k) {
      removeRaw(KEYS[k]); removeRaw(KEYS[k] + '.bak'); removeRaw(KEYS[k] + '.broken');
    });
  }

  // 복구가 되는지 직접 확인하는 버튼용: 마을 저장값을 일부러 깨뜨린다(백업은 그대로)
  function corruptTownForTest() { writeRaw(KEYS.town, '{"이건": 깨진 값'); }

  function takeNotices() { var n = notices; notices = []; return n; }

  /* ---------- 백업 파일 (다른 기기·브라우저로 옮기기, 로그인 없이) ---------- */
  var BACKUP_KIND = 'secure-town-backup';
  function exportAll() {
    var data = {};
    Object.keys(KEYS).forEach(function (k) {
      var raw = readRaw(KEYS[k]);
      if (raw !== null) { try { data[k] = JSON.parse(raw); } catch (e) { /* 깨진 값은 빼고 저장 */ } }
    });
    return { kind: BACKUP_KIND, version: 1, savedAt: new Date().toISOString(), data: data };
  }

  // 형식이 맞는지 먼저 전부 확인한 뒤에만 덮어쓴다. 실패하면 지금 데이터는 그대로다.
  function importAll(obj) {
    if (!isObject(obj) || obj.kind !== BACKUP_KIND || !isObject(obj.data)) return '시큐어 타운 백업 파일이 아니에요.';
    var d = obj.data;
    var checks = { cards: isArray, progress: isObject, subjects: isArray, renames: isObject, town: isObject, log: isArray, settings: isObject };
    for (var k in d) {
      if (!checks[k]) return '알 수 없는 항목이 있어요: ' + k;
      if (!checks[k](d[k])) return k + ' 항목의 형식이 올바르지 않아요.';
    }
    GAME_KEYS.concat(['log', 'settings']).forEach(function (k) { if (!(k in d)) { removeRaw(KEYS[k]); removeRaw(KEYS[k] + '.bak'); } });
    Object.keys(d).forEach(function (k) { writeJSON(KEYS[k], d[k]); });
    return null;
  }

  window.Store = {
    TEST: TEST,
    STREAK_BONUS: STREAK_BONUS,
    today: today,
    addDays: addDays,
    loadCards: loadCards,
    addCard: addCard,
    updateCard: updateCard,
    deleteCard: deleteCard,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    loadSubjects: loadSubjects,
    saveSubjects: saveSubjects,
    loadRenames: loadRenames,
    saveRenames: saveRenames,
    renameCardsSubject: renameCardsSubject,
    loadTown: loadTown,
    saveTown: saveTown,
    markStudied: markStudied,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    loadLog: loadLog,
    addLog: addLog,
    clearLog: clearLog,
    resetGame: resetGame,
    corruptTownForTest: corruptTownForTest,
    takeNotices: takeNotices,
    exportAll: exportAll,
    importAll: importAll
  };
})();

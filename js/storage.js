/* 저장소: 카드와 마을 상태를 localStorage에 보관한다. */
(function () {
  'use strict';

  var CARDS_KEY = 'secureTown.cards.v1';
  var TOWN_KEY = 'secureTown.town.v1';

  // 사생활 보호 모드 등에서 localStorage가 막혀도 앱은 메모리로 계속 돈다.
  var memory = {};
  function readRaw(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return memory[key] || null; }
  }
  function writeRaw(key, value) {
    memory[key] = value;
    try { window.localStorage.setItem(key, value); } catch (e) { /* 메모리에만 저장 */ }
  }
  function readJSON(key, fallback) {
    var raw = readRaw(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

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

  /* ---------- 카드 ---------- */
  // card: { id, term, desc, subject, certTag, stars, nextReview, createdAt, vulnerable }
  function loadCards() {
    var list = readJSON(CARDS_KEY, []);
    return Array.isArray(list) ? list.filter(isValidCard) : [];
  }
  function isValidCard(c) {
    return c && typeof c.id === 'string' && typeof c.term === 'string' &&
      typeof c.desc === 'string' && typeof c.subject === 'string';
  }
  function saveCards(cards) { writeRaw(CARDS_KEY, JSON.stringify(cards)); }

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
      nextReview: today(),        // 쓴 날 바로 점검에 나온다
      createdAt: new Date().toISOString(),
      vulnerable: false
    };
    cards.push(card);
    saveCards(cards);
    return card;
  }

  function updateCard(card) {
    var cards = loadCards();
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].id === card.id) { cards[i] = card; break; }
    }
    saveCards(cards);
  }

  function deleteCard(id) {
    saveCards(loadCards().filter(function (c) { return c.id !== id; }));
  }

  /* ---------- 분야(과목) 목록 ---------- */
  // subject: { name, building, art, auto } — 순서대로 마을 건물 자리에 들어간다
  var SUBJECTS_KEY = 'secureTown.subjects.v1';
  function loadSubjects() {
    var list = readJSON(SUBJECTS_KEY, null);
    if (!Array.isArray(list)) return null;
    return list.filter(function (s) { return s && typeof s.name === 'string' && s.name; });
  }
  function saveSubjects(list) { writeRaw(SUBJECTS_KEY, JSON.stringify(list)); }

  // 분야 이름을 바꾸면 그 분야 카드도 함께 옮긴다
  function renameCardsSubject(from, to) {
    var cards = loadCards();
    cards.forEach(function (c) { if (c.subject === from) c.subject = to; });
    saveCards(cards);
  }

  /* ---------- 마을 ---------- */
  function defaultTown() {
    return {
      owner: '',         // 사용자가 정한 이름(닉네임). 마을 이름은 '<owner>의 시큐어 타운'
      name: '',
      character: null,   // 'guard' | 'cat' | 'lock' — 정해지지 않았으면 첫 설정 화면으로 간다
      coins: 0,
      securityScore: 50,     // 방패: 0~100의 상태 값, 50 = 기본 보안 상태
      streak: 0,
      lastStudyDate: null,
      lastRaidDate: null,   // 마지막 (진짜) 습격 날짜
      occupied: null,       // 습격 실패로 점거된 분야 이름
      decorations: [],      // 습격 방어 성공 장식 ('monument')
      buildings: {}   // subject -> { bricks, level }
    };
  }
  function loadTown() {
    var t = readJSON(TOWN_KEY, null);
    var base = defaultTown();
    if (!t || typeof t !== 'object') return base;
    for (var k in base) if (!(k in t)) t[k] = base[k];
    if (!t.buildings || typeof t.buildings !== 'object') t.buildings = {};
    return t;
  }
  function saveTown(t) { writeRaw(TOWN_KEY, JSON.stringify(t)); }

  // 오늘 공부했음을 기록하고 연속 공부일을 갱신한다.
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

  window.Store = {
    STREAK_BONUS: STREAK_BONUS,
    today: today,
    addDays: addDays,
    loadCards: loadCards,
    addCard: addCard,
    updateCard: updateCard,
    deleteCard: deleteCard,
    loadSubjects: loadSubjects,
    saveSubjects: saveSubjects,
    renameCardsSubject: renameCardsSubject,
    loadTown: loadTown,
    saveTown: saveTown,
    markStudied: markStudied
  };
})();

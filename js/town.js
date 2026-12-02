/* 마을 규칙: 과목 = 건물, 벽돌 수에 따른 레벨, 취약점. */
(function () {
  'use strict';

  var BRICKS_PER_LEVEL = 5;   // 벽돌 5장마다 1레벨
  var MAX_LEVEL = 5;
  var TOWN_GOAL = 10;         // 건물 레벨 합계 10이면 읍내

  // open: 1단계(시골 마을)에서 지을 수 있는 건물
  var SUBJECTS = [
    { key: '네트워크', building: '방화벽 성벽', art: 'wall', open: true },
    { key: '도커', building: '컨테이너 항구', art: 'port', open: true },
    { key: '리눅스', building: '서버 농장', art: 'server', open: true },
    { key: '웹 해킹', building: '웹 방어 초소', art: 'lock', open: false },
    { key: '보안 솔루션', building: '보안 연구소', art: 'lock', open: false }
  ];

  function subjectInfo(key) {
    for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].key === key) return SUBJECTS[i];
    return null;
  }

  function building(town, subject) {
    if (!town.buildings[subject]) town.buildings[subject] = { bricks: 0, level: 1 };
    return town.buildings[subject];
  }

  function vulnerableCards(subject, cards) {
    return cards.filter(function (c) { return c.subject === subject && c.vulnerable; });
  }

  function levelForBricks(bricks) {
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
    return { have: b.bricks, need: b.level * BRICKS_PER_LEVEL, max: false };
  }

  function levelSum(town) {
    return SUBJECTS.filter(function (s) { return s.open; })
      .reduce(function (sum, s) { return sum + building(town, s.key).level; }, 0);
  }

  function stage(town) {
    return levelSum(town) >= TOWN_GOAL
      ? { step: 2, name: '읍내', next: null }
      : { step: 1, name: '시골 마을', next: '읍내' };
  }

  window.Town = {
    SUBJECTS: SUBJECTS,
    BRICKS_PER_LEVEL: BRICKS_PER_LEVEL,
    TOWN_GOAL: TOWN_GOAL,
    subjectInfo: subjectInfo,
    building: building,
    vulnerableCards: vulnerableCards,
    addBricks: addBricks,
    tryLevelUp: tryLevelUp,
    progress: progress,
    levelSum: levelSum,
    stage: stage
  };
})();

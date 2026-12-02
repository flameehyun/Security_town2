/* 점검(퀴즈): 오늘 볼 카드를 고르고, 문제를 만들고, 채점 결과를 카드에 반영한다. */
(function () {
  'use strict';

  var MAX_QUESTIONS = 10;
  var REVIEW_DAYS = { 1: 3, 2: 7, 3: 14 };   // 별 개수별 다음 복습까지 날짜

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // 복습 날짜가 된 카드. 새 카드는 쓴 날이 복습 날짜라 바로 나오고,
  // 한 번 푼 카드는 nextReview가 미뤄져 같은 날 다시 나오지 않는다. 취약점 카드를 먼저 낸다.
  // subject를 주면 그 분야 카드만 고른다
  function dueCards(cards, subject) {
    var t = Store.today();
    var due = cards.filter(function (c) { return c.nextReview <= t && (!subject || c.subject === subject); });
    due = shuffle(due).sort(function (a, b) { return (b.vulnerable ? 1 : 0) - (a.vulnerable ? 1 : 0); });
    return due.slice(0, MAX_QUESTIONS);
  }

  function normalize(s) { return String(s).toLowerCase().replace(/\s+/g, ''); }

  // 같은 과목의 다른 카드 3장을 오답 보기로 쓴다. 3장이 안 되면 직접 입력 문제.
  function makeQuestion(card, allCards) {
    var seen = {};
    seen[normalize(card.term)] = true;
    var others = shuffle(allCards.filter(function (c) {
      if (c.id === card.id || c.subject !== card.subject) return false;
      var k = normalize(c.term);
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }));

    if (others.length < 3) {
      return { card: card, type: 'input', label: '직접 입력', prompt: card.desc, answer: card.term };
    }

    var picks = [card].concat(others.slice(0, 3));
    if (Math.random() < 0.5) {
      return {
        card: card, type: 'meaning', label: '뜻 맞히기', prompt: card.desc,
        options: shuffle(picks.map(function (c) { return { id: c.id, text: c.term }; })),
        answerId: card.id
      };
    }
    return {
      card: card, type: 'term', label: '용어 맞히기', prompt: card.term,
      options: shuffle(picks.map(function (c) { return { id: c.id, text: c.desc }; })),
      answerId: card.id
    };
  }

  function buildSession(cards, subject) {
    return dueCards(cards, subject).map(function (c) { return makeQuestion(c, cards); });
  }

  function isCorrect(q, answer) {
    if (q.type === 'input') return normalize(answer) === normalize(q.answer) && normalize(answer) !== '';
    return answer === q.answerId;
  }

  // 별·복습 날짜·취약점을 갱신하고, 마을에 보여줄 변화를 돌려준다.
  function applyResult(card, correct) {
    var wasVulnerable = card.vulnerable;
    if (correct) {
      card.stars = Math.min(3, card.stars + 1);
      card.nextReview = Store.addDays(Store.today(), REVIEW_DAYS[card.stars]);
      card.vulnerable = false;
      Store.updateCard(card);
      return wasVulnerable ? { type: 'patch', subject: card.subject, term: card.term } : null;
    }
    card.stars = 0;
    card.nextReview = Store.addDays(Store.today(), 1);
    card.vulnerable = true;
    Store.updateCard(card);
    return wasVulnerable ? null : { type: 'vuln', subject: card.subject, term: card.term };
  }

  window.Quiz = {
    buildSession: buildSession,
    dueCards: dueCards,
    isCorrect: isCorrect,
    applyResult: applyResult
  };
})();

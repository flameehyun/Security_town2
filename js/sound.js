/* 효과음: 소리 파일 없이 브라우저(Web Audio)에서 바로 만든다.
 * 기본은 꺼짐 · 설정에서 켠다. 짧고 작게, 귀엽게.
 * 브라우저 정책상 첫 소리는 사용자가 누르거나 키를 칠 때만 날 수 있어서, 그때 처음 오디오를 연다. */
(function () {
  'use strict';

  var ctx = null;
  var MASTER = 0.13;

  function audio() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  // 음 하나: 주파수, 시작(초), 길이(초), 파형, 크기, 끝 주파수(미끄러지기)
  function tone(ac, out, freq, at, dur, type, vol, toFreq) {
    var o = ac.createOscillator();
    var g = ac.createGain();
    var t = ac.currentTime + at;
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 1, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }

  var SOUNDS = {
    // 정답: 띵동 (위로 두 음)
    correct: function (ac, out) { tone(ac, out, 880, 0, 0.12, 'triangle', 0.9); tone(ac, out, 1318, 0.07, 0.18, 'triangle', 0.8); },
    // 콤보: 세 음이 통통 올라감
    combo: function (ac, out) { [880, 1108, 1480].forEach(function (f, i) { tone(ac, out, f, i * 0.06, 0.14, 'triangle', 0.85); }); tone(ac, out, 2217, 0.2, 0.2, 'sine', 0.35); },
    // 오답: 낮고 부드러운 뿌웅
    wrong: function (ac, out) { tone(ac, out, 330, 0, 0.16, 'sine', 0.8, 300); tone(ac, out, 247, 0.12, 0.26, 'sine', 0.7, 220); },
    // 레벨업: 도미솔도 아르페지오
    levelup: function (ac, out) { [523, 659, 784, 1046].forEach(function (f, i) { tone(ac, out, f, i * 0.07, 0.16, 'triangle', 0.8); }); tone(ac, out, 1568, 0.3, 0.3, 'sine', 0.4); },
    // 도장 쾅 + 반짝 (점검 통과)
    pass: function (ac, out) { tone(ac, out, 140, 0, 0.18, 'sine', 1, 60); [784, 988, 1318].forEach(function (f, i) { tone(ac, out, f, 0.14 + i * 0.08, 0.2, 'triangle', 0.7); }); },
    // 아쉬워요: 내려가는 세 음
    fail: function (ac, out) { [392, 330, 262].forEach(function (f, i) { tone(ac, out, f, i * 0.12, 0.2, 'sine', 0.7); }); },
    // 습격 시작: 삐뽀 경보 두 번
    alarm: function (ac, out) { [0, 0.3].forEach(function (t) { tone(ac, out, 660, t, 0.14, 'square', 0.25); tone(ac, out, 880, t + 0.14, 0.14, 'square', 0.25); }); },
    // 습격 막음: 방패 챙
    block: function (ac, out) { tone(ac, out, 1046, 0, 0.1, 'triangle', 0.8); tone(ac, out, 1568, 0.03, 0.22, 'sine', 0.5); },
    // 습격 방어 성공: 짧은 팡파르
    win: function (ac, out) { [523, 659, 784].forEach(function (f, i) { tone(ac, out, f, i * 0.1, 0.14, 'triangle', 0.8); }); tone(ac, out, 1046, 0.3, 0.45, 'triangle', 0.85); tone(ac, out, 1318, 0.3, 0.45, 'sine', 0.35); },
    // 미션·업적 달성: 반짝반짝
    reward: function (ac, out) { [1318, 1568, 2093].forEach(function (f, i) { tone(ac, out, f, i * 0.06, 0.16, 'sine', 0.6); }); },
    // 설정에서 켰을 때 들려주는 소리
    test: function (ac, out) { tone(ac, out, 988, 0, 0.12, 'triangle', 0.8); tone(ac, out, 1318, 0.08, 0.16, 'triangle', 0.7); }
  };

  function play(name) {
    var make = SOUNDS[name];
    var ac = make && audio();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') ac.resume();
      var out = ac.createGain();
      out.gain.value = MASTER;
      out.connect(ac.destination);
      make(ac, out);
    } catch (e) { /* 소리가 안 나도 게임은 그대로 */ }
  }

  window.Sound = { play: play };
})();

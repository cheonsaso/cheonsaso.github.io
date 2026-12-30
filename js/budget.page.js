/*
 * 가계부·저축 시뮬레이터 – 페이지 동작
 */
(function (global) {
  'use strict';

  var UI = global.P2UI;
  var C = global.P2Calc;

  var IDS = [
    'bd-income', 'bd-housing', 'bd-telecom', 'bd-insurance', 'bd-transport', 'bd-other-fixed',
    'bd-food', 'bd-outings', 'bd-shopping', 'bd-other-var', 'bd-saving', 'bd-return'
  ];
  var KEY = 'budget:v1';
  var defaults = null;
  var suppressSave = false;

  function setBar(id, pct) {
    var el = UI.byId(id);
    if (el && el.style) {
      el.style.width = Math.max(0, Math.min(100, pct)).toFixed(1) + '%';
    }
  }

  function recalc() {
    try {
      var r = C.budget({
        income: UI.num('bd-income'),
        housing: UI.num('bd-housing'),
        telecom: UI.num('bd-telecom'),
        insurance: UI.num('bd-insurance'),
        transport: UI.num('bd-transport'),
        otherFixed: UI.num('bd-other-fixed'),
        food: UI.num('bd-food'),
        outings: UI.num('bd-outings'),
        shopping: UI.num('bd-shopping'),
        otherVariable: UI.num('bd-other-var'),
        saving: UI.num('bd-saving'),
        annualReturn: UI.num('bd-return')
      });

      UI.hideError('bd-error');

      var rateEl = UI.byId('bd-saving-rate');
      if (rateEl) {
        rateEl.textContent = UI.fmtPct(r.savingRate);
        rateEl.className = 'result-value ' + (r.leftover < 0 ? 'is-bad' : r.savingRate >= 20 ? 'is-ok' : r.savingRate >= 10 ? '' : 'is-warn');
      }
      UI.setText('bd-summary', '월 실수입 ' + UI.fmtWon(r.income) + ' · 월 지출 ' + UI.fmtWon(r.expenseTotal) + ' · 월 저축 ' + UI.fmtWon(r.saving) + ' · 여유자금 ' + UI.fmtSignedWon(r.leftover));

      UI.setText('bd-fixed-total', UI.fmtWon(r.fixedTotal));
      UI.setText('bd-fixed-ratio', '수입의 ' + UI.fmtPct(r.fixedRatio) + ' (권장 50% 이하)');
      UI.setText('bd-variable-total', UI.fmtWon(r.variableTotal));
      UI.setText('bd-variable-ratio', '수입의 ' + UI.fmtPct(r.variableRatio));
      UI.setText('bd-expense-total', UI.fmtWon(r.expenseTotal));
      UI.setText('bd-expense-ratio', '수입의 ' + UI.fmtPct(r.expenseRatio));

      var leftEl = UI.byId('bd-leftover');
      if (leftEl) {
        leftEl.textContent = UI.fmtSignedWon(r.leftover);
        leftEl.className = 'k-value ' + (r.leftover < 0 ? 'is-bad' : r.leftover > 0 ? 'is-ok' : '');
      }

      UI.setText('bd-fv-1y', UI.fmtWon(r.fv1));
      UI.setText('bd-fv-1y-note', '원금 ' + UI.fmtWon(r.principal1) + ' · 수익 ' + UI.fmtWon(r.interest1));
      UI.setText('bd-fv-3y', UI.fmtWon(r.fv3));
      UI.setText('bd-fv-3y-note', '원금 ' + UI.fmtWon(r.principal3) + ' · 수익 ' + UI.fmtWon(r.interest3));
      UI.setText('bd-guide-fv', UI.fmtWon(r.guideFv3));
      UI.setText('bd-guide-note', '수입의 20%(' + UI.fmtWon(r.guideSaving) + '/월)를 3년 저축하면');

      UI.setText('bd-compare', '저축률을 10%p 올리면(월 ' + UI.fmtWon(r.extraMonthly) + ' 추가) 3년 후 누적액이 ' + UI.fmtWon(r.fv3WithExtra) + '(추가 저축 효과 +' + UI.fmtWon(r.fv3ExtraOnly) + ')이 됩니다.');

      setBar('bd-bar-fixed', r.bar.fixed);
      setBar('bd-bar-variable', r.bar.variable);
      setBar('bd-bar-saving', r.bar.saving);
      setBar('bd-bar-leftover', r.bar.leftover);

      var html = '';
      for (var i = 0; i < r.messages.length; i++) {
        var m = r.messages[i];
        html += '<li class="msg-' + m.type + '">' + UI.escapeHtml(m.text) + '</li>';
      }
      UI.setHTML('bd-messages', html);

      var state = {};
      IDS.forEach(function (id) { state[id] = UI.val(id); });
      if (!suppressSave) {
        UI.save(KEY, state);
      }
    } catch (err) {
      UI.showError('bd-error', err.message);
      UI.setText('bd-saving-rate', '—');
      UI.setText('bd-summary', '입력값을 확인해 주세요.');
      UI.setHTML('bd-messages', '');
    }
  }

  function reset() {
    if (defaults) UI.restoreDefaults(defaults);
    UI.clear(KEY);
    suppressSave = true;
    recalc();
    suppressSave = false;
  }

  function init() {
    defaults = UI.captureDefaults(IDS);
    var saved = UI.load(KEY);
    if (saved) {
      IDS.forEach(function (id) {
        if (saved[id] !== undefined) {
          var el = UI.byId(id);
          if (el) el.value = saved[id];
        }
      });
    }
    UI.onAll(IDS, ['input', 'change'], recalc);
    UI.on('bd-reset', 'click', reset);
    recalc();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  global.P2Pages = global.P2Pages || {};
  global.P2Pages.budget = { init: init, recalc: recalc };
})(typeof window !== 'undefined' ? window : globalThis);

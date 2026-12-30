/*
 * 경조사비 계산기 – 페이지 동작
 *  A) 관계·행사·식사·동반 인원 → 권장 금액
 *  B) 받은 금액 / 낸 금액 대조 → 이름별 차액
 */
(function (global) {
  'use strict';

  var UI = global.P2UI;
  var C = global.P2Calc;

  var REC_IDS = ['gm-relation', 'gm-event', 'gm-meal', 'gm-attendees'];
  var LEDGER_ROWS = 6;
  var LEDGER_IDS = [];
  for (var r = 1; r <= LEDGER_ROWS; r++) {
    LEDGER_IDS.push('gl-name-' + r, 'gl-recv-' + r, 'gl-give-' + r);
  }
  var ALL_IDS = REC_IDS.concat(LEDGER_IDS);

  var KEY_REC = 'gift-money:recommend';
  var KEY_LEDGER = 'gift-money:ledger';
  var defaults = null;
  var suppressSave = false;

  function recalcRecommend() {
    try {
      var result = C.giftMoney({
        relation: UI.val('gm-relation'),
        event: UI.val('gm-event'),
        meal: UI.val('gm-meal') !== 'no',
        attendees: UI.num('gm-attendees', 1)
      });

      UI.hideError('gm-error');
      UI.setText('gm-amount', UI.fmtWon(result.recommended));
      UI.setText('gm-range', '권장 범위 ' + UI.fmtWon(result.min) + ' ~ ' + UI.fmtWon(result.max));

      var mealText = result.event === 'funeral' ? '식사 여부 무관' : (result.meal ? '식사 포함' : '식사 미포함');
      UI.setText('gm-scenario', result.relationLabel + ' · ' + result.eventLabel + ' · ' + mealText + ' · ' + result.attendees + '인');

      var html = '';
      for (var i = 0; i < result.steps.length; i++) {
        var step = result.steps[i];
        html += '<li>' + UI.escapeHtml(step.label) + ': <strong>' + UI.fmtWon(step.value) + '</strong></li>';
      }
      UI.setHTML('gm-breakdown', html);

      if (!suppressSave) {
        UI.save(KEY_REC, {
          'gm-relation': UI.val('gm-relation'),
          'gm-event': UI.val('gm-event'),
          'gm-meal': UI.val('gm-meal'),
          'gm-attendees': UI.val('gm-attendees')
        });
      }
    } catch (err) {
      UI.showError('gm-error', err.message);
      UI.setText('gm-amount', '—');
      UI.setText('gm-range', '');
      UI.setText('gm-scenario', '입력값을 확인해 주세요.');
      UI.setHTML('gm-breakdown', '');
    }
  }

  function readLedgerRows() {
    var rows = [];
    for (var n = 1; n <= LEDGER_ROWS; n++) {
      rows.push({
        name: UI.val('gl-name-' + n),
        received: UI.num('gl-recv-' + n, 0),
        given: UI.num('gl-give-' + n, 0)
      });
    }
    return rows;
  }

  function recalcLedger() {
    var rows = readLedgerRows();
    for (var n = 0; n < rows.length; n++) {
      if (!isFinite(rows[n].received) || rows[n].received < 0) rows[n].received = 0;
      if (!isFinite(rows[n].given) || rows[n].given < 0) rows[n].given = 0;
    }
    var result = C.giftLedger(rows);

    UI.setText('gl-total-recv', UI.fmtWon(result.totalReceived));
    UI.setText('gl-total-give', UI.fmtWon(result.totalGiven));
    UI.setText('gl-count', result.count + '명');

    var diffEl = UI.byId('gl-diff');
    if (diffEl) {
      diffEl.textContent = UI.fmtSignedWon(result.diff);
      diffEl.className = 'k-value ' + (result.diff > 0 ? 'is-ok' : result.diff < 0 ? 'is-bad' : '');
    }
    var diffNote = result.diff > 0 ? '받은 금액이 더 많습니다' : result.diff < 0 ? '낸 금액이 더 많습니다' : '받은 금액과 낸 금액이 같습니다';
    UI.setText('gl-diff-note', result.count === 0 ? '표에 내역을 입력해 보세요' : diffNote);

    var html = '';
    if (result.people.length === 0) {
      html = '<li class="empty">표에 이름과 받은 금액·낸 금액을 입력하면 이름별 차액이 여기에 표시됩니다.</li>';
    } else {
      for (var i = 0; i < result.people.length; i++) {
        var p = result.people[i];
        var cls = p.diff > 0 ? 't-pos' : p.diff < 0 ? 't-neg' : '';
        html += '<li><span>' + UI.escapeHtml(p.name) + '</span>' +
          '<span>받음 ' + UI.fmtWon(p.received) + ' · 낸 ' + UI.fmtWon(p.given) +
          ' · <strong class="' + cls + '">' + UI.fmtSignedWon(p.diff) + '</strong></span></li>';
      }
    }
    UI.setHTML('gl-list', html);

    var state = {};
    for (var k = 0; k < LEDGER_IDS.length; k++) {
      state[LEDGER_IDS[k]] = UI.val(LEDGER_IDS[k]);
    }
    if (!suppressSave) {
      UI.save(KEY_LEDGER, state);
    }
  }

  function recalcAll() {
    recalcRecommend();
    recalcLedger();
  }

  function restore() {
    var rec = UI.load(KEY_REC);
    if (rec) {
      REC_IDS.forEach(function (id) {
        if (rec[id] !== undefined) {
          var el = UI.byId(id);
          if (el) el.value = rec[id];
        }
      });
    }
    var ledger = UI.load(KEY_LEDGER);
    if (ledger) {
      LEDGER_IDS.forEach(function (id) {
        if (ledger[id] !== undefined) {
          var el = UI.byId(id);
          if (el) el.value = ledger[id];
        }
      });
    }
  }

  function resetAll() {
    if (defaults) UI.restoreDefaults(defaults);
    UI.clear(KEY_REC);
    UI.clear(KEY_LEDGER);
    suppressSave = true;
    recalcAll();
    suppressSave = false;
  }

  function renderReferenceTable() {
    var keys = Object.keys(C.GIFT_RELATIONS);
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      var rel = C.GIFT_RELATIONS[keys[i]];
      html += '<tr><th scope="row">' + UI.escapeHtml(rel.label) + '</th>' +
        '<td class="num">' + UI.fmtWon(rel.wedding) + '</td>' +
        '<td class="num">' + UI.fmtWon(rel.funeral) + '</td>' +
        '<td class="num">' + UI.fmtWon(rel.dol) + '</td></tr>';
    }
    UI.setHTML('gm-table-body', html);
  }

  function init() {
    defaults = UI.captureDefaults(ALL_IDS);
    restore();
    renderReferenceTable();
    UI.onAll(REC_IDS, ['change', 'input'], recalcRecommend);
    UI.onAll(LEDGER_IDS, ['input', 'change'], recalcLedger);
    UI.on('gm-reset', 'click', resetAll);
    UI.on('gl-reset', 'click', resetAll);
    recalcAll();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  global.P2Pages = global.P2Pages || {};
  global.P2Pages.giftMoney = { init: init, recalcAll: recalcAll };
})(typeof window !== 'undefined' ? window : globalThis);

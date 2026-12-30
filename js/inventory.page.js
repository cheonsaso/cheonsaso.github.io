/*
 * 재고·발주(재주문점) 계산기 – 페이지 동작
 */
(function (global) {
  'use strict';

  var UI = global.P2UI;
  var C = global.P2Calc;

  var IDS = ['iv-daily', 'iv-lead', 'iv-safety', 'iv-current', 'iv-incoming', 'iv-cycle', 'iv-pack'];
  var KEY = 'inventory:v1';
  var defaults = null;
  var suppressSave = false;

  function recalc() {
    try {
      var r = C.inventory({
        dailySales: UI.num('iv-daily'),
        leadTime: UI.num('iv-lead', 7),
        safetyDays: UI.num('iv-safety', 7),
        currentStock: UI.num('iv-current'),
        incoming: UI.num('iv-incoming'),
        cycleDays: UI.num('iv-cycle', 30),
        packUnit: UI.num('iv-pack', 1)
      });

      UI.hideError('iv-error');

      var badge = UI.byId('iv-status');
      if (badge) {
        badge.textContent = r.statusLabel;
        badge.className = 'badge ' + (r.status === 'ok' ? 'badge-ok' : r.status === 'order' ? 'badge-warn' : 'badge-bad');
      }

      var qtyEl = UI.byId('iv-order-qty');
      if (qtyEl) {
        if (r.orderQty > 0) {
          qtyEl.textContent = UI.fmtNum(r.orderQty) + '개';
          qtyEl.className = 'result-value ' + (r.stockoutRisk ? 'is-bad' : 'is-warn');
        } else if (r.status === 'ok') {
          qtyEl.textContent = '발주 불필요';
          qtyEl.className = 'result-value is-ok';
        } else {
          qtyEl.textContent = '0개';
          qtyEl.className = 'result-value is-warn';
        }
      }

      if (r.orderQty > 0 && r.packUnit > 1) {
        UI.setText('iv-order-sub', '발주 단위 ' + UI.fmtNum(r.packUnit) + '개 기준 ' + UI.fmtNum(r.orderCases, 0) + '박스(세트) · 발주 후 약 ' + UI.fmtNum(r.coverageAfterOrderDays, 1) + '일분 확보');
      } else if (r.orderQty > 0) {
        UI.setText('iv-order-sub', '발주 후 약 ' + UI.fmtNum(r.coverageAfterOrderDays, 1) + '일분 확보 (리드타임 ' + UI.fmtNum(r.leadTime, 1) + '일 + 발주 주기 ' + UI.fmtNum(r.cycleDays, 1) + '일)');
      } else {
        UI.setText('iv-order-sub', '현재고와 입고 예정 물량이 재주문점(' + UI.fmtNum(r.rop) + '개)보다 많아 지금은 발주하지 않아도 됩니다.');
      }

      UI.setText('iv-safety-stock', UI.fmtNum(r.safetyStock) + '개');
      UI.setText('iv-safety-note', '일평균 ' + UI.fmtNum(r.dailySales, 1) + '개 × ' + UI.fmtNum(r.safetyDays, 1) + '일분');
      UI.setText('iv-rop', UI.fmtNum(r.rop) + '개');
      UI.setText('iv-rop-note', '일평균 × 리드타임 ' + UI.fmtNum(r.leadTime, 1) + '일 + 안전재고');
      UI.setText('iv-available', UI.fmtNum(r.available) + '개');
      UI.setText('iv-available-note', '현재고 ' + UI.fmtNum(r.currentStock) + '개 + 입고 예정 ' + UI.fmtNum(r.incoming) + '개');
      UI.setText('iv-target-stock', UI.fmtNum(r.targetStock) + '개');
      UI.setText('iv-target-note', '리드타임 + 발주 주기 ' + UI.fmtNum(r.cycleDays, 1) + '일분 + 안전재고');

      UI.setText('iv-stock-days', UI.fmtNum(r.stockDays, 1) + '일');
      UI.setText('iv-stock-days-note', '현재고+입고예정 ÷ 일평균 판매량');

      var now = new Date();
      var outDate = UI.addDays(now, Math.floor(r.stockDays));
      UI.setText('iv-stockout-date', UI.fmtDate(outDate) + '경 소진 예상');
      UI.setText('iv-timing', r.needOrder
        ? (r.stockoutRisk ? '지금 발주해도 리드타임(' + UI.fmtNum(r.leadTime, 1) + '일) 동안 재고가 부족할 수 있습니다. 긴급 발주·대체 납처를 확인하세요.' : '지금 바로 발주하세요.')
        : '약 ' + UI.fmtNum(r.daysUntilRop, 1) + '일 후 발주 시점이 됩니다.');

      var html = '';
      html += '<li>안전재고 = 일평균 판매량 × 안전재고 일수 = ' + UI.fmtNum(r.safetyStock) + '개</li>';
      html += '<li>재주문점(ROP) = 일평균 × 리드타임 + 안전재고 = ' + UI.fmtNum(r.rop) + '개</li>';
      html += '<li>목표 재고 = 일평균 × (리드타임 + 발주 주기) + 안전재고 = ' + UI.fmtNum(r.targetStock) + '개</li>';
      html += '<li>적정 발주량 = 목표 재고 − (현재고 + 입고 예정) = ' + UI.fmtNum(Math.max(0, r.reorderRaw), 1) + '개' + (r.packUnit > 1 ? ' → 발주 단위 ' + UI.fmtNum(r.packUnit) + '개로 올림' : '') + '</li>';
      UI.setHTML('iv-breakdown', html);

      var state = {};
      IDS.forEach(function (id) { state[id] = UI.val(id); });
      if (!suppressSave) {
        UI.save(KEY, state);
      }
    } catch (err) {
      UI.showError('iv-error', err.message);
      UI.setText('iv-order-qty', '—');
      UI.setText('iv-order-sub', '입력값을 확인해 주세요.');
      var badgeEl = UI.byId('iv-status');
      if (badgeEl) {
        badgeEl.textContent = '입력 확인';
        badgeEl.className = 'badge badge-warn';
      }
      UI.setText('iv-safety-stock', '—');
      UI.setText('iv-rop', '—');
      UI.setText('iv-available', '—');
      UI.setText('iv-target-stock', '—');
      UI.setText('iv-stock-days', '—');
      UI.setText('iv-timing', '');
      UI.setText('iv-stockout-date', '');
      UI.setHTML('iv-breakdown', '');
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
    UI.on('iv-reset', 'click', reset);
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
  global.P2Pages.inventory = { init: init, recalc: recalc };
})(typeof window !== 'undefined' ? window : globalThis);

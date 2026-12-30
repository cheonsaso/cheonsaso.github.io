/*
 * 자영업·1인 사업자 손익 계산기 – 페이지 동작
 */
(function (global) {
  'use strict';

  var UI = global.P2UI;
  var C = global.P2Calc;

  var IDS = [
    'pf-revenue', 'pf-cogs', 'pf-labor', 'pf-rent', 'pf-utilities', 'pf-ads', 'pf-other',
    'pf-purchase', 'pf-withholding-base', 'pf-withholding-type', 'pf-target-profit'
  ];
  var KEY = 'profit:v1';
  var defaults = null;
  var suppressSave = false;

  function recalc() {
    try {
      var r = C.profit({
        revenue: UI.num('pf-revenue'),
        cogs: UI.num('pf-cogs'),
        labor: UI.num('pf-labor'),
        rent: UI.num('pf-rent'),
        utilities: UI.num('pf-utilities'),
        ads: UI.num('pf-ads'),
        other: UI.num('pf-other'),
        purchase: UI.num('pf-purchase'),
        withholdingBase: UI.num('pf-withholding-base'),
        withholdingType: UI.val('pf-withholding-type'),
        targetProfit: UI.num('pf-target-profit')
      });

      UI.hideError('pf-error');

      var badge = UI.byId('pf-status');
      if (badge) {
        badge.textContent = r.statusLabel;
        badge.className = 'badge ' + (r.status === 'good' ? 'badge-ok' : r.status === 'caution' ? 'badge-warn' : 'badge-bad');
      }

      var profitEl = UI.byId('pf-profit');
      if (profitEl) {
        profitEl.textContent = UI.fmtSignedWon(r.operatingProfit);
        profitEl.className = 'result-value ' + (r.operatingProfit < 0 ? 'is-bad' : r.profitRate < 10 ? 'is-warn' : 'is-ok');
      }
      UI.setText('pf-summary', '월 매출 ' + UI.fmtWon(r.revenue) + ' · 총비용 ' + UI.fmtWon(r.totalCost) + ' · 영업이익률 ' + UI.fmtPct(r.profitRate));

      UI.setText('pf-profit-rate', UI.fmtPct(r.profitRate));
      UI.setText('pf-total-cost', UI.fmtWon(r.totalCost));
      UI.setText('pf-bep-revenue', r.bepRevenue === null ? '계산 불가' : UI.fmtWon(Math.ceil(r.bepRevenue / 10) * 10));
      UI.setText('pf-target-revenue', r.targetRevenue === null ? '계산 불가' : UI.fmtWon(Math.ceil(r.targetRevenue / 10) * 10));
      UI.setText('pf-annual', UI.fmtSignedWon(r.annualProfit));

      UI.setText('pf-vat-month', UI.fmtSignedWon(r.vatMonthly));
      UI.setText('pf-vat-half', UI.fmtSignedWon(r.vatHalfYear));
      UI.setText('pf-vat-note', '월 매출 공급가의 10%(' + UI.fmtWon(r.vatSales) + ') − 월 매입 공급가의 10%(' + UI.fmtWon(r.vatPurchase) + ') 기준 단순 추정');

      UI.setText('pf-withholding', UI.fmtWon(r.withholding));
      UI.setText('pf-withholding-note', r.withholdingType === 'exempt'
        ? '의료보건·보험모집·방문판매 등 3.3% 유지 직군 기준 (소득세 ' + UI.fmtWon(r.incomeTax) + ' + 지방소득세 ' + UI.fmtWon(r.localIncomeTax) + ')'
        : '2027년 1월 1일 이후 지급분부터 2.2% (소득세 ' + UI.fmtWon(r.incomeTax) + ' + 지방소득세 ' + UI.fmtWon(r.localIncomeTax) + ')');

      var html = '';
      html += '<li>월 매출(공급가): <strong>' + UI.fmtWon(r.revenue) + '</strong></li>';
      html += '<li>변동비(재료비·매입): ' + UI.fmtWon(r.cogs) + ' · 고정비 합계: ' + UI.fmtWon(r.fixedCost) + '</li>';
      html += '<li>총비용: <strong>' + UI.fmtWon(r.totalCost) + '</strong> → 월 영업이익 <strong>' + UI.fmtSignedWon(r.operatingProfit) + '</strong></li>';
      html += '<li>공헌이익률: ' + UI.fmtPct(r.contributionRate) + ' (매출 1원 중 변동비를 빼고 남는 비율)</li>';
      UI.setHTML('pf-breakdown', html);

      var state = {};
      IDS.forEach(function (id) { state[id] = UI.val(id); });
      if (!suppressSave) {
        UI.save(KEY, state);
      }
    } catch (err) {
      UI.showError('pf-error', err.message);
      UI.setText('pf-profit', '—');
      UI.setText('pf-summary', '입력값을 확인해 주세요.');
      var badgeEl = UI.byId('pf-status');
      if (badgeEl) {
        badgeEl.textContent = '입력 확인';
        badgeEl.className = 'badge badge-warn';
      }
      UI.setText('pf-profit-rate', '—');
      UI.setText('pf-total-cost', '—');
      UI.setText('pf-bep-revenue', '—');
      UI.setText('pf-target-revenue', '—');
      UI.setText('pf-annual', '—');
      UI.setText('pf-vat-month', '—');
      UI.setText('pf-vat-half', '—');
      UI.setText('pf-withholding', '—');
      UI.setHTML('pf-breakdown', '');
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
    UI.on('pf-reset', 'click', reset);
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
  global.P2Pages.profit = { init: init, recalc: recalc };
})(typeof window !== 'undefined' ? window : globalThis);

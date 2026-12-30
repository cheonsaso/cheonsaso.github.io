/*
 * 마진율 계산기 – 페이지 동작
 */
(function (global) {
  'use strict';

  var UI = global.P2UI;
  var C = global.P2Calc;

  var IDS = [
    'mg-price', 'mg-cost', 'mg-packaging', 'mg-shipping', 'mg-other',
    'mg-fee', 'mg-pay', 'mg-return', 'mg-ad', 'mg-target', 'mg-qty'
  ];
  var KEY = 'margin:v1';
  var defaults = null;
  var suppressSave = false;

  // 예시 프리셋: 실제 요율은 판매 채널·카테고리·계약에 따라 다르므로 반드시 직접 확인 후 수정하세요.
  var PRESETS = {
    smartstore: { fee: 2.0, pay: 3.6, ret: 3.0, note: '스마트스토어 예시값 (판매수수료 2% + 결제수수료 3.6% 기준). 실제 요율은 카테고리·결제수단·계약에 따라 다릅니다.' },
    coupang: { fee: 10.8, pay: 0, ret: 3.0, note: '쿠팡 예시값 (판매수수료 10.8% 기준). 실제 요율은 카테고리·판매자 유형에 따라 다릅니다.' },
    own: { fee: 0, pay: 2.5, ret: 1.0, note: '자사몰 예시값 (PG 결제수수료 2.5% 기준). 실제 요율은 PG 계약에 따라 다릅니다.' }
  };

  function recalc() {
    try {
      var result = C.margin({
        price: UI.num('mg-price'),
        cost: UI.num('mg-cost'),
        packaging: UI.num('mg-packaging'),
        shipping: UI.num('mg-shipping'),
        other: UI.num('mg-other'),
        feeRate: UI.num('mg-fee'),
        payRate: UI.num('mg-pay'),
        returnRate: UI.num('mg-return'),
        adRate: UI.num('mg-ad'),
        targetMargin: UI.num('mg-target', 15),
        monthlyQty: UI.num('mg-qty')
      });

      UI.hideError('mg-error');

      // 상태 배지
      var badge = UI.byId('mg-status');
      if (badge) {
        badge.textContent = result.statusLabel;
        badge.className = 'badge ' + (result.status === 'good' ? 'badge-ok' : result.status === 'caution' ? 'badge-warn' : 'badge-bad');
      }

      var profitEl = UI.byId('mg-profit');
      if (profitEl) {
        profitEl.textContent = UI.fmtSignedWon(result.netProfit);
        profitEl.className = 'result-value ' + (result.netProfit > 0 ? 'is-ok' : result.netProfit < 0 ? 'is-bad' : 'is-warn');
      }
      UI.setText('mg-summary', '개당 순이익 기준 마진율 ' + UI.fmtPct(result.marginRate) + ' · 목표 마진율 ' + UI.fmtPct(result.targetMargin));

      UI.setText('mg-margin', UI.fmtPct(result.marginRate));
      UI.setText('mg-total-cost', UI.fmtWon(result.totalCost));
      UI.setText('mg-bep-price', UI.fmtWon(result.bepPrice));
      UI.setText('mg-bep-roas', result.bepRoas === null ? '—' : UI.fmtPct(result.bepRoas));
      UI.setText('mg-target-price', result.targetPrice === null ? '달성 불가' : UI.fmtWon(result.targetPrice));
      UI.setText('mg-monthly', result.monthlyQty > 0 ? UI.fmtSignedWon(result.monthlyProfit) : '—');
      UI.setText('mg-monthly-note', result.monthlyQty > 0 ? '월 ' + UI.fmtNum(result.monthlyQty) + '개 판매 가정' : '월 판매 수량을 입력해 보세요');

      var html = '';
      html += '<li>판매가: <strong>' + UI.fmtWon(result.price) + '</strong></li>';
      html += '<li>원가 합계(매입+포장+배송+기타): <strong>' + UI.fmtWon(result.baseCost) + '</strong></li>';
      html += '<li>판매 수수료: ' + UI.fmtWon(result.fee) + ' · 결제 수수료: ' + UI.fmtWon(result.pay) + '</li>';
      html += '<li>반품 충당: ' + UI.fmtWon(result.returns) + ' · 광고비: ' + UI.fmtWon(result.ad) + '</li>';
      html += '<li>총비용: <strong>' + UI.fmtWon(result.totalCost) + '</strong> → 개당 순이익 <strong>' + UI.fmtSignedWon(result.netProfit) + '</strong></li>';
      UI.setHTML('mg-breakdown', html);

      if (result.bepRoas === null) {
        UI.setText('mg-roas-explain', '광고비를 제외한 공헌이익이 0 이하라 광고로 손익분기를 맞출 수 없습니다. 판매가·원가·수수료를 먼저 점검하세요.');
      } else if (result.currentRoas === null) {
        UI.setText('mg-roas-explain', '손익분기 ROAS ' + UI.fmtPct(result.bepRoas) + ': 광고 100원을 쓸 때 광고로 발생한 매출이 ' + UI.fmtWon(result.bepRoas) + ' 이상이어야 본전입니다. (광고비율을 입력하면 현재 ROAS와 비교해 드립니다)');
      } else {
        UI.setText('mg-roas-explain', '손익분기 ROAS ' + UI.fmtPct(result.bepRoas) + ' vs 현재 광고비율 기준 ROAS ' + UI.fmtPct(result.currentRoas) + ' → ' + (result.currentRoas >= result.bepRoas ? '현재 광고비 수준에서 흑자 예상' : '현재 광고비 수준에서는 적자 예상'));
      }

      if (!suppressSave) {
        UI.save(KEY, stateFromDom());
      }
    } catch (err) {
      UI.showError('mg-error', err.message);
      UI.setText('mg-profit', '—');
      var badgeEl = UI.byId('mg-status');
      if (badgeEl) {
        badgeEl.textContent = '입력 확인';
        badgeEl.className = 'badge badge-warn';
      }
      UI.setText('mg-summary', '입력값을 확인해 주세요.');
      UI.setText('mg-margin', '—');
      UI.setText('mg-total-cost', '—');
      UI.setText('mg-bep-price', '—');
      UI.setText('mg-bep-roas', '—');
      UI.setText('mg-target-price', '—');
      UI.setText('mg-monthly', '—');
      UI.setHTML('mg-breakdown', '');
      UI.setText('mg-roas-explain', '');
    }
  }

  function stateFromDom() {
    var state = {};
    IDS.forEach(function (id) {
      state[id] = UI.val(id);
    });
    return state;
  }

  function applyPreset(name) {
    var preset = PRESETS[name];
    if (!preset) return;
    var set = function (id, value) {
      var el = UI.byId(id);
      if (el) el.value = String(value);
    };
    set('mg-fee', preset.fee);
    set('mg-pay', preset.pay);
    set('mg-return', preset.ret);
    UI.setText('mg-preset-note', preset.note);
    recalc();
  }

  function reset() {
    if (defaults) UI.restoreDefaults(defaults);
    UI.clear(KEY);
    UI.setText('mg-preset-note', '수수료율은 직접 수정할 수 있습니다. 정확한 요율은 판매 채널의 계약·카테고리 요율표를 확인하세요.');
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
    ['smartstore', 'coupang', 'own'].forEach(function (name) {
      UI.on('mg-preset-' + name, 'click', function () {
        applyPreset(name);
      });
    });
    UI.on('mg-reset', 'click', reset);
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
  global.P2Pages.margin = { init: init, recalc: recalc };
})(typeof window !== 'undefined' ? window : globalThis);

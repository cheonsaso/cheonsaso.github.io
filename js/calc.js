/*
 * 천사소 계산소 – 순수 계산 로직 (DOM/브라우저 의존성 없음)
 * 브라우저에서는 window.P2Calc, Node 테스트에서는 require()로 사용합니다.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.P2Calc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------------------------------------------------------------- 공통 유틸 */

  function num(v, defaultValue) {
    if (v === undefined || v === null || v === '') {
      return defaultValue === undefined ? 0 : defaultValue;
    }
    var n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s원%]/g, ''));
    return isFinite(n) ? n : NaN;
  }

  function requireFinite(value, name) {
    if (!isFinite(value) || isNaN(value)) {
      throw new Error(name + ' 값을 숫자로 입력해 주세요.');
    }
    return value;
  }

  function requireNonNegative(value, name) {
    requireFinite(value, name);
    if (value < 0) {
      throw new Error(name + '은(는) 0원 이상으로 입력해 주세요.');
    }
    return value;
  }

  function roundTo(value, unit) {
    return Math.round(value / unit) * unit;
  }

  function ceilTo(value, unit) {
    if (!(unit > 0)) {
      return Math.ceil(value - 1e-9);
    }
    return Math.ceil(value / unit - 1e-9) * unit;
  }

  /* ---------------------------------------------------------------- 1. 경조사비 */

  // 관계별 기준 금액(원). 결혼·장례·돌잔치. 참고용 예시값이며 사용자가 엑셀에서 조정할 수 있습니다.
  var GIFT_RELATIONS = {
    colleague: { label: '직장 동료', wedding: 70000, funeral: 70000, dol: 50000 },
    friend: { label: '친구 · 동창', wedding: 100000, funeral: 100000, dol: 50000 },
    bestfriend: { label: '절친한 친구', wedding: 200000, funeral: 100000, dol: 100000 },
    closefamily: { label: '가까운 친척', wedding: 200000, funeral: 100000, dol: 100000 },
    farfamily: { label: '먼 친척', wedding: 100000, funeral: 50000, dol: 50000 },
    senior: { label: '상사 · 선배', wedding: 100000, funeral: 100000, dol: 50000 },
    junior: { label: '후배 · 부하직원', wedding: 100000, funeral: 50000, dol: 50000 },
    neighbor: { label: '이웃 · 지인', wedding: 50000, funeral: 50000, dol: 30000 }
  };

  var GIFT_EVENTS = {
    wedding: { label: '결혼 (축의금)' },
    funeral: { label: '장례 (조의금)' },
    dol: { label: '돌잔치 (축의금)' }
  };

  var GIFT_MIN = 30000;

  function giftMoney(input) {
    var i = input || {};
    var relation = GIFT_RELATIONS[i.relation];
    if (!relation) {
      throw new Error('관계를 선택해 주세요.');
    }
    var eventKey = i.event;
    if (!GIFT_EVENTS[eventKey]) {
      throw new Error('행사 종류를 선택해 주세요.');
    }
    var attendees = num(i.attendees, 1);
    if (!isFinite(attendees) || attendees < 1) {
      attendees = 1;
    }
    attendees = Math.min(10, Math.floor(attendees));
    var meal = i.meal !== false && i.meal !== 'false' && i.meal !== 'no';

    var base = relation[eventKey];
    var steps = [
      { label: '기준액 (' + relation.label + ' · ' + GIFT_EVENTS[eventKey].label + ')', value: base }
    ];

    var afterMeal = base;
    if (eventKey === 'funeral') {
      steps.push({ label: '장례는 식사 여부와 관계없이 기준액 유지', value: afterMeal });
    } else if (!meal) {
      afterMeal = Math.max(GIFT_MIN, roundTo(base * 0.8, 10000));
      steps.push({ label: '식사 미포함 (×0.8, 1만 원 단위)', value: afterMeal });
    } else {
      steps.push({ label: '식사 포함 (기준액 유지)', value: afterMeal });
    }

    var factor = 1 + 0.5 * (attendees - 1);
    var afterAttendees = Math.max(GIFT_MIN, roundTo(afterMeal * factor, 10000));
    if (attendees > 1) {
      steps.push({ label: '동반 ' + attendees + '인 (×' + factor.toFixed(1) + ', 1만 원 단위)', value: afterAttendees });
    }

    var recommended = Math.max(GIFT_MIN, afterAttendees);
    if (recommended !== afterAttendees) {
      steps.push({ label: '최소 권장액 30,000원 적용', value: recommended });
    }

    var min = Math.max(GIFT_MIN, recommended - 10000);
    var max = recommended + 10000;

    return {
      relation: i.relation,
      relationLabel: relation.label,
      event: eventKey,
      eventLabel: GIFT_EVENTS[eventKey].label,
      meal: meal,
      attendees: attendees,
      base: base,
      recommended: recommended,
      min: min,
      max: max,
      steps: steps
    };
  }

  // 받은 내역 / 낸 내역 대조. rows: [{name, received, given}]
  function giftLedger(rows) {
    var list = Array.isArray(rows) ? rows : [];
    var totalReceived = 0;
    var totalGiven = 0;
    var people = [];
    var count = 0;

    for (var idx = 0; idx < list.length; idx++) {
      var row = list[idx] || {};
      var name = String(row.name === undefined || row.name === null ? '' : row.name).trim();
      var received = num(row.received, 0);
      var given = num(row.given, 0);
      if (!isFinite(received) || received < 0) received = 0;
      if (!isFinite(given) || given < 0) given = 0;
      if (!name && received === 0 && given === 0) continue;
      count += 1;
      totalReceived += received;
      totalGiven += given;
      people.push({
        name: name || '(이름 없음)',
        received: received,
        given: given,
        diff: received - given
      });
    }

    people.sort(function (a, b) {
      return Math.abs(b.diff) - Math.abs(a.diff);
    });

    return {
      count: count,
      totalReceived: totalReceived,
      totalGiven: totalGiven,
      diff: totalReceived - totalGiven,
      people: people
    };
  }

  /* ---------------------------------------------------------------- 2. 마진 */

  function margin(input) {
    var i = input || {};
    var price = requireFinite(num(i.price), '판매가');
    if (price <= 0) {
      throw new Error('판매가를 1원 이상 입력해 주세요.');
    }
    var cost = requireNonNegative(num(i.cost), '매입원가');
    var packaging = requireNonNegative(num(i.packaging), '포장비');
    var shipping = requireNonNegative(num(i.shipping), '배송비');
    var other = requireNonNegative(num(i.other), '기타 비용');
    var feeRate = requireNonNegative(num(i.feeRate), '판매 수수료율');
    var payRate = requireNonNegative(num(i.payRate), '결제 수수료율');
    var returnRate = requireNonNegative(num(i.returnRate), '반품 충당률');
    var adRate = requireNonNegative(num(i.adRate), '광고비율');
    var targetMargin = requireNonNegative(num(i.targetMargin, 15), '목표 마진율');
    var monthlyQty = requireNonNegative(num(i.monthlyQty, 0), '월 판매 수량');

    var varRate = (feeRate + payRate + returnRate + adRate) / 100;
    if (varRate >= 1) {
      throw new Error('수수료·반품·광고 비율의 합계가 100% 이상입니다. 비율을 다시 확인해 주세요.');
    }

    var baseCost = cost + packaging + shipping + other;
    var fee = price * feeRate / 100;
    var pay = price * payRate / 100;
    var returns = price * returnRate / 100;
    var ad = price * adRate / 100;
    var totalCost = baseCost + fee + pay + returns + ad;
    var netProfit = price - totalCost;
    var marginRate = netProfit / price * 100;

    // 손익분기 판매가: 원가 + 변동비를 모두 회수하는 최소 판매가
    var bepPriceRaw = baseCost / (1 - varRate);
    var bepPrice = ceilTo(bepPriceRaw, 10);

    // 손익분기 ROAS(%): 광고비를 제외한 공헌이익으로 계산
    var contributionBeforeAd = price - baseCost - fee - pay - returns;
    var bepRoas = contributionBeforeAd > 0 ? price / contributionBeforeAd * 100 : null;
    var currentRoas = ad > 0 ? price / ad * 100 : null;

    // 목표 마진율 역산 판매가
    var targetDenom = 1 - varRate - targetMargin / 100;
    var targetPrice = targetDenom > 0 ? ceilTo(baseCost / targetDenom, 10) : null;

    var status = 'good';
    var statusLabel = '양호';
    if (netProfit <= 0) {
      status = 'loss';
      statusLabel = '적자';
    } else if (marginRate < targetMargin) {
      status = 'caution';
      statusLabel = '주의';
    }

    return {
      price: price,
      baseCost: baseCost,
      fee: fee,
      pay: pay,
      returns: returns,
      ad: ad,
      variableRate: varRate * 100,
      totalCost: totalCost,
      netProfit: netProfit,
      marginRate: marginRate,
      bepPrice: bepPrice,
      bepPriceRaw: bepPriceRaw,
      bepRoas: bepRoas,
      currentRoas: currentRoas,
      targetMargin: targetMargin,
      targetPrice: targetPrice,
      monthlyQty: monthlyQty,
      monthlyProfit: netProfit * monthlyQty,
      status: status,
      statusLabel: statusLabel
    };
  }

  // 목표 마진율을 만족하는 권장 판매가만 빠르게 계산
  function priceForTargetMargin(input) {
    var i = input || {};
    var baseCost = requireNonNegative(num(i.cost), '매입원가') +
      requireNonNegative(num(i.packaging), '포장비') +
      requireNonNegative(num(i.shipping), '배송비') +
      requireNonNegative(num(i.other), '기타 비용');
    var feeRate = requireNonNegative(num(i.feeRate), '판매 수수료율');
    var payRate = requireNonNegative(num(i.payRate), '결제 수수료율');
    var returnRate = requireNonNegative(num(i.returnRate), '반품 충당률');
    var adRate = requireNonNegative(num(i.adRate), '광고비율');
    var targetMargin = requireNonNegative(num(i.targetMargin, 15), '목표 마진율');
    var denom = 1 - (feeRate + payRate + returnRate + adRate) / 100 - targetMargin / 100;
    if (denom <= 0) {
      return null;
    }
    return ceilTo(baseCost / denom, 10);
  }

  /* ---------------------------------------------------------------- 3. 가계부 */

  function futureValue(monthly, months, annualReturnPct) {
    var r = (annualReturnPct || 0) / 100 / 12;
    if (months <= 0) return 0;
    if (Math.abs(r) < 1e-12) {
      return monthly * months;
    }
    return monthly * (Math.pow(1 + r, months) - 1) / r;
  }

  function budget(input) {
    var i = input || {};
    var income = requireFinite(num(i.income), '월 실수입');
    if (income <= 0) {
      throw new Error('월 실수입(세후)을 1원 이상 입력해 주세요.');
    }

    var fixedItems = [
      { key: 'housing', label: '주거비 (월세·대출)', value: requireNonNegative(num(i.housing), '주거비') },
      { key: 'telecom', label: '통신·구독료', value: requireNonNegative(num(i.telecom), '통신·구독료') },
      { key: 'insurance', label: '보험료', value: requireNonNegative(num(i.insurance), '보험료') },
      { key: 'transport', label: '교통비', value: requireNonNegative(num(i.transport), '교통비') },
      { key: 'otherFixed', label: '기타 고정비', value: requireNonNegative(num(i.otherFixed), '기타 고정비') }
    ];
    var variableItems = [
      { key: 'food', label: '식비·장보기', value: requireNonNegative(num(i.food), '식비') },
      { key: 'outings', label: '외식·문화·취미', value: requireNonNegative(num(i.outings), '외식·문화비') },
      { key: 'shopping', label: '쇼핑·생활용품', value: requireNonNegative(num(i.shopping), '쇼핑·생활용품비') },
      { key: 'otherVariable', label: '기타 변동비', value: requireNonNegative(num(i.otherVariable), '기타 변동비') }
    ];
    var saving = requireNonNegative(num(i.saving), '월 저축·투자액');
    var annualReturn = requireNonNegative(num(i.annualReturn), '연 수익률');
    if (annualReturn > 50) {
      throw new Error('연 수익률은 50% 이하로 입력해 주세요.');
    }

    var fixedTotal = fixedItems.reduce(function (s, it) { return s + it.value; }, 0);
    var variableTotal = variableItems.reduce(function (s, it) { return s + it.value; }, 0);
    var expenseTotal = fixedTotal + variableTotal;
    var totalOutflow = expenseTotal + saving;
    var leftover = income - totalOutflow;

    var fixedRatio = fixedTotal / income * 100;
    var variableRatio = variableTotal / income * 100;
    var expenseRatio = expenseTotal / income * 100;
    var savingRate = saving / income * 100;

    var fv1 = futureValue(saving, 12, annualReturn);
    var fv3 = futureValue(saving, 36, annualReturn);
    var principal1 = saving * 12;
    var principal3 = saving * 36;

    // 저축률 10%p 상향 시나리오
    var extraMonthly = income * 0.10;
    var fv3WithExtra = futureValue(saving + extraMonthly, 36, annualReturn);
    var fv3ExtraOnly = fv3WithExtra - fv3;

    // 20% 권장 저축 달성 시
    var guideSaving = income * 0.20;
    var guideFv3 = futureValue(guideSaving, 36, annualReturn);

    var barBase = Math.max(income, totalOutflow, 1);
    var bar = {
      fixed: fixedTotal / barBase * 100,
      variable: variableTotal / barBase * 100,
      saving: saving / barBase * 100,
      leftover: Math.max(0, leftover) / barBase * 100
    };

    var messages = [];
    if (leftover < 0) {
      messages.push({ type: 'bad', text: '월 지출과 저축의 합이 수입보다 ' + Math.round(-leftover).toLocaleString('ko-KR') + '원 많습니다. 변동비나 저축액을 조정해 보세요.' });
    } else if (leftover > 0) {
      messages.push({ type: 'info', text: '지출과 저축 외에 남는 여유자금이 월 ' + Math.round(leftover).toLocaleString('ko-KR') + '원 있습니다.' });
    }
    if (fixedRatio > 50) {
      messages.push({ type: 'warn', text: '고정비 비율이 ' + fixedRatio.toFixed(1) + '%로 높은 편입니다. 통신·구독·보험 같은 고정비부터 점검해 보세요. (일반적으로 50% 이하 권장)' });
    }
    if (savingRate < 10) {
      messages.push({ type: 'warn', text: '저축률이 ' + savingRate.toFixed(1) + '%입니다. 먼저 수입의 10%를 자동이체로 떼어 두는 것부터 시작해 보세요.' });
    } else if (savingRate >= 20) {
      messages.push({ type: 'ok', text: '저축률 ' + savingRate.toFixed(1) + '%로 권장 수준(20%) 이상입니다.' });
    } else {
      messages.push({ type: 'info', text: '저축률 ' + savingRate.toFixed(1) + '%입니다. 20%까지 올리면 3년 뒤 자산이 더 늘어납니다.' });
    }

    return {
      income: income,
      fixedItems: fixedItems,
      variableItems: variableItems,
      fixedTotal: fixedTotal,
      variableTotal: variableTotal,
      expenseTotal: expenseTotal,
      totalOutflow: totalOutflow,
      leftover: leftover,
      fixedRatio: fixedRatio,
      variableRatio: variableRatio,
      expenseRatio: expenseRatio,
      saving: saving,
      savingRate: savingRate,
      annualReturn: annualReturn,
      fv1: fv1,
      fv3: fv3,
      principal1: principal1,
      principal3: principal3,
      interest1: fv1 - principal1,
      interest3: fv3 - principal3,
      extraMonthly: extraMonthly,
      fv3WithExtra: fv3WithExtra,
      fv3ExtraOnly: fv3ExtraOnly,
      guideSaving: guideSaving,
      guideFv3: guideFv3,
      bar: bar,
      messages: messages
    };
  }

  /* ---------------------------------------------------------------- 4. 자영업 손익 */

  function profit(input) {
    var i = input || {};
    var revenue = requireFinite(num(i.revenue), '월 매출');
    if (revenue <= 0) {
      throw new Error('월 매출(공급가)을 1원 이상 입력해 주세요.');
    }
    var cogs = requireNonNegative(num(i.cogs), '재료비·매입 변동비');
    var labor = requireNonNegative(num(i.labor), '인건비');
    var rent = requireNonNegative(num(i.rent), '임차료');
    var utilities = requireNonNegative(num(i.utilities), '공과금·통신비');
    var ads = requireNonNegative(num(i.ads), '광고·홍보비');
    var other = requireNonNegative(num(i.other), '기타 고정비');
    var purchase = requireNonNegative(num(i.purchase), '월 매입액');
    var withholdingBase = requireNonNegative(num(i.withholdingBase), '인적용역 지급액');
    var withholdingType = i.withholdingType === 'exempt' ? 'exempt' : 'general';
    var targetProfit = requireNonNegative(num(i.targetProfit), '목표 월 순이익');

    var variableCost = cogs;
    var fixedCost = labor + rent + utilities + ads + other;
    var totalCost = variableCost + fixedCost;
    var operatingProfit = revenue - totalCost;
    var profitRate = operatingProfit / revenue * 100;
    var contributionMargin = revenue - variableCost;
    var contributionRate = contributionMargin / revenue; // 0~1

    var bepRevenue = contributionRate > 0 ? fixedCost / contributionRate : null;
    var targetRevenue = contributionRate > 0 ? (fixedCost + targetProfit) / contributionRate : null;

    // 참고용 부가세 단순 추정 (일반과세자, 공급가 기준 10% 매출세액 - 매입세액)
    var vatSales = revenue * 0.1;
    var vatPurchase = purchase * 0.1;
    var vatMonthly = vatSales - vatPurchase;
    var vatHalfYear = vatMonthly * 6;

    // 참고용 원천징수 추정: 2027.1.1 이후 지급분 인적용역 일반 2.2%, 의료보건·보험모집 등 3.3% 유지
    var withholdingRate = withholdingType === 'exempt' ? 3.3 : 2.2;
    var incomeTaxRate = withholdingType === 'exempt' ? 3.0 : 2.0;
    var incomeTax = withholdingBase * incomeTaxRate / 100;
    var localIncomeTax = incomeTax * 0.1;
    var withholding = incomeTax + localIncomeTax;

    var status = 'good';
    var statusLabel = '흑자';
    if (operatingProfit < 0) {
      status = 'loss';
      statusLabel = '적자';
    } else if (profitRate < 10) {
      status = 'caution';
      statusLabel = '주의';
    }

    return {
      revenue: revenue,
      cogs: cogs,
      variableCost: variableCost,
      fixedCost: fixedCost,
      totalCost: totalCost,
      operatingProfit: operatingProfit,
      profitRate: profitRate,
      contributionMargin: contributionMargin,
      contributionRate: contributionRate * 100,
      bepRevenue: bepRevenue,
      targetProfit: targetProfit,
      targetRevenue: targetRevenue,
      vatSales: vatSales,
      vatPurchase: vatPurchase,
      vatMonthly: vatMonthly,
      vatHalfYear: vatHalfYear,
      withholdingBase: withholdingBase,
      withholdingType: withholdingType,
      withholdingRate: withholdingRate,
      incomeTax: incomeTax,
      localIncomeTax: localIncomeTax,
      withholding: withholding,
      annualRevenue: revenue * 12,
      annualProfit: operatingProfit * 12,
      status: status,
      statusLabel: statusLabel
    };
  }

  /* ---------------------------------------------------------------- 5. 재고·발주 */

  function inventory(input) {
    var i = input || {};
    var dailySales = requireFinite(num(i.dailySales), '일평균 판매량');
    if (dailySales <= 0) {
      throw new Error('일평균 판매량을 0보다 크게 입력해 주세요.');
    }
    var leadTime = requireNonNegative(num(i.leadTime, 7), '리드타임');
    var safetyDays = requireNonNegative(num(i.safetyDays, 7), '안전재고 일수');
    var currentStock = requireNonNegative(num(i.currentStock), '현재고');
    var incoming = requireNonNegative(num(i.incoming), '입고 예정 수량');
    var cycleDays = requireNonNegative(num(i.cycleDays, 30), '발주 주기');
    var packUnit = requireFinite(num(i.packUnit, 1), '발주 단위');
    if (packUnit < 1) {
      throw new Error('발주 단위는 1 이상으로 입력해 주세요.');
    }

    var safetyStockRaw = dailySales * safetyDays;
    var safetyStock = Math.ceil(safetyStockRaw - 1e-9);
    var ropRaw = dailySales * leadTime + safetyStockRaw;
    var rop = Math.ceil(ropRaw - 1e-9);
    var available = currentStock + incoming;
    var targetStockRaw = dailySales * (leadTime + cycleDays) + safetyStockRaw;
    var targetStock = Math.ceil(targetStockRaw - 1e-9);

    var needOrder = available <= ropRaw + 1e-9;
    var reorderRaw = targetStockRaw - available;
    var orderQty = needOrder && reorderRaw > 0 ? ceilTo(reorderRaw, packUnit) : 0;
    var orderCases = packUnit > 0 ? orderQty / packUnit : 0;

    var stockDays = available / dailySales;
    var stockoutRisk = stockDays < leadTime;
    var daysUntilRop = needOrder ? 0 : Math.max(0, (available - ropRaw) / dailySales);

    var status = 'ok';
    var statusLabel = '여유';
    if (available <= 0) {
      status = 'stockout';
      statusLabel = '품절';
    } else if (stockoutRisk) {
      status = 'risk';
      statusLabel = '품절 위험';
    } else if (needOrder) {
      status = 'order';
      statusLabel = '발주 필요';
    }

    return {
      dailySales: dailySales,
      leadTime: leadTime,
      safetyDays: safetyDays,
      safetyStockRaw: safetyStockRaw,
      safetyStock: safetyStock,
      ropRaw: ropRaw,
      rop: rop,
      currentStock: currentStock,
      incoming: incoming,
      available: available,
      cycleDays: cycleDays,
      packUnit: packUnit,
      targetStock: targetStock,
      needOrder: needOrder,
      reorderRaw: reorderRaw,
      orderQty: orderQty,
      orderCases: orderCases,
      stockDays: stockDays,
      stockoutRisk: stockoutRisk,
      daysUntilRop: daysUntilRop,
      coverageAfterOrderDays: (available + orderQty) / dailySales,
      status: status,
      statusLabel: statusLabel
    };
  }

  return {
    // utils (테스트·페이지 공용)
    num: num,
    roundTo: roundTo,
    ceilTo: ceilTo,
    futureValue: futureValue,
    // tables
    GIFT_RELATIONS: GIFT_RELATIONS,
    GIFT_EVENTS: GIFT_EVENTS,
    // calculators
    giftMoney: giftMoney,
    giftLedger: giftLedger,
    margin: margin,
    priceForTargetMargin: priceForTargetMargin,
    budget: budget,
    profit: profit,
    inventory: inventory
  };
});

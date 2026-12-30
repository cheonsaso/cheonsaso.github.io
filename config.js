/*
 * 천사소 계산소 – 사이트 공통 설정 (Single Source of Truth)
 * ---------------------------------------------------------
 * 이 파일의 주소만 바꾸면 전체 계산기 페이지의 CTA 버튼·링크가 한 번에 갱신됩니다.
 *
 *  - 값이 "TODO_"로 시작하면 "준비 중" 상태로 표시되고 링크가 비활성화됩니다.
 *  - 실제 주소가 확정되면 해당 문자열을 실제 URL로 바꾸기만 하면 됩니다.
 *  - siteUrl(사이트 주소)은 배포 후 tools/set_site_url.py 로도 일괄 변경할 수 있습니다.
 */
(function (global) {
  'use strict';

  var config = {
    brand: {
      name: '천사소 계산소',
      shortName: '천사소',
      tagline: '돈 계산 3초면 끝, 무료 생활 계산기',
      // 문의 메일 (선택). 비워 두면 화면에 표시하지 않습니다.
      email: ''
    },

    // 배포 도메인 (예: https://cheonsaso.github.io/calculators 또는 https://calculators.pages.dev)
    // 하위 경로 없이 루트로 배포하는 것을 기준으로 작성했습니다.
    siteUrl: 'https://cheonsaso.github.io',

    // 뉴스레터(메일리 베이직 무료 플랜 기준으로 제작됨)
    // 2026-12-30 개설 확인된 메일리 채널 주소(HTTP 200). 임의 하위 경로 없이 채널 대표 주소만 사용.
    newsletter: {
      name: '생활 세금·지원금 위클리',
      subscribeUrl: 'https://maily.so/cheonsaso',
      archiveUrl: 'https://maily.so/cheonsaso',
      issueCount: '매주 수요일 아침'
    },

    // 리틀리 스토어 (수수료 8.69%, 2026년 12월 기준 사용자 확인값)
    // 2026-12-30 사용자 제공 주소. 개별 상품 URL이 확정되면 products.*.littlyUrl을 교체 예정
    // (그 전까지는 products.*.littlyUrl도 스토어 대표 주소로 연결).
    littly: {
      storeUrl: 'https://litt.ly/cheonsaso'
    },

    // 크몽 전문가 프로필·스토어 (허브 페이지의 ‘크몽에서 전체 보기’ 버튼용)
    kmong: {
      profileUrl: 'TODO_KMONG_PROFILE_URL'
    },

    // 크몽 1일차 5종과 1:1 매칭되는 엑셀 상품
    products: {
      'gift-money': {
        name: '경조사비(축의금·조의금) 올인원 엑셀',
        kmongUrl: 'TODO_KMONG_GIFT_MONEY_URL',
        littlyUrl: 'https://litt.ly/cheonsaso/sale/wXTQA6M',
        features: ['받은 내역·낸 내역·상호 대조 시트', '관계별 권장 금액 설정표', '답례 체크 · A4 인쇄 요약']
      },
      'margin': {
        name: '스마트스토어·쿠팡 마진정산 엑셀',
        kmongUrl: 'TODO_KMONG_MARGIN_URL',
        littlyUrl: 'https://litt.ly/cheonsaso/sale/DfDfz64',
        features: ['채널별 수수료율 설정 시트', '개당 순이익 · 손익분기 ROAS 자동 계산', '월별 정산장부 · 대시보드 차트']
      },
      'budget': {
        name: '2027 만년형 가계부·자산관리 엑셀',
        kmongUrl: 'TODO_KMONG_BUDGET_URL',
        littlyUrl: 'https://litt.ly/cheonsaso/sale/uejn6Ab',
        features: ['거래내역 1,000행 · 월별 자동 집계', '예산 초과 알림 · 고정비 구독 관리', '대시보드 차트 · 만년형(연도 변경 가능)']
      },
      'profit': {
        name: '자영업 손익·간편장부 엑셀',
        kmongUrl: 'TODO_KMONG_PROFIT_URL',
        littlyUrl: 'https://litt.ly/cheonsaso/sale/0ZD4KLd',
        features: ['월별 손익계산서(P&L) · 누적 순이익', '항목별 지출 비중 집계', '참고용 부가세·원천징수 추정 시트']
      },
      'inventory': {
        name: '엑셀 재고 입출고·발주알림',
        kmongUrl: 'TODO_KMONG_INVENTORY_URL',
        littlyUrl: 'https://litt.ly/cheonsaso/sale/pkA5GFy',
        features: ['품목 마스터 · 입출고 자동 집계', '안전재고 미달 시 발주필요 알림', '권장 발주수량 · 재고자산 평가액']
      }
    },

    // 쿠팡 파트너스 (제휴 링크). enabled를 true로 바꾸고 url을 채우면 페이지 하단에 표시됩니다.
    coupang: {
      enabled: false,
      disclosure: '이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
      items: [
        { label: '창업·부업 추천도서', title: '상품 링크를 config.js에서 입력하세요', url: 'TODO_COUPANG_PARTNERS_URL' }
      ]
    }
  };

  global.SITE_CONFIG = config;
})(typeof window !== 'undefined' ? window : globalThis);

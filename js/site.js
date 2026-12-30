/*
 * 천사소 계산소 – 사이트 공통 동작
 *  - config.js(SITE_CONFIG)의 주소를 모든 CTA 버튼에 반영
 *  - 값이 "TODO_"로 시작하면 "준비 중" 상태로 비활성화
 *  - 쿠팡 파트너스 박스 표시/숨김, 브랜드명·연도 표시, 인쇄 버튼
 */
(function (global) {
  'use strict';

  function config() {
    return global.SITE_CONFIG || {};
  }

  function isPending(url) {
    if (!url || typeof url !== 'string') return true;
    var trimmed = url.trim();
    if (!trimmed) return true;
    if (/^TODO/i.test(trimmed)) return true;
    if (trimmed === '#' || /YOUR-SITE\.example/i.test(trimmed)) return true;
    return false;
  }

  function resolveKey(key) {
    var cfg = config();
    var parts = String(key || '').split(':');
    try {
      if (parts[0] === 'newsletter' && parts[1] === 'archive') {
        return cfg.newsletter && cfg.newsletter.archiveUrl;
      }
      if (parts[0] === 'newsletter') {
        return cfg.newsletter && cfg.newsletter.subscribeUrl;
      }
      if (parts[0] === 'littly' && parts[1] === 'store') {
        return cfg.littly && cfg.littly.storeUrl;
      }
      if (parts[0] === 'kmong' && parts[1] === 'profile') {
        return cfg.kmong && cfg.kmong.profileUrl;
      }
      if (parts[0] === 'product') {
        var product = cfg.products && cfg.products[parts[1]];
        if (!product) return '';
        if (parts[2] === 'littly') return product.littlyUrl;
        return product.kmongUrl;
      }
      if (parts[0] === 'coupang') {
        var index = Number(parts[1] || 0);
        var item = cfg.coupang && cfg.coupang.items && cfg.coupang.items[index];
        return item ? item.url : '';
      }
    } catch (e) {
      return '';
    }
    return '';
  }

  function setPending(el, pending) {
    if (pending) {
      el.classList.add('is-pending');
      el.setAttribute('aria-disabled', 'true');
      el.removeAttribute('href');
      el.setAttribute('href', '#');
      el.setAttribute('tabindex', '-1');
      if (typeof el.addEventListener === 'function') {
        el.addEventListener('click', function (event) {
          if (typeof event.preventDefault === 'function') event.preventDefault();
        });
      }
    } else {
      el.classList.remove('is-pending');
      el.removeAttribute('aria-disabled');
      el.removeAttribute('tabindex');
    }
  }

  function applyLinks() {
    var links = document.querySelectorAll('[data-link]');
    for (var i = 0; i < links.length; i++) {
      var el = links[i];
      var url = resolveKey(el.getAttribute('data-link'));
      var pending = isPending(url);
      setPending(el, pending);
      if (!pending) {
        el.setAttribute('href', url);
        if (/^https?:\/\//i.test(url)) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }
    }
  }

  function applyCoupang() {
    var boxes = document.querySelectorAll('[data-coupang-box]');
    if (!boxes.length) return;
    var cfg = config();
    var enabled = !!(cfg.coupang && cfg.coupang.enabled);
    var i;
    for (i = 0; i < boxes.length; i++) {
      boxes[i].hidden = !enabled;
    }
    if (!enabled) return;
    var disclosure = cfg.coupang.disclosure || '';
    var items = cfg.coupang.items || [];
    var disclosureEls = document.querySelectorAll('[data-coupang-disclosure]');
    for (i = 0; i < disclosureEls.length; i++) disclosureEls[i].textContent = disclosure;
    var titleEls = document.querySelectorAll('[data-coupang-title]');
    for (i = 0; i < titleEls.length; i++) {
      var item = items[i] || items[0];
      titleEls[i].textContent = item ? (item.title || item.label || '추천 상품') : '추천 상품';
    }
    // 링크는 [data-link="coupang:0"] 로 applyLinks()가 처리합니다.
  }

  function applyBrand() {
    var cfg = config();
    var brandName = (cfg.brand && cfg.brand.name) || '천사소 계산소';
    var newsletterName = (cfg.newsletter && cfg.newsletter.name) || '';
    var brandEls = document.querySelectorAll('[data-brand-name]');
    var i;
    for (i = 0; i < brandEls.length; i++) brandEls[i].textContent = brandName;
    var newsEls = document.querySelectorAll('[data-newsletter-name]');
    for (i = 0; i < newsEls.length; i++) newsEls[i].textContent = newsletterName;
    var yearEls = document.querySelectorAll('[data-year]');
    var year = String(new Date().getFullYear());
    for (i = 0; i < yearEls.length; i++) yearEls[i].textContent = year;
  }

  function applyActions() {
    var buttons = document.querySelectorAll('[data-action="print"]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        if (typeof global.print === 'function') global.print();
      });
    }
  }

  function init() {
    applyBrand();
    applyLinks();
    applyCoupang();
    applyActions();
  }

  global.P2Site = {
    isPending: isPending,
    resolveKey: resolveKey,
    applyLinks: applyLinks,
    applyCoupang: applyCoupang,
    applyBrand: applyBrand,
    init: init
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

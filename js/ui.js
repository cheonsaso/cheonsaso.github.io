/*
 * 천사소 계산소 – UI 도우미 (DOM 접근·숫자 포맷·자동 저장)
 */
(function (global) {
  'use strict';

  function byId(id) {
    return document.getElementById(id);
  }

  function val(id) {
    var el = byId(id);
    return el && typeof el.value === 'string' ? el.value : '';
  }

  function num(id, fallback) {
    var raw = val(id);
    if (raw === '') {
      return fallback === undefined ? 0 : fallback;
    }
    return global.P2Calc.num(raw, fallback === undefined ? 0 : fallback);
  }

  function checked(id) {
    var el = byId(id);
    return !!(el && el.checked);
  }

  function setText(id, text) {
    var el = byId(id);
    if (el) {
      el.textContent = text;
    }
  }

  function setHTML(id, html) {
    var el = byId(id);
    if (el) {
      el.innerHTML = html;
    }
  }

  function showError(id, message) {
    var el = byId(id);
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
  }

  function hideError(id) {
    var el = byId(id);
    if (!el) return;
    el.textContent = '';
    el.classList.remove('is-visible');
  }

  function formatNumber(value, digits) {
    if (!isFinite(value)) return '—';
    var d = digits === undefined ? 0 : digits;
    var fixed = Math.abs(value).toFixed(d);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var out = parts.join('.');
    if (value < 0 && Number(fixed) !== 0) {
      out = '-' + out;
    }
    return out;
  }

  function fmtWon(value) {
    if (!isFinite(value)) return '—';
    return formatNumber(Math.round(value), 0) + '원';
  }

  function fmtSignedWon(value) {
    if (!isFinite(value)) return '—';
    var rounded = Math.round(value);
    return (rounded > 0 ? '+' : '') + formatNumber(rounded, 0) + '원';
  }

  function fmtPct(value, digits) {
    if (!isFinite(value)) return '—';
    return formatNumber(value, digits === undefined ? 1 : digits) + '%';
  }

  function fmtNum(value, digits) {
    if (!isFinite(value)) return '—';
    return formatNumber(value, digits === undefined ? 0 : digits);
  }

  function addDays(baseDate, days) {
    var d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function fmtDate(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '—';
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  /* ------------------------------ 자동 저장 (localStorage) ------------------------------ */

  var STORAGE_PREFIX = 'cheonsaso:calc:';

  function save(key, state) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(state));
    } catch (e) {
      /* 사생활 보호 모드 등 저장이 막힌 환경에서는 조용히 무시 */
    }
  }

  function load(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function clear(key) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(STORAGE_PREFIX + key);
    } catch (e) {
      /* ignore */
    }
  }

  /* ------------------------------ 이벤트 ------------------------------ */

  function on(id, eventName, handler) {
    var el = byId(id);
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener(eventName, handler);
    }
  }

  function onAll(ids, events, handler) {
    var evts = Array.isArray(events) ? events : [events];
    for (var i = 0; i < ids.length; i++) {
      for (var j = 0; j < evts.length; j++) {
        on(ids[i], evts[j], handler);
      }
    }
  }

  function captureDefaults(ids) {
    var defaults = {};
    for (var i = 0; i < ids.length; i++) {
      var el = byId(ids[i]);
      if (!el) continue;
      defaults[ids[i]] = el.type === 'checkbox' ? !!el.checked : el.value;
    }
    return defaults;
  }

  function restoreDefaults(defaults) {
    Object.keys(defaults).forEach(function (id) {
      var el = byId(id);
      if (!el) return;
      if (el.type === 'checkbox') {
        el.checked = !!defaults[id];
      } else {
        el.value = defaults[id];
      }
    });
  }

  function escapeHtml(text) {
    return String(text === undefined || text === null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.P2UI = {
    byId: byId,
    val: val,
    num: num,
    checked: checked,
    setText: setText,
    setHTML: setHTML,
    showError: showError,
    hideError: hideError,
    formatNumber: formatNumber,
    fmtWon: fmtWon,
    fmtSignedWon: fmtSignedWon,
    fmtPct: fmtPct,
    fmtNum: fmtNum,
    addDays: addDays,
    fmtDate: fmtDate,
    save: save,
    load: load,
    clear: clear,
    on: on,
    onAll: onAll,
    captureDefaults: captureDefaults,
    restoreDefaults: restoreDefaults,
    escapeHtml: escapeHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);

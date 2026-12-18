import { SecurityIssue, SecurityScanReport, SeoReport } from '../types/atoms';

/**
 * Analyze HTML document for SEO completeness (Sarah | SEO Specialist)
 */
export function analyzeSeo(html: string): SeoReport {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descMatch ? descMatch[1].trim() : '';

  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const hasH1 = /<h1[\s>]/i.test(html);

  const semanticCandidates = ['header', 'main', 'section', 'nav', 'footer', 'article'];
  const semanticTags = semanticCandidates.filter((tag) =>
    new RegExp(`<${tag}[\\s>]`, 'i').test(html)
  );

  let score = 35;
  const suggestions: string[] = [];

  if (title && title.length >= 6) {
    score += 20;
  } else {
    suggestions.push('补充语义明确且不少于 6 个字符的 <title> 页面标题');
  }

  if (description && description.length >= 16) {
    score += 20;
  } else {
    suggestions.push('添加 <meta name="description"> 摘要以提升搜索结果点击率');
  }

  if (hasViewport) {
    score += 10;
  } else {
    suggestions.push('补充移动端响应式 <meta name="viewport"> 声明');
  }

  if (hasH1) {
    score += 8;
  } else {
    suggestions.push('在首屏核心视觉区提供唯一主标题 <h1>');
  }

  if (semanticTags.length >= 2) {
    score += 7;
  } else {
    suggestions.push('增加 <main>、<header>、<section> 等 HTML5 语义化地标标签');
  }

  return {
    score: Math.min(100, score),
    title: title || '未设置标题',
    description: description || '未检测到 meta description 描述',
    hasViewport,
    hasH1,
    semanticTags,
    suggestions,
  };
}

/**
 * Automatically inject missing SEO meta tags & OpenGraph tags into HTML
 */
export function autoOptimizeSeoHtml(html: string, projectName: string, summary: string): string {
  let next = html;
  const cleanSummary = (summary || `${projectName} — 由 Atoms Studio 智能体团队构建的交互式 Web 应用`).replace(
    /"/g,
    '&quot;'
  );

  if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(next)) {
    next = next.replace(/<head([^>]*)>/i, `<head$1>\n  <title>${projectName} | Official Web App</title>`);
  }
  if (!/<meta[^>]+name=["']description["']/i.test(next)) {
    next = next.replace(
      /<head([^>]*)>/i,
      `<head$1>\n  <meta name="description" content="${cleanSummary}" />`
    );
  }
  if (!/<meta[^>]+name=["']viewport["']/i.test(next)) {
    next = next.replace(
      /<head([^>]*)>/i,
      `<head$1>\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />`
    );
  }
  if (!/<meta[^>]+property=["']og:title["']/i.test(next)) {
    next = next.replace(
      /<\/head>/i,
      `  <meta property="og:title" content="${projectName}" />\n  <meta property="og:description" content="${cleanSummary}" />\n</head>`
    );
  }
  return next;
}

/**
 * Pre-publish Security Scan (aligns with help.atoms.dev/zh Publish Security Scan)
 */
export function runSecurityScan(html: string): SecurityScanReport {
  const issues: SecurityIssue[] = [];

  const skMatch = html.match(/sk-[a-zA-Z0-9]{16,}/);
  if (skMatch) {
    issues.push({
      id: 'sec-api-key',
      severity: 'high',
      label: '检测到疑似硬编码明文 API 密钥 (sk-...)',
      snippet: skMatch[0].slice(0, 10) + '********',
    });
  }

  const tokenMatch = html.match(/(api[_-]?key|secret[_-]?key|access[_-]?token)\s*[:=]\s*["'][a-zA-Z0-9_\-]{12,}["']/i);
  if (tokenMatch) {
    issues.push({
      id: 'sec-hardcoded-token',
      severity: 'high',
      label: '检测到疑似硬编码凭证赋值语句',
      snippet: tokenMatch[0].slice(0, 26) + '...',
    });
  }

  const evalMatch = html.match(/\beval\s*\(/);
  if (evalMatch) {
    issues.push({
      id: 'sec-eval',
      severity: 'medium',
      label: '检测到动态 eval() 调用，建议替换为安全表达式解析',
      snippet: 'eval(...)',
    });
  }

  return {
    status: issues.length === 0 ? 'passed' : 'warning',
    checkedAt: Date.now(),
    issues,
  };
}

/**
 * Redact detected hardcoded secrets for "Resolve All" in Publish modal
 */
export function sanitizeSecurityIssues(html: string): string {
  return html
    .replace(/sk-[a-zA-Z0-9]{16,}/g, 'REDACTED_API_KEY')
    .replace(
      /((?:api[_-]?key|secret[_-]?key|access[_-]?token)\s*[:=]\s*["'])[a-zA-Z0-9_\-]{12,}(["'])/gi,
      '$1REDACTED_SECRET$2'
    );
}

/**
 * Inject runtime error bridge + Visual Editor DOM inspector into preview iframe srcDoc
 */
export function buildInstrumentedPreviewHtml(html: string, visualEditEnabled: boolean): string {
  const bridgeScript = `
<script data-atoms-bridge="true">
(function() {
  var visualMode = ${visualEditEnabled ? 'true' : 'false'};
  var hoveredEl = null;
  var selectedEl = null;
  var overlay = null;
  var labelPill = null;

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.setAttribute('data-atoms-overlay', 'true');
    overlay.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;border:2px solid #10b981;background:rgba(16,185,129,0.08);border-radius:4px;transition:all 80ms ease;display:none;';
    labelPill = document.createElement('div');
    labelPill.setAttribute('data-atoms-overlay', 'true');
    labelPill.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;background:#059669;color:#fff;font:600 11px/1.3 system-ui,sans-serif;padding:2px 7px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:none;';
    document.body.appendChild(overlay);
    document.body.appendChild(labelPill);
  }

  function rgbToHex(rgb) {
    if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '#ffffff';
    var m = rgb.match(/\\d+/g);
    if (!m || m.length < 3) return '#ffffff';
    return '#' + [0,1,2].map(function(i) {
      var h = parseInt(m[i], 10).toString(16);
      return h.length === 1 ? '0' + h : h;
    }).join('');
  }

  function computeSelector(el) {
    if (!el || el === document.body || el === document.documentElement) return 'body';
    if (el.id) return '#' + CSS.escape(el.id);
    var parts = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      var tag = cur.tagName.toLowerCase();
      var parent = cur.parentElement;
      if (!parent) break;
      var siblings = Array.prototype.filter.call(parent.children, function(c) {
        return c.tagName === cur.tagName && !c.hasAttribute('data-atoms-overlay');
      });
      if (siblings.length > 1) {
        var idx = siblings.indexOf(cur) + 1;
        tag += ':nth-of-type(' + idx + ')';
      }
      parts.unshift(tag);
      cur = parent;
    }
    return 'body > ' + parts.join(' > ');
  }

  function highlightEl(el) {
    if (!el || el === document.documentElement || el.hasAttribute('data-atoms-overlay')) return;
    ensureOverlay();
    var rect = el.getBoundingClientRect();
    overlay.style.display = 'block';
    overlay.style.top = rect.top + 'px';
    overlay.style.left = rect.left + 'px';
    overlay.style.width = Math.max(rect.width, 12) + 'px';
    overlay.style.height = Math.max(rect.height, 12) + 'px';
    labelPill.style.display = 'block';
    labelPill.textContent = '<' + el.tagName.toLowerCase() + '> · 点击微调';
    labelPill.style.top = Math.max(4, rect.top - 22) + 'px';
    labelPill.style.left = Math.max(4, rect.left) + 'px';
  }

  function clearHighlight() {
    if (overlay) overlay.style.display = 'none';
    if (labelPill) labelPill.style.display = 'none';
  }

  window.addEventListener('error', function(ev) {
    window.parent.postMessage({
      type: 'ATOMS_RUNTIME_ERROR',
      message: ev.message || 'Unknown JavaScript runtime error',
      stack: (ev.error && ev.error.stack) ? ev.error.stack : (ev.filename + ':' + ev.lineno + ':' + ev.colno),
      line: ev.lineno || 0
    }, '*');
  });

  window.addEventListener('unhandledrejection', function(ev) {
    var reason = ev.reason;
    window.parent.postMessage({
      type: 'ATOMS_RUNTIME_ERROR',
      message: (reason && reason.message) ? reason.message : String(reason || 'Unhandled Promise Rejection'),
      stack: (reason && reason.stack) ? reason.stack : String(reason),
      line: 0
    }, '*');
  });

  document.addEventListener('mousemove', function(e) {
    if (!visualMode) return;
    var target = e.target;
    if (!target || target.nodeType !== 1 || target.hasAttribute('data-atoms-overlay')) return;
    hoveredEl = target;
    highlightEl(target);
  }, true);

  document.addEventListener('click', function(e) {
    if (!visualMode) return;
    var target = e.target;
    if (!target || target.nodeType !== 1 || target.hasAttribute('data-atoms-overlay')) return;
    e.preventDefault();
    e.stopPropagation();
    selectedEl = target;
    highlightEl(target);
    var cs = window.getComputedStyle(target);
    var directText = '';
    if (target.children.length === 0) {
      directText = target.textContent || '';
    } else {
      directText = (target.innerText || '').slice(0, 160);
    }
    window.parent.postMessage({
      type: 'ATOMS_ELEMENT_SELECTED',
      payload: {
        selector: computeSelector(target),
        tagName: target.tagName.toLowerCase(),
        text: directText.trim(),
        color: rgbToHex(cs.color),
        backgroundColor: rgbToHex(cs.backgroundColor),
        fontSize: cs.fontSize || '16px',
        borderRadius: cs.borderRadius || '0px',
        outerHTML: target.outerHTML.slice(0, 900)
      }
    }, '*');
  }, true);

  window.addEventListener('message', function(ev) {
    var data = ev.data || {};
    if (data.type === 'ATOMS_SET_VISUAL_MODE') {
      visualMode = !!data.enabled;
      if (!visualMode) clearHighlight();
    } else if (data.type === 'ATOMS_APPLY_VISUAL_PATCH') {
      var el = selectedEl || (data.selector ? document.querySelector(data.selector) : null);
      if (!el) return;
      if (typeof data.text === 'string' && el.children.length === 0) {
        el.textContent = data.text;
      }
      if (data.color) el.style.color = data.color;
      if (data.backgroundColor && data.applyBg) el.style.backgroundColor = data.backgroundColor;
      if (data.fontSize) el.style.fontSize = data.fontSize;
      if (data.borderRadius) el.style.borderRadius = data.borderRadius;

      if (data.commit) {
        clearHighlight();
        var clone = document.documentElement.cloneNode(true);
        var injected = clone.querySelectorAll('[data-atoms-bridge],[data-atoms-overlay]');
        injected.forEach(function(n) { n.remove(); });
        window.parent.postMessage({
          type: 'ATOMS_VISUAL_COMMITTED_HTML',
          html: '<!DOCTYPE html>\\n' + clone.outerHTML
        }, '*');
      }
    } else if (data.type === 'ATOMS_TRIGGER_DEMO_ERROR') {
      setTimeout(function() {
        // Deliberate uncaught runtime error to demonstrate Atoms Issue Report & Resolve
        window.__atomsUndefinedCheckoutHandler.processOrder();
      }, 20);
    }
  });
})();
</script>`;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${bridgeScript}\n</body>`);
  }
  return `${html}\n${bridgeScript}`;
}

/**
 * Encode/Decode standalone published site snapshot into URL-safe compressed string
 * Enables cross-device testing of published links even without shared IndexedDB
 */
export async function encodePublishedSnapshot(payload: {
  name: string;
  slug: string;
  showBadge: boolean;
  code: string;
}): Promise<string> {
  try {
    const json = JSON.stringify(payload);
    if (typeof CompressionStream !== 'undefined') {
      const bytes = new TextEncoder().encode(json);
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      let bin = '';
      for (let i = 0; i < compressed.length; i++) bin += String.fromCharCode(compressed[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return btoa(encodeURIComponent(json));
  } catch {
    return '';
  }
}

export async function decodePublishedSnapshot(
  encoded: string
): Promise<{ name: string; slug: string; showBadge: boolean; code: string } | null> {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    if (typeof DecompressionStream !== 'undefined') {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const text = await new Response(ds.readable).text();
      return JSON.parse(text);
    }
    return JSON.parse(decodeURIComponent(bin));
  } catch {
    return null;
  }
}

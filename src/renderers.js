// ---------------------------------------------------------------------------------------------
// Randarea celulelor (ca `renderer` din Handsontable) și formatarea condiționată
// ---------------------------------------------------------------------------------------------
//
//   columns: [
//     { title: 'Status', renderer: renderers.badge({ colors: { Livrat: 'green', Anulat: 'red' } }) },
//     { title: 'Progres', type: 'numeric', renderer: renderers.progress() },
//     { title: 'Site', renderer: renderers.link() },
//     { title: 'Cod', renderer: (value, ctx) => ({ text: String(value).toUpperCase(), style: { fontFamily: 'monospace' } }) },
//   ]
//   conditionalFormats: [
//     { column: 'Sold', when: v => v < 0, style: { color: '#c62828', fontWeight: 600 } },
//     { column: 'Salariu', type: 'dataBar', color: '#60a5fa' },
//     { when: (v, ctx) => ctx.get('Status') === 'Anulat', style: { color: '#999', textDecoration: 'line-through' } },
//   ]
//
// Un renderer primește (value, ctx) și întoarce: un text, un Node, sau
// { text | html | node, className, style, title }. `html` NU e curățat: folosește `escapeHtml`
// pentru orice vine din date (altfel deschizi ușa la XSS).
// Renderer-ele rulează doar pentru celulele de pe ecran (sute, nu milioane).

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Text sigur pentru HTML. */
export const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, ch => ESC[ch]);

/** Adresă sigură pentru href / src: http(s), mailto, tel sau relativă; altfel null (fără javascript:). */
export function safeUrl(url, { images = false } = {}) {
  // Browserele ignoră spațiile / caracterele de control din schemă („java\nscript:”): le scoatem întâi.
  const raw = String(url ?? '').trim();
  const u = raw.replace(/[\u0000-\u0020\u007f]/g, '');

  if (!u) {
    return null;
  }
  if (/^(https?:|mailto:|tel:)/i.test(u) || /^[/?#.]/.test(u) || (!/^[a-z][a-z0-9+.-]*:/i.test(u))) {
    return raw;
  }
  if (images && /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(u)) {
    return raw;
  }

  return null;
}

/** Proprietăți de stil permise (camelCase sau kebab) → text CSS. Valorile cu `;` sau `url(` sunt ignorate. */
export function styleToCss(style) {
  if (!style) {
    return '';
  }
  let css = '';

  for (const [k, v] of Object.entries(style)) {
    if (v === null || v === undefined || v === '') {
      continue;
    }
    const value = String(v);

    if (/[;{}]|url\s*\(|expression\s*\(/i.test(value)) {
      continue;
    }
    const prop = k.startsWith('--') ? k : k.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);

    css += `${prop}:${value};`;
  }

  return css;
}

const BADGE_COLORS = ['gray', 'blue', 'green', 'amber', 'red', 'purple', 'teal', 'pink'];

/**
 * Etichetă colorată („pastilă”). `colors`: { valoare: culoare } sau (value) => culoare, unde culoarea
 * e una din gray / blue / green / amber / red / purple / teal / pink (se adaptează temei) sau un cod CSS.
 */
export function badge({ colors = {}, fallback = 'gray' } = {}) {
  return (value, ctx) => {
    if (value === '' || value === null || value === undefined) {
      return '';
    }
    const color = (typeof colors === 'function' ? colors(value, ctx) : colors[value]) ?? fallback;
    const named = BADGE_COLORS.includes(color);
    const style = named ? '' : ` style="--vg-badge:${escapeHtml(color)}"`;

    return { html: `<span class="vg-badge${named ? ` vg-badge-${color}` : ''}"${style}>${escapeHtml(ctx.text)}</span>` };
  };
}

/** Bară de progres: valoarea din [0, max] (implicit 0–100), cu procentul afișat lângă. */
export function progress({ max = 100, color = null, showValue = true } = {}) {
  return (value) => {
    const n = Number(value);

    if (value === '' || value === null || !Number.isFinite(n)) {
      return '';
    }
    const pct = Math.max(0, Math.min(100, (n / max) * 100));
    const bar = color ? ` style="width:${pct.toFixed(1)}%;background:${escapeHtml(color)}"` : ` style="width:${pct.toFixed(1)}%"`;

    return {
      html: `<span class="vg-progress"><span class="vg-progress-track"><span class="vg-progress-bar"${bar}></span></span>${showValue ? `<span class="vg-progress-val">${Math.round(pct)}%</span>` : ''}</span>`,
      title: `${Math.round(pct)}%`,
    };
  };
}

/** Link: `href(value, ctx)` (implicit valoarea însăși), `text` la fel; se deschide în tab nou. */
export function link({ href = v => v, text = null, newTab = true } = {}) {
  return (value, ctx) => {
    const url = safeUrl(href(value, ctx));

    if (!url) {
      return ctx.text;
    }
    const label = text ? text(value, ctx) : ctx.text;
    const target = newTab ? ' target="_blank" rel="noopener noreferrer"' : '';

    return { html: `<a class="vg-link" href="${escapeHtml(url)}"${target}>${escapeHtml(label)}</a>` };
  };
}

/** Imagine mică (avatar, produs): `src(value, ctx)`, înălțimea în px; se încarcă leneș. */
export function image({ src = v => v, height = 20, rounded = false, alt = '' } = {}) {
  return (value, ctx) => {
    const url = safeUrl(src(value, ctx), { images: true });

    if (!url) {
      return '';
    }

    return { html: `<img class="vg-img${rounded ? ' vg-img-round' : ''}" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" height="${Number(height) || 20}" loading="lazy" decoding="async">` };
  };
}

/** Stele (1–max), de ex. pentru evaluări. */
export function stars({ max = 5 } = {}) {
  return (value) => {
    const n = Math.max(0, Math.min(max, Math.round(Number(value) || 0)));

    return value === '' ? '' : { html: `<span class="vg-stars" aria-label="${n} din ${max}">${'★'.repeat(n)}<span class="vg-stars-off">${'★'.repeat(max - n)}</span></span>` };
  };
}

/** Număr cu săgeată și culoare după semn (creștere / scădere). */
export function trend({ positive = 'green', negative = 'red' } = {}) {
  return (value, ctx) => {
    const n = Number(value);

    if (value === '' || !Number.isFinite(n)) {
      return ctx.text;
    }
    const cls = n > 0 ? `vg-trend vg-trend-${positive}` : n < 0 ? `vg-trend vg-trend-${negative}` : 'vg-trend';
    const arrow = n > 0 ? '▲' : n < 0 ? '▼' : '•';

    return { html: `<span class="${cls}">${arrow} ${escapeHtml(ctx.text)}</span>` };
  };
}

// ---------------------------------------------------------------------------------------------
// Formatare condiționată: reguli { column?, when?, style?, className?, type? }
// ---------------------------------------------------------------------------------------------

const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim());

  return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null;
};

/** Culoarea de pe scala [c0, c1] (sau [c0, mijloc, c1]) la poziția t ∈ [0, 1]. Culorile sunt #rrggbb. */
export function mixColors(colors, t) {
  const stops = colors.map(hex);

  if (stops.some(s => !s)) {
    return colors[0];
  }
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const rgb = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));

  return `#${rgb.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Stilul unei reguli pentru o valoare numerică, după min / max din coloană:
 * `colorScale` → fundal pe scala de culori; `dataBar` → bară orizontală în fundal.
 */
export function scaleStyle(rule, value, stats) {
  const n = typeof value === 'number' ? value : Number(value);

  if (value === '' || value === null || !Number.isFinite(n) || !stats || stats.max === stats.min && rule.type === 'colorScale') {
    return null;
  }
  const min = rule.min ?? stats.min;
  const max = rule.max ?? stats.max;
  const t = max === min ? 1 : (n - min) / (max - min);

  if (rule.type === 'colorScale') {
    return { background: mixColors(rule.colors ?? ['#f8d7da', '#fff3cd', '#d4edda'], t) };
  }
  if (rule.type === 'dataBar') {
    const pct = (Math.max(0, Math.min(1, t)) * 100).toFixed(1);
    const color = rule.color ?? 'rgba(59, 130, 246, .35)';

    return { backgroundImage: `linear-gradient(to right, ${color} ${pct}%, transparent ${pct}%)` };
  }

  return null;
}

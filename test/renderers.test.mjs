// Teste pentru renderere și formatarea condiționată (fără DOM). Rulare: node test/renderers.test.mjs
import assert from 'node:assert/strict';
import {
  escapeHtml, safeUrl, styleToCss, mixColors, scaleStyle, badge, progress, link, image, stars, trend,
} from '../src/pure.js';

const ctx = (text, extra = {}) => ({ text, ...extra });

// HTML și URL-uri sigure
assert.equal(escapeHtml('<img src=x onerror="a">&\''), '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
assert.equal(safeUrl('javascript:alert(1)'), null);
assert.equal(safeUrl('java\nscript:alert(1)'), null, 'caracterele de control din schemă');
assert.equal(safeUrl(' JAVASCRIPT:x'), null);
assert.equal(safeUrl('vbscript:x'), null);
assert.equal(safeUrl('https://ex.ro/a b'), 'https://ex.ro/a b');
assert.equal(safeUrl('/produse/12'), '/produse/12');
assert.equal(safeUrl('mailto:a@b.ro'), 'mailto:a@b.ro');
assert.equal(safeUrl('data:image/png;base64,AA'), null, 'data: doar pentru imagini');
assert.equal(safeUrl('data:image/png;base64,AA', { images: true }), 'data:image/png;base64,AA');
assert.equal(safeUrl('data:image/svg+xml,<svg>', { images: true }), null, 'SVG poate conține script');

// stiluri: camelCase → CSS, fără injecții
assert.equal(styleToCss({ fontWeight: 600, color: '#c00', backgroundImage: 'linear-gradient(red, blue)' }), 'font-weight:600;color:#c00;background-image:linear-gradient(red, blue);');
assert.equal(styleToCss({ color: 'red; position: fixed' }), '', 'fără ; în valori');
assert.equal(styleToCss({ background: 'url(https://x/track.png)' }), '', 'fără url()');
assert.equal(styleToCss({ '--vg-badge': '#123456', color: '' }), '--vg-badge:#123456;');
assert.equal(styleToCss(null), '');

// renderere
assert.equal(badge({ colors: { Livrat: 'green' } })('Livrat', ctx('Livrat')).html, '<span class="vg-badge vg-badge-green">Livrat</span>');
assert.match(badge()('<b>x</b>', ctx('<b>x</b>')).html, /&lt;b&gt;x&lt;\/b&gt;/, 'textul din date e escapat');
assert.match(badge({ colors: () => '#ff8800' })('a', ctx('a')).html, /--vg-badge:#ff8800/);
assert.equal(badge()('', ctx('')), '');
assert.match(progress()(150, ctx('150')).html, /width:100\.0%/, 'peste max = 100%');
assert.match(progress({ max: 200 })(50, ctx('50')).html, /width:25\.0%.*25%/);
assert.equal(progress()('abc', ctx('abc')), '');
assert.match(link()('https://ex.ro', ctx('https://ex.ro')).html, /<a class="vg-link" href="https:\/\/ex\.ro" target="_blank" rel="noopener noreferrer">/);
assert.equal(link()('javascript:alert(1)', ctx('javascript:alert(1)')), 'javascript:alert(1)', 'link periculos → text simplu');
assert.match(link({ href: v => `/clienti/${v}`, text: () => 'Deschide' })(7, ctx('7')).html, /href="\/clienti\/7".*>Deschide</);
assert.match(image({ height: 24, rounded: true })('/a.png', ctx('')).html, /<img class="vg-img vg-img-round" src="\/a\.png" alt="" height="24" loading="lazy"/);
assert.equal(image()('javascript:x', ctx('')), '');
assert.match(stars()(3, ctx('3')).html, /★★★<span class="vg-stars-off">★★<\/span>/);
assert.match(trend()(-2.5, ctx('-2,5')).html, /vg-trend-red">▼ -2,5/);
assert.equal(trend()('', ctx('')), '');

// scale de culori și bare
assert.equal(mixColors(['#000000', '#ffffff'], 0.5), '#808080');
assert.equal(mixColors(['#ff0000', '#ffff00', '#00ff00'], 0.75), '#80ff00');
assert.equal(mixColors(['#ff0000', '#00ff00'], 2), '#00ff00', 'prins în [0, 1]');
assert.deepEqual(scaleStyle({ type: 'colorScale', colors: ['#000000', '#ffffff'] }, 5, { min: 0, max: 10 }), { background: '#808080' });
assert.deepEqual(scaleStyle({ type: 'dataBar', color: 'red' }, 25, { min: 0, max: 100 }), { backgroundImage: 'linear-gradient(to right, red 25.0%, transparent 25.0%)' });
assert.equal(scaleStyle({ type: 'dataBar' }, '', { min: 0, max: 1 }), null, 'celulele goale nu primesc bară');
assert.equal(scaleStyle({ type: 'colorScale' }, 3, null), null);
assert.deepEqual(scaleStyle({ type: 'dataBar', color: 'red', min: 0, max: 10 }, 20, { min: 0, max: 100 }), { backgroundImage: 'linear-gradient(to right, red 100.0%, transparent 100.0%)' }, 'min / max fixe');

console.log('renderers: toate testele au trecut');

// Writes public/sitemap.xml from the static page list below plus every
// article in src/blog-posts.json.
//
// Run with: npm run build-sitemap
// update-blog.cjs calls it too, so publishing an article adds it to the
// sitemap without anyone remembering to.

const fs   = require('fs');
const path = require('path');

const ORIGIN    = 'https://www.dolphinaipro.com';
const postsPath = path.join(__dirname, '../src/blog-posts.json');
const outPath   = path.join(__dirname, '../public/sitemap.xml');

// Public pages only. /login, /signup and /video are deliberately absent:
// the first two are not content, and /video is a second path onto /watch,
// which is the URL its canonical tag points at.
const PAGES = [
  ['/',            '1.0', 'weekly'],
  ['/solution',    '0.9', 'monthly'],
  ['/product',     '0.9', 'monthly'],
  ['/blog',        '0.8', 'weekly'],
  ['/pricing',     '0.8', 'monthly'],
  ['/watch',       '0.8', 'monthly'],
  ['/book-demo',   '0.8', 'monthly'],
  ['/assessment',  '0.7', 'monthly'],
  ['/dashboard',   '0.7', 'monthly'],
  ['/reporting',   '0.7', 'monthly'],
  ['/classify',    '0.7', 'monthly'],
  ['/onboarding',  '0.6', 'monthly'],
  ['/scoping',     '0.6', 'monthly'],
  ['/contact',     '0.6', 'monthly'],
  ['/power-bi',    '0.6', 'monthly'],
  ['/about',       '0.5', 'monthly'],
  ['/demo-video',  '0.5', 'monthly'],
  ['/privacy',     '0.3', 'yearly'],
  ['/terms',       '0.3', 'yearly'],
  ['/security',    '0.3', 'yearly'],
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function entry({ loc, priority, changefreq, lastmod }) {
  return [
    '  <url>',
    `    <loc>${esc(loc)}</loc>`,
    lastmod ? `    <lastmod>${esc(lastmod)}</lastmod>` : null,
    `    <priority>${priority}</priority>`,
    `    <changefreq>${changefreq}</changefreq>`,
    '  </url>',
  ].filter(Boolean).join('\n');
}

const posts = JSON.parse(fs.readFileSync(postsPath, 'utf8'));

const urls = [
  ...PAGES.map(([p, priority, changefreq]) => entry({ loc: ORIGIN + p, priority, changefreq })),
  ...posts
    .filter(p => p.slug)
    // Newest first, matching the order the blog itself lists them in.
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .map(p => entry({
      loc: `${ORIGIN}/blog/${p.slug}`,
      // Articles are not revised after publication, so the publish date is
      // an honest lastmod. A date Google cannot parse is better omitted.
      lastmod: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : null,
      priority: '0.6',
      changefreq: 'monthly',
    })),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

fs.writeFileSync(outPath, xml);
console.log(`🗺️  sitemap.xml — ${PAGES.length} pages + ${posts.length} articles = ${urls.length} URLs`);

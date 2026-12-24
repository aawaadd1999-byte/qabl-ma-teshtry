import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const SITE = 'قبل ما تشتري';
const TAGLINE = 'دليل شراء عربي واضح، قبل ما تدفع جنيه';
const SRC = new URL('.', import.meta.url).pathname;
const OUT = join(SRC, 'site');

// --- tiny markdown ---
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function inline(s){
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\[(.+?)\]\((.+?)\)/g,'<a href="$2">$1</a>');
}
function md(src){
  const lines = src.replace(/\r/g,'').split('\n');
  let out = [], para = [], list = null;
  const flushPara = () => { if(para.length){ out.push('<p>'+inline(para.join(' '))+'</p>'); para=[]; } };
  const flushList = () => { if(list){ out.push('<ul>'+list.map(li=>'<li>'+inline(li)+'</li>').join('')+'</ul>'); list=null; } };
  for(const raw of lines){
    const line = raw.trim();
    if(!line){ flushPara(); flushList(); continue; }
    if(line.startsWith('## ')){ flushPara(); flushList(); out.push('<h2>'+inline(line.slice(3))+'</h2>'); continue; }
    if(line.startsWith('### ')){ flushPara(); flushList(); out.push('<h3>'+inline(line.slice(4))+'</h3>'); continue; }
    if(line.startsWith('- ')){ flushPara(); (list = list || []).push(line.slice(2)); continue; }
    if(line.startsWith('> ')){ flushPara(); flushList(); out.push('<blockquote>'+inline(line.slice(2))+'</blockquote>'); continue; }
    flushList(); para.push(line);
  }
  flushPara(); flushList();
  return out.join('\n');
}
function frontmatter(src){
  const m = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if(!m) return {meta:{}, body:src};
  const meta = {};
  for(const l of m[1].split('\n')){
    const i = l.indexOf(':'); if(i<0) continue;
    meta[l.slice(0,i).trim()] = l.slice(i+1).trim();
  }
  return {meta, body:m[2]};
}

// --- templates ---
const head = (title, desc, depth=0) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="stylesheet" href="${'../'.repeat(depth)}style.css">
<link rel="alternate" hreflang="ar" href="https://aawaadd1999-byte.github.io/qabl-ma-teshtry/">
</head>
<body>
<header class="site">
  <a class="brand" href="${'../'.repeat(depth)}index.html">${SITE}</a>
  <nav>
    <a href="${'../'.repeat(depth)}index.html">الرئيسية</a>
    <a href="${'../'.repeat(depth)}about.html">عن الموقع</a>
    <a href="${'../'.repeat(depth)}contact.html">اتصل بنا</a>
  </nav>
</header>
<main>`;
const foot = (depth=0) => `</main>
<footer class="site">
  <p>${SITE} — ${TAGLINE}</p>
  <p class="disclosure">كشريك في برنامج أمازون أسوشيتس أربح من عمليات الشراء المؤهلة. / As an Amazon Associate I earn from qualifying purchases.</p>
  <p><a href="${'../'.repeat(depth)}privacy.html">سياسة الخصوصية</a> · <a href="${'../'.repeat(depth)}disclosure.html">إفصاح العمولة</a></p>
</footer>
</body>
</html>
`;

if(existsSync(OUT)) rmSync(OUT, {recursive:true, force:true});
mkdirSync(OUT, {recursive:true});
writeFileSync(join(OUT,'style.css'), readFileSync(join(SRC,'style.css')));

const posts = [];
for(const f of readdirSync(join(SRC,'posts')).filter(f=>f.endsWith('.md')).sort()){
  const {meta, body} = frontmatter(readFileSync(join(SRC,'posts',f),'utf8'));
  const slug = basename(f,'.md');
  posts.push({slug, ...meta, html: md(body)});
}
posts.sort((a,b)=> (b.date||'').localeCompare(a.date||''));

for(const p of posts){
  const html = head(p.title+' — '+SITE, p.desc||'', 1) + `
<article>
  <p class="kicker">${esc(p.kicker||'دليل شراء')}</p>
  <h1>${esc(p.title)}</h1>
  <p class="meta">${esc(p.date_human||p.date||'')} · ${esc(p.read||'6 دقائق قراءة')}</p>
  ${p.html}
  <p class="back"><a href="../index.html">→ كل الأدلة</a></p>
</article>` + foot(1);
  writeFileSync(join(OUT, p.slug+'.html'), html);
}

const cards = posts.map(p=>`<li>
  <a href="${p.slug}.html">
    <span class="kicker">${esc(p.kicker||'دليل شراء')}</span>
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.desc||'')}</p>
  </a>
</li>`).join('\n');

writeFileSync(join(OUT,'index.html'), head(SITE+' — '+TAGLINE, 'أدلة شراء عربية عملية للشراء أونلاين في مصر: مقاسات، خامات، مجوهرات، شنط، ساعات، عناية، وتقييمات.') + `
<section class="hero">
  <h1>${SITE}</h1>
  <p class="lead">${TAGLINE}. مفيش أسعار مخترعة ومفيش كلام دعاية — إحنا بنشرح إزاي تختار وإيه اللي تفحصه قبل ما تدفع.</p>
</section>
<ul class="cards">
${cards}
</ul>` + foot(0));

const pages = ['about','contact','privacy','disclosure'];
for(const name of pages){
  const f = join(SRC,'pages',name+'.md');
  if(!existsSync(f)) continue;
  const {meta, body} = frontmatter(readFileSync(f,'utf8'));
  writeFileSync(join(OUT,name+'.html'), head((meta.title||name)+' — '+SITE, meta.desc||'', 0) + `<article class="page"><h1>${esc(meta.title||name)}</h1>\n${md(body)}</article>` + foot(0));
}

writeFileSync(join(OUT,'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://aawaadd1999-byte.github.io/qabl-ma-teshtry/sitemap.xml\n');
const urls = ['', 'about.html','contact.html','privacy.html','disclosure.html', ...posts.map(p=>p.slug+'.html')];
writeFileSync(join(OUT,'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u=>`<url><loc>https://aawaadd1999-byte.github.io/qabl-ma-teshtry/${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log('built', posts.length, 'posts');

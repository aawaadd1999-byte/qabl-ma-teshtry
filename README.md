# قبل ما تشتري — qabl-ma-teshtry

موقع أدلة شراء عربي (RTL) ثابت، من غير أي اعتماديات.

- `posts/*.md` المقالات (frontmatter + ماركداون مبسط)
- `pages/*.md` صفحات ثابتة (عن الموقع، اتصل بنا، الخصوصية، الإفصاح)
- `build.mjs` يبني الموقع كامل في `site/`
- `style.css` التنسيق

البناء: `node build.mjs` ثم انشر محتويات `site/` على GitHub Pages.

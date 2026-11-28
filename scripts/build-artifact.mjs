// dist/ 빌드 결과(CSS·JS)를 한 HTML 파일로 묶어 공유 링크(claude.ai Artifact)용 페이지를 만든다.
// 사용: npm run build:artifact  →  artifact/fruit-match.html
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const assets = join('dist', 'assets');
const files = readdirSync(assets);
const pick = (ext) => {
  const f = files.find((n) => n.endsWith(ext));
  if (!f) throw new Error(`dist/assets 에 ${ext} 파일이 없습니다. 먼저 npm run build 하세요.`);
  return readFileSync(join(assets, f), 'utf8');
};

const css = pick('.css').replace(/<\/style/gi, '<\\/style');
const js = pick('.js').replace(/<\/script/gi, '<\\/script');

const page = `<title>과일 짝꿍 찾기</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#EAF4FF">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Noto+Sans+KR:wght@500;700;900&display=swap">
<style>
${css}
</style>
<div id="app"></div>
<script type="module">
${js}
</script>
`;

mkdirSync('artifact', { recursive: true });
writeFileSync(join('artifact', 'fruit-match.html'), page);
console.log(`artifact/fruit-match.html (${(page.length / 1024).toFixed(1)} KB)`);

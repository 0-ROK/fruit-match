import { defineConfig } from 'vite';

// 상대 경로로 빌드해서 GitHub Pages의 하위 주소(/fruit-match/)나 어느 정적 호스팅에서도 그대로 열리게 한다.
export default defineConfig({
  base: './',
});

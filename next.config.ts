import type { NextConfig } from 'next';

/*
 * 画面は静的に書き出す（out/）。回答を預かる API だけを Cloudflare Workers（worker/）が受け持つ。
 */
const nextConfig: NextConfig = {
  output: 'export',
  // アプリの中では、フォルダごとの index.html を直接開く
  trailingSlash: process.env.APP_BUILD === '1',
  poweredByHeader: false,
  // 言語ごとに html を分けるため、共通の枠がない。404 のページだけは自分で枠を持つ
  experimental: { globalNotFound: true },
};

export default nextConfig;

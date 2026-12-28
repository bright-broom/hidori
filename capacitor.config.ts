import type { CapacitorConfig } from '@capacitor/cli';
import { palette } from './src/design/theme';

const config: CapacitorConfig = {
  // iOS と Android で共通。ストアに出したあとは変えられない
  appId: 'app.hidori',
  appName: 'hidori',
  // Web の out/ と混ざらないように分ける。アプリ用は URL の形が違い、公開先に載せると壊れる
  webDir: 'app-web',
  backgroundColor: palette.canvas,
  ios: { contentInset: 'never', preferredContentMode: 'mobile', allowsLinkPreview: false },
  // 画面が端末の帯（時計や戻るボタン）の下に隠れないようにする
  android: { adjustMarginsForEdgeToEdge: 'force' },
  plugins: {
    StatusBar: { overlaysWebView: true, style: 'LIGHT', backgroundColor: palette.canvas },
    Keyboard: { resizeOnFullScreen: true },
  },
};
export default config;

'use client';
import { useEffect } from 'react';
import { isApp, moveToSite, startApp, startInstalled } from '@/lib/platform';
import { hasRecord } from '@/lib/store';

/** 画面を開くたびに一度動く。アプリの準備と、Web を端末に入れて使う人のためのオフライン対応 */
export function Startup() {
  useEffect(() => {
    if (isApp()) {
      void startApp();
      return;
    }
    moveToSite(hasRecord());
    startInstalled();
    if ('serviceWorker' in navigator)
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);
  return null;
}

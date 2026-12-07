'use client';

import { Capacitor } from '@capacitor/core';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

export async function hapticTap(
  kind: 'light' | 'medium' | 'heavy' = 'light'
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    const style =
      kind === 'heavy'
        ? ImpactStyle.Heavy
        : kind === 'medium'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    await Haptics.impact({ style });
  } catch {
    // ignore on unsupported devices
  }
}

export async function initCapacitorShell(opts: {
  onNetworkChange?: (connected: boolean) => void;
  onBackButton?: () => void;
}): Promise<() => void> {
  if (!isNativeApp()) return () => {};

  const cleanups: Array<() => void> = [];

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#050912' });
  } catch {
    // ignore
  }

  try {
    const { Network } = await import('@capacitor/network');
    const status = await Network.getStatus();
    opts.onNetworkChange?.(status.connected);
    const handle = await Network.addListener('networkStatusChange', (st) => {
      opts.onNetworkChange?.(st.connected);
    });
    cleanups.push(() => {
      void handle.remove();
    });
  } catch {
    // ignore
  }

  try {
    const { App } = await import('@capacitor/app');
    const handle = await App.addListener('backButton', ({ canGoBack }) => {
      if (opts.onBackButton) {
        opts.onBackButton();
      } else if (canGoBack) {
        window.history.back();
      }
    });
    cleanups.push(() => {
      void handle.remove();
    });
  } catch {
    // ignore
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

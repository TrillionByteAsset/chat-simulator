'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

import type { AdsterraMode } from './adsterra-config';
import {
  isolatedAdDocument,
  publicAdPage,
  SMARTLINK,
  type AdKind,
} from './adsterra-policy';

const CONSENT = 'chat-simulator:adsterra-ads:v1';
const CHANGE = 'adsterra-consent-changed';
const MOBILE = '(max-width: 767px)';
const ENOUGH_WIDTH = '(min-width: 336px)';

function watchConsent(update: () => void) {
  window.addEventListener(CHANGE, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(CHANGE, update);
    window.removeEventListener('storage', update);
  };
}

function useConsent() {
  return useSyncExternalStore(
    watchConsent,
    () => {
      try {
        return localStorage.getItem(CONSENT) === 'yes';
      } catch {
        return false;
      }
    },
    () => false
  );
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (update) => {
      const media = matchMedia(query);
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    },
    () => matchMedia(query).matches,
    () => false
  );
}

function zh(locale: string) {
  return locale.toLowerCase().startsWith('zh');
}

function useLocaleFromPath() {
  const pathname = usePathname() || '/';
  return /^\/zh(?:\/|$)/.test(pathname) ? 'zh' : 'en';
}

export function AdsterraPreferences({
  mode,
  locale,
}: {
  mode: AdsterraMode;
  locale: string;
}) {
  const allowed = useConsent();
  const [failed, setFailed] = useState(false);
  if (mode !== 'live') return null;
  const label = zh(locale)
    ? allowed
      ? '停用第三方广告'
      : '允许第三方广告'
    : allowed
      ? 'Turn off third-party ads'
      : 'Allow third-party ads';
  return (
    <span>
      <button
        type="button"
        aria-pressed={allowed}
        className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-2"
        onClick={() => {
          try {
            localStorage.setItem(CONSENT, allowed ? 'no' : 'yes');
            window.dispatchEvent(new Event(CHANGE));
            setFailed(false);
          } catch {
            setFailed(true);
          }
        }}
      >
        {label}
      </button>
      {failed && (
        <small role="status">
          {' '}
          {zh(locale) ? '无法保存设置' : 'Could not save your preference'}
        </small>
      )}
    </span>
  );
}

export function SponsoredLink({
  mode,
  locale,
  inFooter = false,
}: {
  mode: AdsterraMode;
  locale: string;
  inFooter?: boolean;
}) {
  const pathname = usePathname() || '/';
  const area = publicAdPage(pathname);
  if (mode === 'off' || !area || (inFooter && area === 'home')) return null;
  const label = zh(locale)
    ? '广告：查看赞助商链接'
    : 'Advertisement: View sponsored offer';
  return mode === 'preview' ? (
    <span data-ad-preview="smartlink" className="text-muted-foreground text-sm">
      {label} ({zh(locale) ? '预览' : 'preview'})
    </span>
  ) : (
    <a
      href={SMARTLINK}
      rel="sponsored nofollow noopener noreferrer"
      target="_blank"
      referrerPolicy="no-referrer"
      className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-2"
    >
      {label} ↗
    </a>
  );
}

const dims: Record<AdKind, { height: number; title: string }> = {
  native: { height: 190, title: 'Native banner' },
  banner: { height: 50, title: '320×50 banner' },
  social: { height: 176, title: 'Social Bar' },
};

function Creative({
  kind,
  mode,
  locale,
}: {
  kind: AdKind;
  mode: AdsterraMode;
  locale: string;
}) {
  const { height, title } = dims[kind];
  if (mode === 'preview') {
    return (
      <div
        data-ad-preview={kind}
        className="grid w-full place-items-center rounded-md border border-dashed border-violet-400 bg-violet-50 px-2 text-center text-xs text-violet-950"
        style={{ minHeight: kind === 'native' ? 108 : height }}
      >
        {zh(locale) ? '仅布局预览，不加载广告' : 'Layout preview · no live ad'}{' '}
        / {title}
      </div>
    );
  }
  return (
    <iframe
      title={zh(locale) ? '广告' : 'Advertisement'}
      className="block w-full border-0"
      height={height}
      sandbox="allow-scripts allow-popups"
      loading={kind === 'native' ? 'lazy' : 'eager'}
      referrerPolicy="origin"
      srcDoc={isolatedAdDocument(kind)}
    />
  );
}

export function NativeAdvertisement({
  mode,
  locale,
  desktopOnly = false,
  className,
}: {
  mode: AdsterraMode;
  locale: string;
  desktopOnly?: boolean;
  className?: string;
}) {
  const allowed = useConsent();
  const mobile = useMedia(MOBILE);
  const stickyFits = useMedia(ENOUGH_WIDTH);
  if (
    mode === 'off' ||
    (mode === 'live' && !allowed) ||
    (desktopOnly && mobile && stickyFits)
  )
    return null;
  return (
    <aside
      data-adsterra="native"
      className={`my-8 rounded-xl border px-2 py-2 ${className ?? ''}`}
      aria-label={zh(locale) ? '广告' : 'Advertisement'}
    >
      <p className="text-muted-foreground px-1 pb-1 text-xs">
        {zh(locale) ? '广告' : 'Advertisement'}
      </p>
      <Creative kind="native" mode={mode} locale={locale} />
    </aside>
  );
}

function Overlay({
  mode,
  kind,
  locale,
}: {
  mode: AdsterraMode;
  kind: 'banner' | 'social';
  locale: string;
}) {
  const allowed = useConsent();
  const mobile = useMedia(MOBILE);
  const canFit = useMedia(ENOUGH_WIDTH);
  const [closed, setClosed] = useState(true);
  const flag = `adsterra:dismissed:${kind}`;
  useEffect(() => {
    try {
      setClosed(sessionStorage.getItem(flag) === 'yes');
    } catch {
      setClosed(false);
    }
  }, [flag]);
  if (
    mode === 'off' ||
    closed ||
    !canFit ||
    (kind === 'banner' && !mobile) ||
    (mode === 'live' && !allowed)
  )
    return null;
  return (
    <>
      {kind === 'banner' && (
        <div
          aria-hidden="true"
          style={{ height: 'calc(90px + env(safe-area-inset-bottom))' }}
        />
      )}
      <aside
        data-adsterra={kind}
        className={`bg-background fixed z-40 w-[320px] overflow-hidden rounded-lg border shadow-md ${kind === 'banner' ? 'left-1/2 -translate-x-1/2' : 'right-2 sm:right-4'}`}
        style={{ bottom: 'calc(8px + env(safe-area-inset-bottom))' }}
        aria-label={zh(locale) ? '广告' : 'Advertisement'}
      >
        <div className="text-muted-foreground flex h-8 items-center justify-between px-2 text-xs">
          <span>{zh(locale) ? '广告' : 'Advertisement'}</span>
          <button
            className="hover:bg-muted h-7 w-8 rounded-md text-base"
            type="button"
            aria-label={zh(locale) ? '关闭广告' : 'Close advertisement'}
            onClick={() => {
              setClosed(true);
              try {
                sessionStorage.setItem(flag, 'yes');
              } catch {
                /* local close still works */
              }
            }}
          >
            ×
          </button>
        </div>
        <Creative mode={mode} kind={kind} locale={locale} />
      </aside>
    </>
  );
}

export function ArticleSticky({
  mode,
  locale,
}: {
  mode: AdsterraMode;
  locale: string;
}) {
  return <Overlay kind="banner" mode={mode} locale={locale} />;
}

export function AdsterraSocialBoundary({ mode }: { mode: AdsterraMode }) {
  const path = usePathname() || '/';
  const locale = useLocaleFromPath();
  if (publicAdPage(path) !== 'blog') return null;
  return <Overlay kind="social" mode={mode} locale={locale} />;
}

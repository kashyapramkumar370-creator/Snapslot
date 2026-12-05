import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId: string) => void;
    };
  }
}

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
let turnstileScript: Promise<void> | undefined;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-snapslot-turnstile]');
      const script = existing || document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.snapslotTurnstile = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load the security check.'));
      if (!existing) document.head.appendChild(script);
    });
  }
  return turnstileScript;
}

export const hasTurnstileSiteKey = Boolean(siteKey?.trim());

export const TurnstileCaptcha: React.FC<{
  onToken: (token: string) => void;
  resetKey?: number;
}> = ({ onToken, resetKey = 0 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let widgetId: string | undefined;
    let disposed = false;
    onTokenRef.current('');

    loadTurnstile().then(() => {
      if (disposed || !containerRef.current || !window.turnstile) return;
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'light',
        callback: (token: string) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(''),
        'error-callback': () => onTokenRef.current(''),
      });
    }).catch(() => onTokenRef.current(''));

    return () => {
      disposed = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [resetKey]);

  if (!siteKey) {
    return import.meta.env.PROD
      ? <p role="status" className="text-xs text-amber-700">Security verification is not configured. Sign-in requests are disabled until it is set up.</p>
      : null;
  }

  return <div ref={containerRef} aria-label="Security verification" className="min-h-[65px]" />;
};

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle: object[];
  }
}

let scriptInjected = false;

function loadAdSenseScript(client: string): void {
  if (scriptInjected) return;
  scriptInjected = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
}

interface GoogleAdSlotProps {
  /** AdSense publisher client id (ca-pub-XXXXXXXX) */
  client: string;
  /** AdSense ad slot id */
  slot: string;
  className?: string;
}

export function GoogleAdSlot({ client, slot, className = '' }: GoogleAdSlotProps) {
  const pushed = useRef(false);

  useEffect(() => {
    loadAdSenseScript(client);
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // silently ignore adsbygoogle errors (e.g. in dev/test environments)
    }
  }, [client]);

  const adTestProp = import.meta.env.DEV ? { 'data-adtest': 'on' } : {};

  return (
    <div className={`overflow-hidden ${className}`}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
        {...adTestProp}
      />
    </div>
  );
}

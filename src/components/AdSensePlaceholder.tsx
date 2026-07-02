import { useEffect, useState } from 'react';
import { Layout } from 'lucide-react';
import { api } from '../lib/api';
import { SiteSettings } from '../types';

interface AdSensePlaceholderProps {
  type: 'header-leaderboard' | 'sidebar-rectangle' | 'in-article-banner';
}

export default function AdSensePlaceholder({ type }: AdSensePlaceholderProps) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [adLoaded, setAdLoaded] = useState(false);

  useEffect(() => {
    api.getSettings()
      .then(setSettings)
      .catch(err => console.error('AdSense settings load error:', err));
  }, []);

  useEffect(() => {
    if (settings?.adsensePublisherId && adLoaded) {
      try {
        // Trigger AdSense push
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      } catch (e) {
        console.warn('AdSense push error (expected if dev/local):', e);
      }
    }
  }, [settings, adLoaded]);

  const getAdInfo = () => {
    switch (type) {
      case 'header-leaderboard':
        return {
          title: 'Header Leaderboard Banner (728x90 or Responsive)',
          description: 'Recommended placement above or below the main navigation. High view-rate for early branding.',
          dimensions: 'min-h-[90px] w-full max-w-4xl mx-auto',
          slot: settings?.adsenseSlotHeader || '',
          format: 'horizontal'
        };
      case 'sidebar-rectangle':
        return {
          title: 'Sidebar Medium Rectangle (300x250 or 300x600)',
          description: 'High visibility next to article text. Great click-through performance for desktop visitors.',
          dimensions: 'min-h-[250px] w-full max-w-[300px] mx-auto',
          slot: settings?.adsenseSlotSidebar || '',
          format: 'rectangle'
        };
      case 'in-article-banner':
        return {
          title: 'In-Article Inline Ad (Responsive)',
          description: 'Blends seamlessly within reading flows. Placed between sections or at the bottom of the article.',
          dimensions: 'min-h-[120px] w-full',
          slot: settings?.adsenseSlotInArticle || '',
          format: 'auto'
        };
    }
  };

  const ad = getAdInfo();

  // If AdSense is fully configured, render the real AdSense ins element!
  if (settings?.adsensePublisherId && ad.slot) {
    return (
      <div 
        className={`my-8 overflow-hidden flex flex-col items-center justify-center text-center ${ad.dimensions}`}
        ref={(el) => {
          if (el && !adLoaded) {
            setAdLoaded(true);
          }
        }}
      >
        <ins 
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={settings.adsensePublisherId}
          data-ad-slot={ad.slot}
          data-ad-format={ad.format}
          data-full-width-responsive="true"
        />
        <div className="text-[9px] text-slate-300 dark:text-zinc-600 mt-1 uppercase tracking-wider">
          Advertisement
        </div>
      </div>
    );
  }

  // Otherwise, render a beautiful preview layout
  return (
    <div className={`my-8 rounded-2xl bg-slate-50/50 border border-dashed border-slate-200 dark:bg-zinc-900/10 dark:border-zinc-850 p-5 relative overflow-hidden flex flex-col items-center justify-center text-center transition-all ${ad.dimensions}`}>
      {/* Background watermark */}
      <div className="absolute top-2 right-2 text-[10px] font-semibold text-slate-400 dark:text-zinc-600 tracking-wider uppercase select-none">
        Advertisement
      </div>

      <div className="flex items-center gap-2 mb-1.5">
        <Layout className="w-5 h-5 text-slate-400" />
        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
          {ad.title}
        </span>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-zinc-400 max-w-md">
        This placeholder is reserved for Google AdSense. {settings?.adsensePublisherId ? 'Configure the corresponding Slot ID in Platform Settings to activate.' : 'Configure your Publisher ID in Platform Settings to activate.'}
      </p>
    </div>
  );
}

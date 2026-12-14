import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchPublicSettings } from '../api/settings';
import type { SiteSettings } from '../types';

const DEFAULT_SETTINGS: SiteSettings = {
  businessName: 'SL Handmade Candles',
  tagline: 'Handcrafted candles, made with love.',
  contactPhone: '',
  whatsappNumber: '',
  contactEmail: '',
  instagramUrl: '',
  businessAddress: '',
  currency: 'INR',
  shippingCharge: 49,
  freeShippingThreshold: 999,
  manualPaymentEnabled: false,
  manualPaymentInstructions: '',
  codEnabled: true,
};

interface SettingsContextValue {
  settings: SiteSettings;
  loading: boolean;
  refresh: () => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  refresh: () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetchPublicSettings()
      .then((res) => setSettings(res.settings))
      .catch(() => {
        // Keep sane defaults if settings can't be fetched (e.g. backend down)
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refresh: load }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

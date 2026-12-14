
import { useEffect, useState } from 'react';
import { Loader2, Lock, Save, User } from 'lucide-react';

import {
  adminChangePassword,
  adminFetchSettings,
  adminUpdateSettings,
} from '../api/admin';

import type { SiteSettings } from '../types';

import { useAdminAuth } from '../context/AdminAuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../api/client';
import Spinner from '../components/Spinner';

export default function AdminSettings() {
  const { admin, refresh } = useAdminAuth();
  const { showToast } = useToast();

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const res = await adminFetchSettings();

        if (!cancelled) {
          setSettings(res.settings);
        }
      } catch (err) {
        if (!cancelled) {
          showToast(
            err instanceof ApiError
              ? err.message
              : 'Failed to load admin settings.',
            'error'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSettingsChange = <K extends keyof SiteSettings>(
    key: K,
    value: SiteSettings[K]
  ) => {
    setSettings((previous) =>
      previous ? { ...previous, [key]: value } : previous
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!settings) return;

    setSavingSettings(true);

    try {
      const res = await adminUpdateSettings(settings);

      setSettings(res.settings);

      showToast('Business settings updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Failed to save settings.',
        'error'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);

    try {
      await adminChangePassword(currentPassword, newPassword);

      showToast('Password changed successfully.', 'success');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      await refresh();
    } catch (err) {
      setPasswordError(
        err instanceof ApiError
          ? err.message
          : 'Failed to change password.'
      );
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-red-600">
          Unable to load settings. Please log in again or retry.
        </p>

        <button
          onClick={() => window.location.reload()}
          className="btn-primary mt-4"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="font-display text-2xl font-semibold text-brown-800 sm:text-3xl">
        Settings
      </h1>

      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <User className="h-5 w-5 text-gold-500" />
          <h2 className="font-display text-lg font-semibold text-brown-800">
            Admin Profile
          </h2>
        </div>

        <p className="text-sm text-brown-600">
          Email:{' '}
          <span className="font-medium text-brown-800">
            {admin?.email}
          </span>
        </p>

        {admin?.lastLoginAt && (
          <p className="mt-1 text-sm text-brown-500">
            Last login: {new Date(admin.lastLoginAt).toLocaleString('en-IN')}
          </p>
        )}
      </div>

      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Lock className="h-5 w-5 text-gold-500" />
          <h2 className="font-display text-lg font-semibold text-brown-800">
            Change Password
          </h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label-field">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
              autoComplete="current-password"
            />
          </div>

          <div>
            <label className="label-field">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field"
              autoComplete="new-password"
            />
            <p className="mt-1 text-xs text-brown-500">
              At least 8 characters, with uppercase, lowercase and a number.
            </p>
          </div>

          <div>
            <label className="label-field">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field"
              autoComplete="new-password"
            />
          </div>

          {passwordError && (
            <p className="text-sm text-red-600">{passwordError}</p>
          )}

          <button
            type="submit"
            disabled={changingPassword}
            className="btn-primary"
          >
            {changingPassword && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Change Password
          </button>
        </form>
      </div>

      <form
        onSubmit={handleSaveSettings}
        className="card space-y-4 p-6"
      >
        <h2 className="font-display text-lg font-semibold text-brown-800">
          Business Information
        </h2>

        <div>
          <label className="label-field">Business Name</label>
          <input
            value={settings.businessName}
            onChange={(e) =>
              handleSettingsChange('businessName', e.target.value)
            }
            className="input-field"
          />
        </div>

        <div>
          <label className="label-field">Tagline</label>
          <input
            value={settings.tagline}
            onChange={(e) =>
              handleSettingsChange('tagline', e.target.value)
            }
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field">Contact Phone</label>
            <input
              value={settings.contactPhone}
              onChange={(e) =>
                handleSettingsChange('contactPhone', e.target.value)
              }
              className="input-field"
              placeholder="+91 98765 43210"
            />
          </div>

          <div>
            <label className="label-field">WhatsApp Number</label>
            <input
              value={settings.whatsappNumber}
              onChange={(e) =>
                handleSettingsChange('whatsappNumber', e.target.value)
              }
              className="input-field"
              placeholder="+91 98765 43210"
            />
          </div>

          <div>
            <label className="label-field">Contact Email</label>
            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) =>
                handleSettingsChange('contactEmail', e.target.value)
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="label-field">Instagram URL</label>
            <input
              value={settings.instagramUrl}
              onChange={(e) =>
                handleSettingsChange('instagramUrl', e.target.value)
              }
              className="input-field"
              placeholder="https://instagram.com/yourbrand"
            />
          </div>
        </div>

        <div>
          <label className="label-field">Business Address</label>
          <textarea
            rows={2}
            value={settings.businessAddress}
            onChange={(e) =>
              handleSettingsChange('businessAddress', e.target.value)
            }
            className="input-field"
          />
        </div>

        <h2 className="pt-2 font-display text-lg font-semibold text-brown-800">
          Shipping & Payment
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field">Shipping Charge (₹)</label>
            <input
              type="number"
              min={0}
              value={settings.shippingCharge}
              onChange={(e) =>
                handleSettingsChange('shippingCharge', Number(e.target.value))
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="label-field">
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                handleSettingsChange(
                  'freeShippingThreshold',
                  Number(e.target.value)
                )
              }
              className="input-field"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-brown-700">
          <input
            type="checkbox"
            checked={settings.codEnabled}
            onChange={(e) =>
              handleSettingsChange('codEnabled', e.target.checked)
            }
            className="accent-gold-500"
          />
          Enable Cash on Delivery
        </label>

        <label className="flex items-center gap-2 text-sm text-brown-700">
          <input
            type="checkbox"
            checked={settings.manualPaymentEnabled}
            onChange={(e) =>
              handleSettingsChange('manualPaymentEnabled', e.target.checked)
            }
            className="accent-gold-500"
          />
          Enable Manual Payment (UPI / Bank Transfer)
        </label>

        {settings.manualPaymentEnabled && (
          <div>
            <label className="label-field">
              Manual Payment Instructions
            </label>
            <textarea
              rows={3}
              value={settings.manualPaymentInstructions}
              onChange={(e) =>
                handleSettingsChange(
                  'manualPaymentInstructions',
                  e.target.value
                )
              }
              className="input-field"
              placeholder="e.g. Pay via UPI to yourname@upi and share the screenshot on WhatsApp."
            />
          </div>
        )}

        <button
          type="submit"
          disabled={savingSettings}
          className="btn-primary"
        >
          {savingSettings ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </button>
      </form>
    </div>
  );
}

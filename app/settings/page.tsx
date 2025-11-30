'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import type { UserSettings } from '@/lib/types';

export default function SettingsPage() {
    const router = useRouter();
    const [settings, setSettings] = useState<UserSettings>({
        userId: '',
        timeLimitLevel1: 30,
        timeLimitLevel2: 20,
        timeLimitLevel3: 10,
        coolingPeriodPractice: 0,
        coolingPeriodExam: 15,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        async function fetchSettings() {
            try {
                const response = await fetch('/api/settings');
                if (response.ok) {
                    const data = await response.json();
                    setSettings(data);
                }
            } catch (error) {
                console.error('Error fetching settings:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchSettings();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings),
            });
            alert('Settings saved successfully!');
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <Card>
                <h1 className="text-3xl font-bold gradient-text mb-6">Settings</h1>

                <div className="space-y-6">
                    {/* Time Limits */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-slate-200">Time Limits per Level</h2>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Level 1 (Easy) - {settings.timeLimitLevel1} seconds
                                </label>
                                <input
                                    type="range"
                                    min="10"
                                    max="60"
                                    value={settings.timeLimitLevel1}
                                    onChange={(e) =>
                                        setSettings({ ...settings, timeLimitLevel1: parseInt(e.target.value) })
                                    }
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Level 2 (Medium) - {settings.timeLimitLevel2} seconds
                                </label>
                                <input
                                    type="range"
                                    min="5"
                                    max="45"
                                    value={settings.timeLimitLevel2}
                                    onChange={(e) =>
                                        setSettings({ ...settings, timeLimitLevel2: parseInt(e.target.value) })
                                    }
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Level 3 (Hard) - {settings.timeLimitLevel3} seconds
                                </label>
                                <input
                                    type="range"
                                    min="5"
                                    max="30"
                                    value={settings.timeLimitLevel3}
                                    onChange={(e) =>
                                        setSettings({ ...settings, timeLimitLevel3: parseInt(e.target.value) })
                                    }
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Cooling Periods */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-slate-200">Cooling Periods</h2>
                        <p className="text-sm text-slate-400">Minimum time before you can end a session early.</p>

                        <div className="space-y-6">
                            {/* Practice Mode */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Practice Mode
                                </label>
                                <div className="flex gap-2 items-center">
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Hours</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={Math.floor(settings.coolingPeriodPractice / 3600)}
                                            onChange={(e) => {
                                                const h = parseInt(e.target.value) || 0;
                                                const m = Math.floor((settings.coolingPeriodPractice % 3600) / 60);
                                                const s = settings.coolingPeriodPractice % 60;
                                                setSettings({ ...settings, coolingPeriodPractice: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Minutes</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={Math.floor((settings.coolingPeriodPractice % 3600) / 60)}
                                            onChange={(e) => {
                                                const h = Math.floor(settings.coolingPeriodPractice / 3600);
                                                const m = parseInt(e.target.value) || 0;
                                                const s = settings.coolingPeriodPractice % 60;
                                                setSettings({ ...settings, coolingPeriodPractice: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Seconds</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={settings.coolingPeriodPractice % 60}
                                            onChange={(e) => {
                                                const h = Math.floor(settings.coolingPeriodPractice / 3600);
                                                const m = Math.floor((settings.coolingPeriodPractice % 3600) / 60);
                                                const s = parseInt(e.target.value) || 0;
                                                setSettings({ ...settings, coolingPeriodPractice: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Exam Mode */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Exam Mode
                                </label>
                                <div className="flex gap-2 items-center">
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Hours</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={Math.floor(settings.coolingPeriodExam / 3600)}
                                            onChange={(e) => {
                                                const h = parseInt(e.target.value) || 0;
                                                const m = Math.floor((settings.coolingPeriodExam % 3600) / 60);
                                                const s = settings.coolingPeriodExam % 60;
                                                setSettings({ ...settings, coolingPeriodExam: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Minutes</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={Math.floor((settings.coolingPeriodExam % 3600) / 60)}
                                            onChange={(e) => {
                                                const h = Math.floor(settings.coolingPeriodExam / 3600);
                                                const m = parseInt(e.target.value) || 0;
                                                const s = settings.coolingPeriodExam % 60;
                                                setSettings({ ...settings, coolingPeriodExam: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="text-xs text-slate-500 block mb-1">Seconds</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={settings.coolingPeriodExam % 60}
                                            onChange={(e) => {
                                                const h = Math.floor(settings.coolingPeriodExam / 3600);
                                                const m = Math.floor((settings.coolingPeriodExam % 3600) / 60);
                                                const s = parseInt(e.target.value) || 0;
                                                setSettings({ ...settings, coolingPeriodExam: h * 3600 + m * 60 + s });
                                            }}
                                            className="input-field w-full"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Defaults Button */}
                    <div className="pt-4 border-t border-slate-700">
                        <Button
                            onClick={() =>
                                setSettings({
                                    ...settings,
                                    timeLimitLevel1: 30,
                                    timeLimitLevel2: 20,
                                    timeLimitLevel3: 10,
                                    coolingPeriodPractice: 0,
                                    coolingPeriodExam: 900, // 15 minutes
                                })
                            }
                            variant="outline"
                            className="w-full"
                        >
                            Reset to Defaults
                        </Button>
                    </div>

                    {/* Save Button */}
                    <Button onClick={handleSave} loading={saving} variant="primary" className="w-full">
                        Save Settings
                    </Button>
                </div>
            </Card>
        </div>
    );
}

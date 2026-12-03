import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants from 'expo-constants';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Card, Chip, Divider, Field, Input, ListRow, Row, Screen, Segmented, SectionTitle, ToggleRow, Txt } from '@/components/ui';
import { loadSettings, saveSetting, type Settings } from '@/db/settings';
import { clearStoredNotificationIds, exportAll, importAll } from '@/db/backup';
import { CURRENCIES, formatMoney, type Grouping } from '@/lib/money';
import { cancelAllReminders, ensureNotificationPermission } from '@/lib/notifications';
import { rescheduleAll } from '@/lib/reminders';
import { pickBackupFile, shareBackupFile } from '@/lib/backupFiles';
import { bumpData, useApp } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function SettingsScreen() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const settings = useApp((s) => s.settings);
  const patch = useApp((s) => s.patchSettings);
  const setAll = useApp((s) => s.setSettings);
  const [name, setName] = useState(settings.name);
  const [customSymbol, setCustomSymbol] = useState('');
  const [busy, setBusy] = useState(false);

  const set = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    patch({ [key]: value } as Partial<Settings>);
    await saveSetting(db, key, value);
  };

  const fmt = { symbol: settings.currencySymbol, grouping: settings.grouping };

  const toggleLock = async (on: boolean) => {
    if (!on) return set('lockEnabled', false);
    if (Platform.OS === 'web') return notify('Not available here', 'App lock works on your phone.');
    // A fingerprint/face or just a screen PIN/pattern is enough: the prompt falls back to the PIN.
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) {
      return notify('Set up a screen lock first', 'Add a fingerprint, face or PIN in your phone settings, then try again.');
    }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on app lock' });
    if (res.success) await set('lockEnabled', true);
  };

  const toggleReminders = async (key: 'taskReminders' | 'moneyReminders', on: boolean) => {
    if (on && !(await ensureNotificationPermission()) && Platform.OS !== 'web') {
      notify('Notifications are off', 'Allow notifications for Everything in your phone settings to get reminders.');
    }
    await set(key, on);
    const next = { ...settings, [key]: on };
    await rescheduleAll(db, { tasks: next.taskReminders, money: next.moneyReminders, fmt });
  };

  const exportBackup = async () => {
    setBusy(true);
    try {
      const backup = await exportAll(db);
      await shareBackupFile(JSON.stringify(backup));
    } catch (e) {
      notify('Backup failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async () => {
    if (!(await confirm('Restore from a backup?', 'Everything currently in the app will be replaced with the backup’s contents.', 'Choose file'))) return;
    setBusy(true);
    try {
      const text = await pickBackupFile();
      if (text == null) return;
      const res = await importAll(db, text);
      if (!res.ok) return notify('Could not restore', res.reason);
      await cancelAllReminders();
      await clearStoredNotificationIds(db);
      const restored = await loadSettings(db);
      setAll(restored);
      setName(restored.name);
      await rescheduleAll(db, { tasks: restored.taskReminders, money: restored.moneyReminders, fmt: { symbol: restored.currencySymbol, grouping: restored.grouping } });
      bumpData();
      notify('Restored 🎉', `${res.rows} records brought back.`);
    } catch (e) {
      notify('Could not restore', String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Settings" subtitle="Make it yours">
      <Card style={{ gap: 12 }}>
        <Field label="What should I call you?">
          <Input value={name} onChangeText={setName} onBlur={() => set('name', name.trim())} onSubmitEditing={() => set('name', name.trim())} placeholder="Your name" />
        </Field>
        <Field label="Theme">
          <Segmented
            value={settings.themeMode}
            onChange={(v) => set('themeMode', v)}
            options={[
              { key: 'system', label: 'Auto' },
              { key: 'light', label: '☀️ Morning tea' },
              { key: 'dark', label: '🌙 Cocoa night' },
            ]}
          />
        </Field>
      </Card>

      <SectionTitle title="Money" />
      <Card style={{ gap: 12 }}>
        <Field label="Currency">
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {CURRENCIES.map((cur) => (
              <Chip key={cur.code} label={cur.symbol === cur.code ? cur.code : `${cur.symbol} · ${cur.code}`} selected={settings.currencySymbol === cur.symbol} onPress={() => set('currencySymbol', cur.symbol)} />
            ))}
          </Row>
          <Row gap={8}>
            <Input value={customSymbol} onChangeText={setCustomSymbol} placeholder="Other symbol" style={{ flex: 1 }} />
            <Button small variant="soft" label="Use" onPress={() => {
                if (customSymbol.trim()) return set('currencySymbol', customSymbol.trim());
              }} />
          </Row>
        </Field>
        <Field label="Number style" hint={`Example: ${formatMoney(125000000, fmt)}`}>
          <Segmented<Grouping>
            value={settings.grouping}
            onChange={(v) => set('grouping', v)}
            options={[
              { key: 'intl', label: '1,250,000' },
              { key: 'lakh', label: '12,50,000' },
            ]}
          />
        </Field>
        <Divider />
        <ListRow emoji="🏷️" title="Categories" subtitle="Add or rename spending & income types" onPress={() => router.push('/money/categories')} />
        <ListRow emoji="🏦" title="Accounts" subtitle="Cash, banks and wallets" onPress={() => router.push('/money/accounts')} />
      </Card>

      <SectionTitle title="Privacy & reminders" />
      <Card style={{ gap: 6 }}>
        <ToggleRow label="App lock" sub="Ask for fingerprint or PIN when opening" value={settings.lockEnabled} onChange={toggleLock} />
        <Divider />
        <ToggleRow label="Task reminders" sub="When a task has a due time" value={settings.taskReminders} onChange={(v) => toggleReminders('taskReminders', v)} />
        <ToggleRow label="Money reminders" sub="Paydays, bills and loan due dates" value={settings.moneyReminders} onChange={(v) => toggleReminders('moneyReminders', v)} />
        <Divider />
        <ToggleRow label="Fresh quotes online" sub="Fetch new lines from ZenQuotes.io in Lift" value={settings.onlineQuotes} onChange={(v) => set('onlineQuotes', v)} />
      </Card>

      <SectionTitle title="Backup" />
      <Card style={{ gap: 10 }}>
        <Txt v="small">
          Everything is stored only on this phone. Save a backup now and then (to Google Drive, WhatsApp to yourself, or Files) so you never lose it.
        </Txt>
        <Button label="Save a backup" icon="cloud-upload-outline" onPress={exportBackup} disabled={busy} />
        <Button label="Restore from backup" icon="cloud-download-outline" variant="ghost" onPress={importBackup} disabled={busy} />
      </Card>

      <View style={{ alignItems: 'center', gap: 4, marginTop: 16 }}>
        <Text style={{ fontSize: 28 }}>☕</Text>
        <Txt v="h3">Everything</Txt>
        <Txt v="small" color={c.muted}>
          Version {Constants.expoConfig?.version ?? '1.0.0'} · made with care, just for you
        </Txt>
      </View>
    </Screen>
  );
}

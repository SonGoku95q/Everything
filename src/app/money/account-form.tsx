import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { AmountInput, Button, Chip, Field, Input, Row, Screen, ToggleRow, Txt } from '@/components/ui';
import { deleteOrArchiveAccount, getAccount, saveAccount } from '@/db/money';
import { ACCOUNT_TYPES } from '@/data/defaults';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function AccountForm() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [emoji, setEmoji] = useState('🏦');
  const [opening, setOpening] = useState(0);
  const [archived, setArchived] = useState(false);

  useEffect(() => {
    if (!editingId) return;
    getAccount(db, editingId).then((a) => {
      if (a) {
        setName(a.name);
        setType(a.type);
        setEmoji(a.emoji);
        setOpening(a.opening_balance);
        setArchived(!!a.archived);
      }
      setMissing(!a);
      setLoaded(true);
    });
  }, [db, editingId]);

  const save = async () => {
    if (!name.trim()) return notify('Give it a name', 'e.g. Meezan Bank, JazzCash, Wallet');
    await saveAccount(db, { id: editingId, name: name.trim(), type, emoji, opening_balance: opening, archived: archived ? 1 : 0 });
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (!(await confirm('Remove this account?', 'If it has history it will be archived instead, so your records stay correct.', 'Remove'))) return;
    const result = await deleteOrArchiveAccount(db, editingId);
    bumpData();
    if (result === 'archived') notify('Archived', 'This account has history, so it was archived instead of deleted.');
    goBack();
  };

  if (!loaded) return <Screen back title="Account"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Account"><Txt>This account no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit account' : 'New account'} padBottom={60}>
      <Field label="Name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Meezan Bank, JazzCash, Easypaisa" autoFocus={!editingId} />
      </Field>
      <Field label="Type">
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {ACCOUNT_TYPES.map((t) => (
            <Chip
              key={t.key}
              emoji={t.emoji}
              label={t.label}
              selected={type === t.key}
              onPress={() => {
                setType(t.key);
                setEmoji(t.emoji);
              }}
            />
          ))}
        </Row>
      </Field>
      <Field label="Money in it right now" hint="Your starting amount. Don't add this again as income, or it will count twice.">
        <AmountInput value={opening} onChange={setOpening} />
      </Field>
      {editingId ? <ToggleRow label="Archived" sub="Hide from pickers and totals" value={archived} onChange={setArchived} /> : null}
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Remove account" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}

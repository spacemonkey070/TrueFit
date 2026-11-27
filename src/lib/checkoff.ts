import { Alert } from 'react-native';

import { NfcUnavailableError, scanToken } from './nfc';
import { useStore } from './store';
import type { DateKey, ScheduledTask } from './types';

/**
 * Checks off a task by scanning an NFC token. If the task is bound to a specific token,
 * only that token counts; otherwise any registered token does.
 * Returns true when the task was marked complete.
 */
export async function checkOffWithNfc(task: ScheduledTask, date: DateKey): Promise<boolean> {
  const { tokens, profile, completeTask } = useStore.getState();

  if (tokens.length === 0) {
    if (profile.allowManualCheckoff) {
      completeTask(date, task.id, null);
      return true;
    }
    Alert.alert('No tokens yet', 'Register an NFC token in Settings before checking off tasks.');
    return false;
  }

  const required = task.nfcTokenId ? tokens.find((t) => t.id === task.nfcTokenId) : null;
  let uid: string | null;
  try {
    uid = await scanToken(
      required ? `Scan "${required.label}" to finish ${task.title}` : `Scan a token to finish ${task.title}`,
    );
  } catch (e) {
    if (e instanceof NfcUnavailableError && profile.allowManualCheckoff) {
      completeTask(date, task.id, null);
      return true;
    }
    Alert.alert('NFC unavailable', (e as Error).message);
    return false;
  }
  if (!uid) return false;

  if (required && uid !== required.id) {
    Alert.alert('Wrong token', `${task.title} needs the "${required.label}" token.`);
    return false;
  }
  const match = tokens.find((t) => t.id === uid);
  if (!match) {
    Alert.alert('Unknown token', 'That token is not registered. Add it in Settings first.');
    return false;
  }
  completeTask(date, task.id, match.id);
  return true;
}

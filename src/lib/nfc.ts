import { Platform } from 'react-native';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

let started: Promise<boolean> | null = null;

/** Starts the NFC manager once. Resolves false on devices without NFC (or in Expo Go). */
export function initNfc(): Promise<boolean> {
  if (!started) {
    started = (async () => {
      try {
        const supported = await NfcManager.isSupported();
        if (!supported) return false;
        await NfcManager.start();
        return true;
      } catch {
        return false;
      }
    })();
  }
  return started;
}

export class NfcUnavailableError extends Error {}

// NTAG21x stickers and cards are the cheap, common choice. On iOS they surface as MIFARE;
// tag sessions (not NDEF sessions) are needed there to read the hardware UID.
const TECHS =
  Platform.OS === 'ios'
    ? [NfcTech.MifareIOS, NfcTech.Iso15693IOS]
    : [NfcTech.NfcA, NfcTech.Ndef, NfcTech.NfcV, NfcTech.IsoDep, NfcTech.MifareUltralight];

/**
 * Waits for the user to tap an NFC token and returns its UID (uppercase hex),
 * or null if the scan was cancelled.
 */
export async function scanToken(prompt = 'Hold your phone near your TrueFit token'): Promise<string | null> {
  const ok = await initNfc();
  if (!ok) throw new NfcUnavailableError('NFC is not available on this device.');
  if (Platform.OS === 'android' && !(await NfcManager.isEnabled())) {
    throw new NfcUnavailableError('NFC is turned off. Turn it on in your phone settings.');
  }
  try {
    await NfcManager.requestTechnology(TECHS, { alertMessage: prompt });
    const tag = await NfcManager.getTag();
    if (!tag?.id) return null;
    if (Platform.OS === 'ios') await NfcManager.setAlertMessageIOS('Token scanned ✓');
    return String(tag.id).replace(/[^0-9a-f]/gi, '').toUpperCase();
  } catch {
    // User cancelled the system sheet, or the tag moved away mid-read.
    return null;
  } finally {
    NfcManager.cancelTechnologyRequest().catch(() => {});
  }
}

export function cancelScan() {
  NfcManager.cancelTechnologyRequest().catch(() => {});
}

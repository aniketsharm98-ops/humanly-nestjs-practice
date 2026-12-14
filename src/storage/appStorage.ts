import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoData } from '../data/demoData';
import { AppData } from '../types';

const STORAGE_KEY = '@fanmire/app-data-v1';
const LEGACY_STORAGE_KEY = '@kindred/app-data-v1';
let pendingWrite: Promise<void> = Promise.resolve();

export async function loadAppData(): Promise<AppData> {
  let raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy !== null) {
      await AsyncStorage.setItem(STORAGE_KEY, legacy);
      raw = legacy;
    }
  }

  if (raw === null) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(demoData));
    return demoData;
  }

  try {
    const saved = JSON.parse(raw) as Partial<AppData>;
    return {
      ...demoData,
      ...saved,
      notificationPreferences: { ...demoData.notificationPreferences, ...saved.notificationPreferences },
      privacyPreferences: { ...demoData.privacyPreferences, ...saved.privacyPreferences },
      membershipHistory: saved.membershipHistory || demoData.membershipHistory,
    };
  } catch (error) {
    throw new Error(`Saved app data could not be read: ${String(error)}`);
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  const serialized = JSON.stringify(data);
  pendingWrite = pendingWrite.catch(() => undefined).then(() => AsyncStorage.setItem(STORAGE_KEY, serialized));
  await pendingWrite;
}

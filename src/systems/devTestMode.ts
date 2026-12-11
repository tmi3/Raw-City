import { Capacitor } from '@capacitor/core';

/**
 * Master switch for temporary Developer Test Mode.
 * Set to `false` to immediately restore 100% of original purchase, level, shard, and progression requirements.
 */
export const DEVELOPER_TEST_MODE_ENABLED = true;

/**
 * Active ONLY in local web development builds.
 * Automatically disabled in production web bundles (`vite build`) and APK / Google Play builds (`Capacitor.isNativePlatform()`).
 */
export const IS_DEVELOPER_TEST_MODE: boolean =
  DEVELOPER_TEST_MODE_ENABLED &&
  import.meta.env?.DEV === true &&
  !import.meta.env?.PROD &&
  typeof window !== 'undefined' &&
  !Capacitor.isNativePlatform();

/** Starting player level in Developer Test Mode without altering saved player data. */
export const DEV_TEST_EFFECTIVE_LEVEL = 1;

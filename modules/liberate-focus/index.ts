import { requireOptionalNativeModule } from 'expo';

type Native = {
  supported: boolean;
  hasAccess(): boolean;
  isActive(): boolean;
  openAccessSettings(): void;
  start(): boolean;
  stop(): boolean;
};

// Absent sur le web et dans Expo Go : on se replie sur un module inerte.
const native = requireOptionalNativeModule<Native>('LiberateFocus');

export const focusSupported = !!native?.supported;
export const hasFocusAccess = () => (native ? native.hasAccess() : false);
export const isDndActive = () => (native ? native.isActive() : false);
export const openFocusAccess = () => native?.openAccessSettings();
export const startDnd = () => (native ? native.start() : false);
export const stopDnd = () => (native ? native.stop() : true);

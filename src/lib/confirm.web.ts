/** Web: react-native-web's Alert has no buttons, so use the browser dialog. */
export async function confirmAsync(message: string, _confirmLabel?: string): Promise<boolean> {
  return globalThis.confirm?.(message) ?? true;
}

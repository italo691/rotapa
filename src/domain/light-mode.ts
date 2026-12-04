export interface LightModeBridge {
  apply: () => void;
  observeAppearance: (listener: (scheme: string | null | undefined) => void) => () => void;
  observeForeground: (listener: () => void) => () => void;
}
export function keepLightMode(bridge: LightModeBridge): () => void {
  let disposed = false;
  const apply = () => { if (!disposed) bridge.apply(); };
  const removeAppearance = bridge.observeAppearance(scheme => { if (scheme !== "light") apply(); });
  const removeForeground = bridge.observeForeground(apply);
  apply();
  return () => {
    disposed = true;
    removeAppearance();
    removeForeground();
  };
}

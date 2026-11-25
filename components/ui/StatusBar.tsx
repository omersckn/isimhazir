// Gerçek cihazın durum çubuğu / çentiği için üst boşluk bırakır.
export function StatusBar() {
  return <div className="flex-shrink-0" style={{ height: "calc(env(safe-area-inset-top, 0px) + 12px)" }} />;
}

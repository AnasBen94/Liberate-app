// Pages HTML embarquées comme ressources (l'Atelier d'avatar), chargées avec expo-asset.
declare module '*.html' {
  const asset: number;
  export default asset;
}

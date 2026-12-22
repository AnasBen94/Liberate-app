import data from './portraits.json';

/**
 * Avatars 3D prêts à choisir, faits avec l'Atelier d'Anas : les réglages sont dans `portraits.json`, les images dans
 * `assets/avatars` (rendues par `scripts/avatar-pack/portraits.py`). Seul le nom (« p07 ») est enregistré et partagé
 * avec les amis : rien à envoyer ni à vérifier, l'image est déjà dans l'appli.
 */
export const PORTRAIT_IDS = Object.keys(data).sort() as PortraitId[];
export type PortraitId = keyof typeof data;

export const isPortrait = (x: unknown): x is PortraitId => typeof x === 'string' && Object.prototype.hasOwnProperty.call(data, x);

/** Les mêmes réglages au format de l'Atelier, pour partir de cet avatar et le modifier. */
export const portraitSettings = (id: PortraitId) => JSON.stringify({ version: 6, options: data[id], offsets: {} });

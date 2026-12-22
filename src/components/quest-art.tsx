import { Image } from 'expo-image';
import { View } from 'react-native';

import { localDay } from '@/lib/progression';
import { MOOD_FACES, questArt, type QuestArtId } from '@/lib/questArt';
import { isMinorProfile, useApp } from '@/store/app';

/** Dessins à plat des quêtes (fond transparent), avec leur proportion largeur / hauteur. Source : scripts/avatar-pack/plats.py. */
const ART: Record<QuestArtId, { src: number; ratio: number }> = {
  salle: { src: require('../../assets/plats/salle.webp'), ratio: 352 / 404 },
  sac: { src: require('../../assets/plats/sac.webp'), ratio: 390 / 356 },
  repas: { src: require('../../assets/plats/repas.webp'), ratio: 408 / 360 },
  lune: { src: require('../../assets/plats/lune.webp'), ratio: 384 / 384 },
  cible: { src: require('../../assets/plats/cible.webp'), ratio: 412 / 429 },
  cafe: { src: require('../../assets/plats/cafe.webp'), ratio: 408 / 372 },
  carte: { src: require('../../assets/plats/carte.webp'), ratio: 384 / 344 },
  decouvrir: { src: require('../../assets/plats/decouvrir.webp'), ratio: 388 / 404 },
  sortie: { src: require('../../assets/plats/sortie.webp'), ratio: 384 / 380 },
  message: { src: require('../../assets/plats/message.webp'), ratio: 376 / 408 },
  appel: { src: require('../../assets/plats/appel.webp'), ratio: 370 / 359 },
  telephone: { src: require('../../assets/plats/telephone.webp'), ratio: 434 / 392 },
  lettre: { src: require('../../assets/plats/lettre.webp'), ratio: 368 / 372 },
  relax: { src: require('../../assets/plats/relax.webp'), ratio: 440 / 388 },
  eau: { src: require('../../assets/plats/eau.webp'), ratio: 416 / 417 },
  zen: { src: require('../../assets/plats/zen.webp'), ratio: 400 / 414 },
  inquiet: { src: require('../../assets/plats/inquiet.webp'), ratio: 368 / 368 },
  neutre: { src: require('../../assets/plats/neutre.webp'), ratio: 368 / 368 },
  heureux: { src: require('../../assets/plats/heureux.webp'), ratio: 368 / 368 },
};

/** Le dessin du jour pour une quête (rien pour les sorties entre amis, qui ont leur affiche). */
export function useQuestArt(questId: string): QuestArtId | undefined {
  const minor = useApp((s) => isMinorProfile(s.profile));
  return questArt(questId, localDay(), minor);
}

/** Purement décoratif : le titre de la quête dit déjà tout. */
export function QuestArt({ id, height }: { id: QuestArtId; height: number }) {
  return <Image source={ART[id].src} style={{ height, width: height * ART[id].ratio }} contentFit="contain" transition={200} accessible={false} />;
}

/** Les trois visages côte à côte, pour la carte « Comment tu te sens ? ». */
export function MoodRow({ size }: { size: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, alignSelf: 'stretch', justifyContent: 'center' }}>
      {MOOD_FACES.map((f) => (
        <QuestArt key={f.id} id={f.id} height={size} />
      ))}
    </View>
  );
}

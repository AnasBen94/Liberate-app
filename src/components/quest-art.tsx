import { Image } from 'expo-image';
import { View } from 'react-native';

import { localDay } from '@/lib/progression';
import { MOOD_FACES, questArt, type QuestArtId } from '@/lib/questArt';
import { isMinorProfile, useApp } from '@/store/app';

/** Dessins colorés des quêtes (fond transparent), avec leur proportion largeur / hauteur. */
const ART: Record<QuestArtId, { src: number; ratio: number }> = {
  lettre: { src: require('../../assets/quetes/lettre.webp'), ratio: 317 / 336 },
  message: { src: require('../../assets/quetes/message.webp'), ratio: 335 / 353 },
  appel: { src: require('../../assets/quetes/appel.webp'), ratio: 331 / 327 },
  telephone: { src: require('../../assets/quetes/telephone.webp'), ratio: 334 / 313 },
  sortie: { src: require('../../assets/quetes/sortie.webp'), ratio: 338 / 343 },
  cafe: { src: require('../../assets/quetes/cafe.webp'), ratio: 342 / 314 },
  carte: { src: require('../../assets/quetes/carte.webp'), ratio: 620 / 557 },
  decouvrir: { src: require('../../assets/quetes/decouvrir.webp'), ratio: 508 / 620 },
  cible: { src: require('../../assets/quetes/cible.webp'), ratio: 569 / 547 },
  repas: { src: require('../../assets/quetes/repas.webp'), ratio: 555 / 495 },
  salle: { src: require('../../assets/quetes/salle.webp'), ratio: 502 / 581 },
  sac: { src: require('../../assets/quetes/sac.webp'), ratio: 572 / 514 },
  relax: { src: require('../../assets/quetes/relax.webp'), ratio: 620 / 546 },
  lune: { src: require('../../assets/quetes/lune.webp'), ratio: 488 / 571 },
  inquiet: { src: require('../../assets/quetes/inquiet.webp'), ratio: 1 },
  neutre: { src: require('../../assets/quetes/neutre.webp'), ratio: 1 },
  heureux: { src: require('../../assets/quetes/heureux.webp'), ratio: 1 },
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

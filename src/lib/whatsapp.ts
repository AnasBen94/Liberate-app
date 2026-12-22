import { Linking, Share } from 'react-native';

/**
 * Invitation par WhatsApp, l'appli que presque tout le monde a déjà, même sur un petit téléphone. La personne choisit
 * elle-même à qui l'envoyer : Liberate ne lit pas ses contacts. Sans WhatsApp, on ouvre le partage du téléphone.
 */
export async function shareOnWhatsApp(text: string) {
  try {
    await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
  } catch {
    await Share.share({ message: text }).catch(() => undefined);
  }
}

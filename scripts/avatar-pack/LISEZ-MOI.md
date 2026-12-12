# Pièces d'avatar (pack « 30 Flat Design Avatars »)

`src/lib/avatarPack.ts` est généré par ces scripts ; ne pas le modifier à la main.

1. `dedup.json` : les formes des 30 avatars du PDF du pack (export `pdftocairo -svg`, ramenées en 200 × 200,
   doublons retirés). Ni le PDF ni ce fichier ne sont versionnés : vérifier la licence du pack.
2. `classify.py` devine le rôle de chaque forme (visage, yeux, cheveux, tenue, barbe, lunettes…).
3. `build_pack.py` applique les corrections avatar par avatar (`SPEC` : rôles, couleurs recolorables, noms,
   niveaux), ramène les pièces de tête sur le visage de référence (avatar 27) et écrit `pack.json`.
4. `gen_ts.py` choisit les variantes (yeux, bouches, nez, sourcils) et écrit `src/lib/avatarPack.ts`.

```bash
cd scripts/avatar-pack && python3 gen_ts.py
```

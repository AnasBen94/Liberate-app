// Ajoute les pages .html aux ressources embarquées (l'Atelier d'avatar, assets/avatar/atelier.html).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('html');

module.exports = config;

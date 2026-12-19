// En production le serveur est lance par pm2 sans lire .env : on le charge ici, avant la
// premiere requete (le secret de session de la couche cyrion-core s'y trouve).
// Les variables deja definies gardent la priorite.
export default defineNitroPlugin(() => {
  try {
    process.loadEnvFile()
  } catch {
    // pas de .env : on garde l'environnement tel quel
  }
})

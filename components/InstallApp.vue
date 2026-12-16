<script setup lang="ts">
// Bouton « Installer l'application » : invite native quand le navigateur la propose (Chrome, Edge),
// sinon une petite fenêtre qui donne les étapes du menu du navigateur (Firefox, Safari). Caché une fois installée.
const { installed, browser, steps, promptInstall } = useInstallPrompt()
const { isDarkMode } = useTheme()
const help = ref(false)
const names: Record<string, string> = { firefox: 'Firefox', chrome: 'Chrome', edge: 'Edge', samsung: 'Samsung Internet', safari: 'Safari', other: 'votre navigateur' }

async function onClick() {
  if (!(await promptInstall())) help.value = true
}
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') help.value = false }
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div v-if="!installed">
    <button
        type="button"
        class="flex items-center gap-2 min-h-[44px] px-3 rounded-lg transition-colors text-sm font-semibold"
        :class="isDarkMode ? 'text-white hover:bg-white/10' : 'text-gray-800 hover:bg-gray-200'"
        title="Installer l'appli sur l'écran d'accueil : elle s'ouvre ensuite en plein écran"
        @click="onClick">
      <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v12m0 0l-4-4m4 4l4-4M5 19h14" />
      </svg>
      <span>Installer l'application</span>
    </button>
    <Teleport to="body">
      <div v-if="help" class="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="install-title" @click.self="help = false">
        <div class="w-full max-w-md p-4 bg-gray-800 border border-gray-600 rounded-xl shadow-xl text-white">
          <h2 id="install-title" class="text-lg font-bold text-purple-300">Installer l'application</h2>
          <p class="mt-1 text-sm text-gray-300">Avec {{ names[browser] }} : l'appli s'installe depuis le menu du navigateur, sans fichier à télécharger.</p>
          <ol class="mt-3 list-decimal pl-5 space-y-2 text-sm">
            <li v-for="s in steps" :key="s">{{ s }}</li>
          </ol>
          <button type="button" class="mt-4 w-full min-h-[44px] px-4 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold" @click="help = false">Fermer</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

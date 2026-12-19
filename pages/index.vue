<!-- pages/index.vue -->
<script setup lang="ts">
import {useAppStore} from "../stores/app";

const appStore = useAppStore()
const { isDarkMode } = useTheme()
const router = useRouter()
const { isAuthenticated, user: authUser, isLoading: authLoading, hasAccess, initKeycloak, login, logout, redirectToPortal } = useAuth()

onMounted(async () => {
  await initKeycloak()
  if (isAuthenticated.value) loadLevels()
})

// Mes droits : seul un MJ (propriétaire ou admin) crée et gère des campagnes
const campaignLevels = ref<string[]>([])
const canManage = computed(() => campaignLevels.value.length === 0 || campaignLevels.value.some(l => l === 'owner' || l === 'admin'))
const loadLevels = async () => {
  try {
    const campaigns = await $fetch<Array<{ level?: string }>>('/api/campaigns')
    campaignLevels.value = campaigns.map(c => c.level || '')
  } catch {
    // sans la liste, on garde l'affichage par défaut
  }
}

const openPdf = (path: string) => {
  window.open(path, '_blank')
}

</script>

<template>
  <div
      class="min-h-screen p-6 transition-colors duration-300"
      :class="isDarkMode
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
        : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'">

    <!-- Loading auth -->
    <div v-if="authLoading" class="flex justify-center items-center min-h-screen">
      <span class="text-4xl animate-spin">⚔️</span>
    </div>

    <!-- Accès refusé -->
    <div v-else-if="!hasAccess" class="flex flex-col justify-center items-center min-h-screen text-center px-4">
      <div class="text-6xl mb-6">🚫</div>
      <h1 class="text-2xl font-bold mb-4" :class="isDarkMode ? 'text-white' : 'text-gray-800'">Accès non autorisé</h1>
      <p class="mb-6" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'" v-if="!isAuthenticated">
        Vous devez vous connecter pour accéder à cette application.
      </p>
      <p class="mb-6" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'" v-else>
        Vous n'avez pas les droits d'accès à cette application.
      </p>
      <div class="flex gap-4">
        <button v-if="!isAuthenticated" @click="login"
                class="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-500 hover:to-orange-500">
          Se connecter
        </button>
        <button @click="redirectToPortal"
                class="px-6 py-3 rounded-xl font-semibold"
                :class="isDarkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'">
          Retour au portail
        </button>
      </div>
    </div>

    <!-- Contenu principal -->
    <div v-else class="max-w-4xl mx-auto">

      <!-- En-tête avec logo/titre -->
      <div class="text-center mb-12">
        <div class="flex justify-between items-center max-w-4xl mx-auto mb-4">
          <a href="https://cyriongames.fr" class="px-3 py-1 rounded-lg text-sm transition-colors"
             :class="isDarkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'">
            ← Portail
          </a>
          <div class="flex items-center gap-3">
            <span class="text-sm" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">{{ authUser?.name }}</span>
            <button @click="logout" class="p-2 rounded-lg transition-colors"
                    :class="isDarkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'"
                    title="Déconnexion">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
        <h1
            class="text-5xl font-bold mb-4 tracking-wide"
            :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          Gloomhaven Companion
        </h1>
      </div>

      <!-- Section Ressources -->
      <div
          class="backdrop-blur-sm rounded-2xl p-6 shadow-2xl mb-6 transition-colors duration-300"
          :class="isDarkMode
            ? 'bg-gradient-to-r from-slate-700/90 to-slate-600/80 border border-white/10'
            : 'bg-gradient-to-r from-white/90 to-blue-100/80 border border-gray-200'">
        <h2
            class="text-2xl font-bold mb-4 flex items-center gap-2"
            :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          <span class="text-3xl">📚</span>
          Ressources
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
              @click="openPdf('/img/Books/ca-gloomhaven-regle.pdf')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-indigo-700 hover:to-indigo-800 transition-all hover:-translate-y-1">
            <span class="text-2xl">📖</span>
            <span class="text-lg">Règles</span>
          </button>
          <button
              @click="openPdf('/img/Books/Gloomhaven (VF) - Campagne Principale v1.2.pdf')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-purple-700 hover:to-purple-800 transition-all hover:-translate-y-1">
            <span class="text-2xl">📜</span>
            <span class="text-lg">Scénarios</span>
          </button>
        </div>
      </div>

      <!-- Section Campagne -->
      <div
          class="backdrop-blur-sm rounded-2xl p-6 shadow-2xl mb-6 transition-colors duration-300"
          :class="isDarkMode
            ? 'bg-gradient-to-r from-slate-700/90 to-slate-600/80 border border-white/10'
            : 'bg-gradient-to-r from-white/90 to-blue-100/80 border border-gray-200'">
        <h2
            class="text-2xl font-bold mb-4 flex items-center gap-2"
            :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          <span class="text-3xl">🎮</span>
          Campagne
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
              v-if="canManage"
              @click="navigateTo('/create-campaign')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-green-700 hover:to-green-800 transition-all hover:-translate-y-1">
            <span class="text-2xl">➕</span>
            <span class="text-lg">Nouvelle campagne</span>
          </button>

          <button
              @click="navigateTo('/campaigns')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all hover:-translate-y-1">
            <span class="text-2xl">📁</span>
            <span class="text-lg">Charger une campagne</span>
          </button>
        </div>
      </div>

      <!-- Section Mes personnages -->
      <div
          class="backdrop-blur-sm rounded-2xl p-6 shadow-2xl mb-6 transition-colors duration-300"
          :class="isDarkMode
            ? 'bg-gradient-to-r from-slate-700/90 to-slate-600/80 border border-white/10'
            : 'bg-gradient-to-r from-white/90 to-blue-100/80 border border-gray-200'">
        <h2
            class="text-2xl font-bold mb-4 flex items-center gap-2"
            :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          <span class="text-3xl">🎯</span>
          Mes personnages
        </h2>
        <p
            class="text-sm mb-4"
            :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
          Retrouvez le personnage rattaché à votre compte et rejoignez la partie en cours. Pas encore de personnage ? Demandez au MJ de rattacher votre personnage à votre compte.
        </p>
        <button
            @click="navigateTo('/player')"
            class="flex items-center justify-center gap-3 min-h-[44px] bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-green-700 hover:to-green-800 transition-all hover:-translate-y-1">
          <span class="text-2xl">🧙</span>
          <span class="text-lg">Mes personnages</span>
        </button>
      </div>

      <!-- Section Jeu en cours (conditionnelle) -->
      <div
          v-if="appStore.currentCampaign"
          class="backdrop-blur-sm rounded-2xl p-6 shadow-2xl mb-6 animate-pulse transition-colors duration-300"
          :class="isDarkMode
            ? 'bg-gradient-to-r from-amber-600/90 to-orange-600/80 border border-amber-400/20'
            : 'bg-gradient-to-r from-amber-100/90 to-orange-100/80 border border-amber-300'">
        <h2
            class="text-2xl font-bold mb-4 flex items-center gap-2"
            :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          <span class="text-3xl">⚔️</span>
          Partie en cours
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
              @click="navigateTo('/game')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold py-5 px-6 rounded-xl shadow-lg hover:from-red-700 hover:to-red-800 transition-all hover:-translate-y-1 hover:scale-105">
            <span class="text-3xl">▶️</span>
            <span class="text-xl">Reprendre le scénario</span>
          </button>

          <button
              @click="navigateTo('/scenarios')"
              class="flex items-center justify-center gap-3 bg-gradient-to-r from-slate-600 to-slate-700 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:from-slate-700 hover:to-slate-800 transition-all hover:-translate-y-1">
            <span class="text-2xl">📋</span>
            <span class="text-lg">Liste des scénarios</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>
<!-- components/PlayerInvitesModal.vue -->
<!-- Invitations : le MJ rattache chaque personnage au compte d'un joueur par un lien à usage unique. -->
<script setup lang="ts">
interface InvitePlayer {
  id: number
  name: string
  userId?: string | null
  userName?: string | null
}

const props = defineProps<{
  show: boolean
  campaignId: number | null | undefined
}>()

const emit = defineEmits<{
  close: []
  transferred: []
}>()

const { isDarkMode } = useTheme()
const { isSuperAdmin } = useAuth()

const ownerName = ref<string | null>(null)
const level = ref<string>('')
const confirmTransfer = ref<InvitePlayer | null>(null)
const ownerBusy = ref(false)
const ownerError = ref('')

const players = ref<InvitePlayer[]>([])
const isLoading = ref(false)
const loadError = ref('')
const busy = ref<Record<number, boolean>>({})
const errors = ref<Record<number, string>>({})
const confirmDetach = ref<InvitePlayer | null>(null)

// Recherche d'un compte à rattacher
interface FoundUser { id: string, name: string, username: string }
const searchPlayerId = ref<number | null>(null)
const searchText = ref('')
const searchResults = ref<FoundUser[]>([])
const searching = ref(false)
const searched = ref(false)
const confirmLink = ref<{ player: InvitePlayer, user: FoundUser } | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | null = null

const messageOf = (e: unknown, fallback: string): string => {
  const err = e as { data?: { statusMessage?: string }, statusMessage?: string }
  return err?.data?.statusMessage || err?.statusMessage || fallback
}

const loadPlayers = async () => {
  if (!props.campaignId) return
  isLoading.value = true
  loadError.value = ''
  try {
    const campaign = await $fetch<{ players: InvitePlayer[], ownerName?: string | null, level?: string }>(`/api/campaigns/${props.campaignId}`)
    players.value = campaign.players || []
    ownerName.value = campaign.ownerName || null
    level.value = campaign.level || ''
  } catch (e) {
    loadError.value = messageOf(e, 'Impossible de charger les personnages. Réessayez dans un instant.')
  } finally {
    isLoading.value = false
  }
}

watch(() => props.show, (visible) => {
  if (visible) {
    errors.value = {}
    confirmDetach.value = null
    confirmTransfer.value = null
    ownerError.value = ''
    resetSearch()
    confirmLink.value = null
    loadPlayers()
  }
}, { immediate: true })

const resetSearch = () => {
  searchPlayerId.value = null
  searchText.value = ''
  searchResults.value = []
  searched.value = false
}

const startSearch = (player: InvitePlayer) => {
  resetSearch()
  errors.value[player.id] = ''
  searchPlayerId.value = player.id
}

watch(searchText, (text) => {
  if (searchTimer) clearTimeout(searchTimer)
  searched.value = false
  const q = text.trim()
  if (q.length < 2) {
    searchResults.value = []
    return
  }
  searchTimer = setTimeout(async () => {
    searching.value = true
    try {
      searchResults.value = await $fetch<FoundUser[]>('/api/users/search', { query: { q } })
    } catch (e) {
      searchResults.value = []
      if (searchPlayerId.value) errors.value[searchPlayerId.value] = messageOf(e, 'La recherche a échoué. Réessayez dans un instant.')
    } finally {
      searching.value = false
      searched.value = true
    }
  }, 350)
})

const link = async () => {
  const pending = confirmLink.value
  if (!pending) return
  confirmLink.value = null
  const { player, user } = pending
  errors.value[player.id] = ''
  busy.value[player.id] = true
  try {
    await $fetch(`/api/campaigns/${props.campaignId}/players/${player.id}/link`, { method: 'PUT', body: { userId: user.id } })
    resetSearch()
    await loadPlayers()
  } catch (e) {
    errors.value[player.id] = messageOf(e, 'Impossible de rattacher ce personnage.')
    await loadPlayers()
  } finally {
    busy.value[player.id] = false
  }
}

const detach = async () => {
  const player = confirmDetach.value
  if (!player) return
  confirmDetach.value = null
  errors.value[player.id] = ''
  busy.value[player.id] = true
  try {
    await $fetch(`/api/campaigns/${props.campaignId}/players/${player.id}/link`, { method: 'DELETE' })
    await loadPlayers()
  } catch (e) {
    errors.value[player.id] = messageOf(e, 'Impossible de détacher ce personnage.')
  } finally {
    busy.value[player.id] = false
  }
}

const takeOwnership = async (body: { self: true } | { playerId: number }) => {
  ownerError.value = ''
  ownerBusy.value = true
  try {
    await $fetch(`/api/campaigns/${props.campaignId}/owner`, { method: 'PUT', body })
    confirmTransfer.value = null
    if ('self' in body) {
      await loadPlayers()
    } else {
      // On a confié la campagne : on n'en a plus forcément la gestion
      emit('transferred')
      emit('close')
    }
  } catch (e) {
    confirmTransfer.value = null
    ownerError.value = messageOf(e, 'Impossible de changer le MJ de cette campagne.')
  } finally {
    ownerBusy.value = false
  }
}

const btnPrimary = computed(() => isDarkMode.value
  ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white'
  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white')
const btnSecondary = computed(() => isDarkMode.value
  ? 'bg-slate-600 hover:bg-slate-500 text-white'
  : 'bg-gray-200 hover:bg-gray-300 text-gray-800')
</script>

<template>
  <Transition name="fade">
    <div
        v-if="show"
        class="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4"
        @click.self="emit('close')">
      <div
          class="rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-auto shadow-2xl transition-colors duration-300"
          :class="isDarkMode
            ? 'bg-gradient-to-br from-slate-800 to-slate-700 border border-white/10'
            : 'bg-gradient-to-br from-white to-blue-50 border border-gray-200'">

        <!-- En-tête -->
        <div class="flex justify-between items-center p-6 border-b"
             :class="isDarkMode ? 'border-white/10' : 'border-gray-200'">
          <div>
            <h3 class="text-2xl font-bold" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
              Joueurs de la campagne
            </h3>
            <p class="text-sm mt-1" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
              Rattachez chaque personnage au compte de son joueur
            </p>
          </div>
          <button
              @click="emit('close')"
              class="text-3xl w-11 h-11 flex items-center justify-center rounded-lg transition-colors flex-shrink-0"
              :class="isDarkMode ? 'text-white hover:bg-white/10' : 'text-gray-800 hover:bg-gray-200'"
              aria-label="Fermer">
            ×
          </button>
        </div>

        <div class="p-6 space-y-4">
          <!-- Propriété de la campagne -->
          <div v-if="!isLoading && !loadError" class="rounded-xl p-4" :class="isDarkMode ? 'bg-slate-900/50' : 'bg-gray-100'">
            <h4 class="font-bold" :class="isDarkMode ? 'text-white' : 'text-gray-800'">Propriété de la campagne</h4>
            <p class="text-sm mt-1 font-semibold" :class="isDarkMode ? 'text-gray-200' : 'text-gray-700'">
              <template v-if="ownerName">MJ : {{ ownerName }}</template>
              <template v-else>Aucun MJ (campagne d'avant les comptes)</template>
            </p>
            <button
                v-if="isSuperAdmin && level !== 'owner'"
                @click="takeOwnership({ self: true })"
                :disabled="ownerBusy"
                class="mt-3 min-h-[44px] px-4 rounded-xl font-semibold text-sm disabled:opacity-50"
                :class="btnPrimary">
              Me l'attribuer
            </button>
            <p v-if="ownerError" class="text-sm mt-2 text-red-500" role="alert">{{ ownerError }}</p>
          </div>

          <p v-if="isLoading" class="text-center py-6" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
            Chargement des personnages...
          </p>

          <div v-else-if="loadError" class="text-center py-6">
            <p class="text-sm mb-4 text-red-500">{{ loadError }}</p>
            <button @click="loadPlayers" class="min-h-[44px] px-5 rounded-xl font-semibold" :class="btnPrimary">
              Réessayer
            </button>
          </div>

          <p v-else-if="players.length === 0" class="text-center py-6" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
            Cette campagne n'a aucun personnage.
          </p>

          <template v-else>
          <div
              v-for="player in players"
              :key="player.id"
              class="rounded-xl p-4"
              :class="isDarkMode ? 'bg-slate-900/50' : 'bg-gray-100'">

            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <h4 class="font-bold text-lg truncate" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
                  {{ player.name }}
                </h4>
                <p v-if="player.userId" class="text-sm font-semibold" :class="isDarkMode ? 'text-green-300' : 'text-green-800'">
                  ✓ Rattaché à {{ player.userName || 'un compte' }}
                </p>
                <p v-else class="text-sm font-semibold" :class="isDarkMode ? 'text-amber-300' : 'text-amber-800'">
                  ○ Pas encore rattaché
                </p>
              </div>

              <div v-if="player.userId" class="flex flex-wrap gap-2">
                <button
                    v-if="level === 'owner' || level === 'admin'"
                    @click="confirmTransfer = player"
                    :disabled="busy[player.id] || ownerBusy"
                    class="min-h-[44px] px-4 rounded-xl font-semibold text-sm disabled:opacity-50"
                    :class="btnSecondary">
                  Confier la campagne…
                </button>
                <button
                    @click="confirmDetach = player"
                    :disabled="busy[player.id]"
                    class="min-h-[44px] px-4 rounded-xl font-semibold text-sm disabled:opacity-50"
                    :class="btnSecondary">
                  Détacher
                </button>
              </div>
              <button
                  v-else-if="searchPlayerId !== player.id"
                  @click="startSearch(player)"
                  :disabled="busy[player.id]"
                  class="min-h-[44px] px-4 rounded-xl font-semibold text-sm disabled:opacity-50"
                  :class="btnPrimary">
                {{ busy[player.id] ? 'Rattachement...' : 'Attribuer à un joueur' }}
              </button>
            </div>

            <!-- Recherche d'un compte -->
            <div v-if="!player.userId && searchPlayerId === player.id" class="mt-4">
              <label :for="`search-${player.id}`" class="block text-sm font-semibold mb-1" :class="isDarkMode ? 'text-gray-200' : 'text-gray-700'">
                Attribuer à un joueur : prénom ou pseudo
              </label>
              <input
                  :id="`search-${player.id}`"
                  v-model="searchText"
                  type="text"
                  autocomplete="off"
                  placeholder="Au moins 2 caractères"
                  class="w-full px-3 py-2 min-h-[44px] rounded-lg border text-base"
                  :class="isDarkMode ? 'bg-slate-800 border-slate-600 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-800 placeholder-gray-400'" />
              <p v-if="searching" class="text-sm mt-2" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">Recherche...</p>
              <ul v-else-if="searchResults.length > 0" class="mt-2 space-y-2">
                <li v-for="u in searchResults" :key="u.id">
                  <button
                      @click="confirmLink = { player, user: u }"
                      class="w-full min-h-[44px] px-3 py-2 rounded-lg text-left text-sm font-semibold border transition-colors"
                      :class="isDarkMode ? 'bg-slate-800 border-slate-600 text-white hover:bg-slate-700' : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-50'">
                    {{ u.name }} <span class="font-normal" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">({{ u.username }})</span>
                  </button>
                </li>
              </ul>
              <p v-else-if="searched" class="text-sm mt-2 font-semibold" :class="isDarkMode ? 'text-amber-300' : 'text-amber-800'">
                Aucun compte trouvé. La personne doit d'abord avoir un compte Cyrion Games.
              </p>
              <button @click="resetSearch" class="mt-2 min-h-[44px] px-4 rounded-xl font-semibold text-sm" :class="btnSecondary">
                Annuler
              </button>
            </div>

            <p v-if="errors[player.id]" class="text-sm mt-3 text-red-500" role="alert">
              {{ errors[player.id] }}
            </p>
          </div>
          </template>
        </div>

        <div class="p-4 border-t text-center" :class="isDarkMode ? 'border-white/10' : 'border-gray-200'">
          <p class="text-sm" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
            Le joueur retrouve ensuite son personnage dans « Mes personnages ». Il doit déjà avoir un compte Cyrion Games.
          </p>
        </div>
      </div>

      <!-- Confirmation avant de confier la campagne -->
      <div
          v-if="confirmTransfer"
          class="fixed inset-0 bg-black/60 flex justify-center items-center z-[60] p-4"
          @click.self="confirmTransfer = null">
        <div
            class="rounded-2xl max-w-md w-full p-6 shadow-2xl"
            :class="isDarkMode ? 'bg-slate-800 border border-white/10' : 'bg-white border border-gray-200'"
            role="alertdialog">
          <h4 class="text-xl font-bold mb-2" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
            Confier la campagne à {{ confirmTransfer.userName || 'ce joueur' }} ?
          </h4>
          <p class="text-sm mb-6" :class="isDarkMode ? 'text-gray-300' : 'text-gray-600'">
            {{ confirmTransfer.userName || 'Ce joueur' }} deviendra MJ et vous perdrez la gestion de la campagne, sauf si vous êtes aussi joueur.
          </p>
          <div class="flex gap-3 justify-end">
            <button @click="confirmTransfer = null" class="min-h-[44px] px-5 rounded-xl font-semibold" :class="btnSecondary">
              Annuler
            </button>
            <button @click="takeOwnership({ playerId: confirmTransfer.id })" :disabled="ownerBusy" class="min-h-[44px] px-5 rounded-xl font-semibold bg-red-700 hover:bg-red-600 text-white disabled:opacity-50">
              Confier la campagne
            </button>
          </div>
        </div>
      </div>

      <!-- Confirmation avant de rattacher -->
      <div
          v-if="confirmLink"
          class="fixed inset-0 bg-black/60 flex justify-center items-center z-[60] p-4"
          @click.self="confirmLink = null">
        <div
            class="rounded-2xl max-w-md w-full p-6 shadow-2xl"
            :class="isDarkMode ? 'bg-slate-800 border border-white/10' : 'bg-white border border-gray-200'"
            role="alertdialog">
          <h4 class="text-xl font-bold mb-2" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
            Rattacher {{ confirmLink.user.name }} à {{ confirmLink.player.name }} ?
          </h4>
          <p class="text-sm mb-6" :class="isDarkMode ? 'text-gray-300' : 'text-gray-600'">
            {{ confirmLink.user.name }} ({{ confirmLink.user.username }}) retrouvera ce personnage dans « Mes personnages ».
          </p>
          <div class="flex gap-3 justify-end">
            <button @click="confirmLink = null" class="min-h-[44px] px-5 rounded-xl font-semibold" :class="btnSecondary">
              Annuler
            </button>
            <button @click="link" class="min-h-[44px] px-5 rounded-xl font-semibold" :class="btnPrimary">
              Rattacher
            </button>
          </div>
        </div>
      </div>

      <!-- Confirmation avant de détacher -->
      <div
          v-if="confirmDetach"
          class="fixed inset-0 bg-black/60 flex justify-center items-center z-[60] p-4"
          @click.self="confirmDetach = null">
        <div
            class="rounded-2xl max-w-md w-full p-6 shadow-2xl"
            :class="isDarkMode ? 'bg-slate-800 border border-white/10' : 'bg-white border border-gray-200'"
            role="alertdialog">
          <h4 class="text-xl font-bold mb-2" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
            Détacher {{ confirmDetach.name }} ?
          </h4>
          <p class="text-sm mb-6" :class="isDarkMode ? 'text-gray-300' : 'text-gray-600'">
            {{ confirmDetach.userName || 'Ce joueur' }} ne verra plus ce personnage dans « Mes personnages ».
            Vous pourrez le rattacher à un autre compte.
          </p>
          <div class="flex gap-3 justify-end">
            <button @click="confirmDetach = null" class="min-h-[44px] px-5 rounded-xl font-semibold" :class="btnSecondary">
              Annuler
            </button>
            <button @click="detach" class="min-h-[44px] px-5 rounded-xl font-semibold bg-red-700 hover:bg-red-600 text-white">
              Détacher
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

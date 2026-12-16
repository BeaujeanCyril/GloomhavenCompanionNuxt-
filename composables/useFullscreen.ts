// Application installée (PWA) : le navigateur est déjà en plein écran, document.fullscreenElement reste null.
const installedShell = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
  (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches)

type FsDocument = Document & {
  webkitFullscreenElement?: Element | null
  mozFullScreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void>
  mozCancelFullScreen?: () => Promise<void>
}
type FsElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void>
  mozRequestFullScreen?: () => Promise<void>
}

const currentElement = () => {
  const d = document as FsDocument
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? d.mozFullScreenElement ?? null
}

export const useFullscreen = () => {
  const isFullscreen = useState('isFullscreen', () => false)

  const refresh = () => {
    isFullscreen.value = !!currentElement() || installedShell()
  }

  const toggleFullscreen = async () => {
    const d = document as FsDocument
    const el = document.documentElement as FsElement
    try {
      if (!currentElement()) {
        if (el.requestFullscreen) await el.requestFullscreen()
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
        else if (el.mozRequestFullScreen) await el.mozRequestFullScreen()
      } else if (d.exitFullscreen) {
        await d.exitFullscreen()
      } else if (d.webkitExitFullscreen) {
        await d.webkitExitFullscreen()
      } else if (d.mozCancelFullScreen) {
        await d.mozCancelFullScreen()
      }
    } catch (e) {
      console.warn('Plein écran refusé par le navigateur', e)
    }
    refresh()
  }

  const handleFullscreenChange = () => refresh()

  return {
    isFullscreen,
    toggleFullscreen,
    handleFullscreenChange
  }
}

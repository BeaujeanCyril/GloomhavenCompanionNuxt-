// nuxt.config.ts
import {process} from "std-env";

export default defineNuxtConfig({
    modules: [
        '@nuxtjs/tailwindcss',
        '@pinia/nuxt'
    ],

    devtools: { enabled: true },

    typescript: {
        shim: false,
        strict: true
    },

    runtimeConfig: {
        public: {
            apiBase: process.env.NUXT_PUBLIC_API_BASE ?? '' // base relative : même origine que la page (aucune IP ni port codé en dur)
        }
    },

    css: [
        '~/assets/css/toast.css',
    ],

    tailwindcss: {
        cssPath: '~/assets/css/tailwind.css',
    },

    postcss: {
        plugins: {
            tailwindcss: {},
            autoprefixer: {},
        },
    },

    nitro: {
        experimental: {
            websocket: true
        }
    },

    app: {
        head: {
            title: 'Gloomhaven Companion',
            meta: [
                { name: 'theme-color', content: '#111827' },
                { name: 'mobile-web-app-capable', content: 'yes' },
                { name: 'apple-mobile-web-app-capable', content: 'yes' },
                { name: 'apple-mobile-web-app-title', content: 'Gloomhaven' }
            ],
            link: [
                { rel: 'manifest', href: '/manifest.webmanifest' },
                { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
                { rel: 'icon', type: 'image/png', href: '/icon-192.png', sizes: '192x192' },
                { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
            ]
        }
    },

    compatibilityDate: '2024-11-15'
})
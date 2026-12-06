import { defineStore } from 'pinia'
import type { NavigationMenuItem } from '@nuxt/ui'
import { loadNifffEditions, loadNifffLatest } from '~/utils/nifffLoader'

export const usePirateStore = defineStore('application', () => {
    type ProjectsName = 'presque' | 'nifff'

    const standardNavigation = [
        { label: 'Accueil', to: '/', icon: 'i-lucide-house' },
        { label: 'Événements', to: '/events', icon: 'i-lucide-calendar-days' },
        // { label: 'Presques 24h du Jeu', to: '/presque', icon: 'i-lucide-hourglass' },
        { label: 'Nos Projets', to: '/projects', icon: 'i-lucide-sailboat' },
        { label: 'Nos jeux', to: '/games', icon: 'i-lucide-chess-queen' },
        { label: 'Coin des artistes', to: '/credits', icon: 'i-lucide-brush' },
        { label: 'Informations et Contact', to: '/info', icon: 'i-lucide-info' },
    ]

    // Navigation of a live presque edition, kept as a base for the next one.
    // To bring it back: uncomment it, and use it in changeProject('presque').
    // const presqueNavigation = [
    //     { label: 'Accueil', to: '/', icon: 'i-lucide-house' },
    //     { label: 'L\'Événement en Bref', to: '/presque', icon: 'i-lucide-presentation' },
    //     { label: 'Le Programme', to: '/presque/programme', icon: 'i-lucide-calendar-check-2' },
    //     { label: 'Nous aider', to: '/presque/nous-aider', icon: 'i-lucide-heart-handshake' },
    //     { label: 'Se Restaurer', to:'/presque/menu', icon: 'i-lucide-utensils-crossed'},
    //     { label: 'Nos Partenaires', to:'/presque/partenaires', icon: 'i-lucide-hand-heart'},
    //     { label: 'Nous contacter', to: '/info', icon: 'i-lucide-info' },
    // ]

    function buildNifffNav() {
        const items = [
            { label: 'Accueil', to: '/', icon: 'i-lucide-house' },
            { label: 'Le Projet', to: '/nifff', icon: 'i-lucide-presentation' },
        ]
        if (loadNifffLatest().length > 0) {
            items.push({ label: 'Le Programme', to: '/nifff/programme', icon: 'i-lucide-calendar-check-2' })
        }
        if (loadNifffEditions().length > 0) {
            items.push({ label: 'Galerie', to: '/nifff/galerie', icon: 'i-lucide-images' })
        }
        items.push({ label: 'Nous contacter', to: '/info', icon: 'i-lucide-info' })
        return items
    }

    const isMobile: Ref<boolean> = ref(false)
    const hidePrices: Ref<boolean> = ref(false)
    const navigationButtons: Ref<NavigationMenuItem[]> = ref(standardNavigation)
    const currentProject: Ref<null | ProjectsName> = ref(null)

    function setUIChanges(width: number) {
        isMobile.value = width < 771
        hidePrices.value = width < 600
    }

    function changeProject(newProject?: string) {
        if (newProject === 'nifff') {
            currentProject.value = 'nifff'
            navigationButtons.value = buildNifffNav()
            return
        }
        if (newProject === 'presque') {
            // The 2026 edition is archived: the event theme stays, the navigation is the standard one.
            currentProject.value = 'presque'
            navigationButtons.value = standardNavigation
            return
        }
        currentProject.value = null
        navigationButtons.value = standardNavigation
    }

    return {
        isMobile,
        hidePrices,
        navigationButtons,
        currentProject,
        changeProject,
        setUIChanges,
    }
})

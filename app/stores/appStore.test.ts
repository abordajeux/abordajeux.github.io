import { describe, expect, it } from 'vitest'

const STANDARD_LABELS = [
  'Accueil',
  'Événements',
  'Nos Projets',
  'Nos jeux',
  'Coin des artistes',
  'Informations et Contact',
]

describe('usePirateStore.changeProject (project.global.ts delegates to this)', () => {
  it('renders the data-aware nifff nav: Galerie present, Le Programme absent (latest empty)', () => {
    const store = usePirateStore()
    store.changeProject('nifff')
    const labels = store.navigationButtons.map(item => item.label)
    expect(labels).toEqual(['Accueil', 'Le Projet', 'Galerie', 'Nous contacter'])
    expect(labels).not.toContain('Le Programme')
    expect(store.currentProject).toBe('nifff')
  })

  it('renders the standard nav, without the entry of the archived presque edition', () => {
    const store = usePirateStore()
    store.changeProject('')
    const labels = store.navigationButtons.map(item => item.label)
    expect(labels).toEqual(STANDARD_LABELS)
    expect(labels).not.toContain('Presques 24h du Jeu')
  })

  it('keeps the presque theme on the standard nav, the edition being archived', () => {
    const store = usePirateStore()
    store.changeProject('presque')
    expect(store.navigationButtons.map(item => item.label)).toEqual(STANDARD_LABELS)
    expect(store.currentProject).toBe('presque')
  })

  it.each([
    '',
    'info',
    'programme',
    'events',
    'galerie',
  ])('falls back to standard nav for first path segment %r', (segment) => {
    const store = usePirateStore()
    store.changeProject(segment)
    expect(store.currentProject).toBeNull()
    expect(store.navigationButtons.map(item => item.label)).toEqual(STANDARD_LABELS)
  })

  it.each(['nifff', 'presque'])('resets to standard nav when leaving %s', (project) => {
    const store = usePirateStore()
    store.changeProject(project)
    expect(store.currentProject).toBe(project)
    store.changeProject('info')
    expect(store.currentProject).toBeNull()
    expect(store.navigationButtons.map(item => item.label)).toEqual(STANDARD_LABELS)
  })
})

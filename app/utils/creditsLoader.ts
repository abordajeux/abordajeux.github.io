import * as v from 'valibot'
import artistsRaw from '~/data/artists.json'
import videosRaw from '~/data/videos.json'

export interface ArtistCredit {
  name: string
  contribution: string
  link?: string
  image?: string
}

export type VideoKind = 'youtube' | 'instagram' | 'youtube-short'

export interface CreditVideoLink {
  icon: string
  title: string
  url: string
}

export interface CreditVideo {
  kind: VideoKind
  id: string
  title: string
  thumbnail?: string
  featured?: boolean
  /** Direct link, used instead of the URL built from `kind` and `id`. */
  url?: string
  /** Small buttons shown under the card, e.g. the socials of the interviewed club. */
  links?: CreditVideoLink[]
}

const artistSchema = v.object({
  name: v.string(),
  contribution: v.string(),
  link: v.optional(v.string()),
  image: v.optional(v.string()),
})

const videoLinkSchema = v.object({
  icon: v.string(),
  title: v.string(),
  url: v.pipe(v.string(), v.url()),
})

const videoSchema = v.object({
  kind: v.picklist(['youtube', 'instagram', 'youtube-short']),
  id: v.string(),
  title: v.string(),
  thumbnail: v.optional(v.string()),
  featured: v.optional(v.boolean()),
  url: v.optional(v.pipe(v.string(), v.url())),
  links: v.optional(v.array(videoLinkSchema)),
})

export function parseArtists(raw: unknown): ArtistCredit[] {
  return v.parse(v.array(artistSchema), raw) as ArtistCredit[]
}

export function parseVideos(raw: unknown): CreditVideo[] {
  return v.parse(v.array(videoSchema), raw) as CreditVideo[]
}

export function loadArtists(): ArtistCredit[] {
  return parseArtists(artistsRaw)
}

export function loadVideos(): CreditVideo[] {
  return parseVideos(videosRaw)
}

export function videoUrl(video: CreditVideo): string {
  if (video.url) {
    return video.url
  }
  if (video.kind === 'youtube') {
    return `https://www.youtube.com/watch?v=${video.id}`
  }
  if (video.kind === 'youtube-short') {
    return `https://www.youtube.com/shorts/${video.id}`
  }
  return `https://www.instagram.com/reel/${video.id}/`
}

export function videoProviderLabel(video: CreditVideo): string {
  if (video.url) {
    return new URL(video.url).hostname
  }
  return video.kind === 'instagram' ? 'Instagram' : 'YouTube'
}

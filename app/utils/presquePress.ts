import pressRaw from '~/data/presque-press.json'
import { type CreditVideo, parseVideos } from './creditsLoader'

export function loadPresquePress(): CreditVideo[] {
  return parseVideos(pressRaw)
}

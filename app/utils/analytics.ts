export const measurementId = 'G-5GN1187RRF'

export function analyticsAllowed(production: boolean, hostname: string) {
  return production && ['royvella.com', 'www.royvella.com'].includes(hostname)
}

export const heroIdentity = { hero_variant: 'original', avatar_name: 'roy' }

export type AnalyticsInputType = 'mouse' | 'touch' | 'pen' | 'keyboard'
type AvatarContext = { hero_variant: string; avatar_name: string; avatar_style: string; theme_name: string }
type AvatarInteraction = AvatarContext & { input_type: AnalyticsInputType; interaction_duration_ms: number }

type AnalyticsEvents = {
  hero_avatar_wink: AvatarInteraction & { interaction_type: 'wink' }
  hero_avatar_drag: AvatarInteraction & { interaction_type: 'drag'; drag_distance_px: number }
  hero_avatar_hover: AvatarInteraction & { interaction_type: 'hover'; input_type: 'mouse' }
  hero_avatar_toggle: AvatarContext & { interaction_type: 'toggle'; current_style: string; target_style: string; input_type: AnalyticsInputType }
  mood_menu_open: AvatarContext & { input_type: AnalyticsInputType }
  hero_avatar_keyboard_move: AvatarContext & { interaction_type: 'keyboard_move'; input_type: 'keyboard' }
  hero_view: AvatarContext
  hero_engagement: AvatarContext & { first_interaction: 'hero_avatar_wink' | 'hero_avatar_drag' | 'hero_avatar_change' | 'hero_avatar_toggle' | 'hero_avatar_keyboard_move' | 'theme_change' | 'mood_menu_open' }
  view_project: { project_name: string; project_slug: string }
  contact_click: { link_location: string }
  generate_lead: undefined
  form_error: { form_name: 'contact'; error_type: 'network' | 'client' | 'server'; status_code?: number }
  timeline_interaction: { chapter_name: string }
  theme_change: AvatarContext
  hero_avatar_change: AvatarContext & { interaction_type: 'change' }
  lab_interaction: { experiment_name: string }
}

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function trackEvent<T extends keyof AnalyticsEvents>(name: T, ...args: AnalyticsEvents[T] extends undefined ? [] : [AnalyticsEvents[T]]) {
  if (!import.meta.client || !analyticsAllowed(import.meta.env.PROD, window.location.hostname)) return
  try {
    window.gtag?.('event', name, { ...args[0], send_to: measurementId })
  } catch { /* Analytics must not interrupt the site. */ }
}

import { trackEvent } from '~/utils/analytics'

export function useAnalytics() {
  return { trackEvent }
}

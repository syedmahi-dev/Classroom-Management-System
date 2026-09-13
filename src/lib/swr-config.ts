import { SWRConfiguration } from 'swr'

/**
 * Global SWR configuration constants.
 * Applied via <SWRConfig> in layout or passed to individual hooks.
 *
 * NOTE: These are also baked into useFetchAPI() defaults,
 * so you only need SWRConfig wrapping if you want to
 * provide fallbackData at the layout level.
 */
export const SWR_GLOBAL_CONFIG: SWRConfiguration = {
  dedupingInterval: 10000,
  focusThrottleInterval: 30000,
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  shouldRetryOnError: true,
  errorRetryCount: 3,
  errorRetryInterval: 5000,
}

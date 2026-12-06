import { useEffect } from 'react'

const APP_NAME = 'Measurement series'

/** Sets the title of the browser tab for the page. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`
  }, [title])
}

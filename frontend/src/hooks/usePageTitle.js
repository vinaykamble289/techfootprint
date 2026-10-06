import { useEffect } from 'react'

const BASE_TITLE = 'TechFootPrint'

/**
 * usePageTitle — sets the document title on mount, resets on unmount.
 * @param {string} title — page-specific title segment
 */
export function usePageTitle(title) {
  useEffect(() => {
    const prev = document.title
    document.title = title ? `${title} — ${BASE_TITLE}` : BASE_TITLE
    return () => { document.title = prev }
  }, [title])
}

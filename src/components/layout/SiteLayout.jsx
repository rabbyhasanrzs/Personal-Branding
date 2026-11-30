import { AnimatedBackground } from '@/components/ui/AnimatedBackground'
import { SkipLink } from './SkipLink'

/**
 * Page shell: animated background → skip link → header → <main> → footer.
 * The background is mounted once here, fixed behind the whole page, so it
 * shows behind every section while scrolling. The footer is untouched.
 */
export function SiteLayout({ header = null, footer = null, children }) {
  return (
    <>
      <AnimatedBackground />
      <SkipLink />
      {header}
      <main id="main-content" tabIndex={-1} className="outline-none">
        {children}
      </main>
      {footer}
    </>
  )
}

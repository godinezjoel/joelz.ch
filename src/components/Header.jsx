import { PortalLink } from './PagePortal.jsx'
import Button from './ui/Button.jsx'
import TextLink from './ui/TextLink.jsx'
import './Header.css'

export const LOGO_TEXT = 'JOELZ'

const NAV = [
  { label: 'Work', to: '/#work' },
  { label: 'About', to: '/about' },
]

/**
 * Fixed header: logo (left), navigation + Contact button (right).
 * Each wordmark letter is its own span so the intro can fly the letters from
 * the arc into this exact spot.
 */
export default function Header({ onContact, contactOpen }) {
  return (
    <header className="site-header">
      <PortalLink className="logo" to="/" aria-label="Joelz, home">
        <span className="logo__word" aria-hidden="true">
          {LOGO_TEXT.split('').map((char, i) => (
            <span key={i} className="logo__char">
              {char}
            </span>
          ))}
        </span>
      </PortalLink>

      <nav className="nav" aria-label="Main">
        <ul className="nav__list">
          {NAV.map((item) => (
            <li key={item.to}>
              <TextLink as={PortalLink} className="nav__link" to={item.to}>
                {item.label}
              </TextLink>
            </li>
          ))}
        </ul>
      </nav>

      <Button
        size="md"
        className="contact-btn"
        wrapperClassName="contact-btn-magnet"
        onClick={onContact}
        aria-haspopup="dialog"
        aria-expanded={contactOpen}
        aria-controls="contact-dialog"
      >
        <span className="contact-btn__dot" aria-hidden="true" />
        <span className="contact-btn__label">Contact</span>
      </Button>
    </header>
  )
}

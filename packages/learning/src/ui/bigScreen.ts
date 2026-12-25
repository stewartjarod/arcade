/**
 * Question cards are sized for a phone or tablet held close. On a computer screen across the desk
 * the same card looks tiny, so there we make the whole card (words, pictures, buttons) bigger.
 */
const ZOOM = 1.4

/** CSS that makes `selector` bigger on a computer-sized screen. Its height still never goes past the screen. */
export const bigScreenCSS = (selector: string) => `
@media (min-width: 1200px) and (min-height: 760px) {
  ${selector} { zoom: ${ZOOM}; max-height: calc((100vh - 24px) / ${ZOOM}); }
}
`

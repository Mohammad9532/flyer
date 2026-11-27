// Printing: only elements with class "print-target" reach the paper, at their
// true physical size, on every route.
//
// How it works
//   1. installPrintSupport() (called once in main.jsx) listens for beforeprint /
//      afterprint, so the toolbar button and the browser's own Ctrl+P behave the same.
//   2. beforeprint marks <html data-printing>, tags every ancestor of each
//      .print-target with .print-ancestor, and injects `@page { size: …; margin: 0 }`.
//   3. Print CSS in src/index.css hides every sibling of those ancestors, flattens
//      the ancestors (no transform, no overflow clipping) and leaves the target at
//      its own pixel size (96 px = 1 in).
//   4. afterprint removes all of it.
//
// CanvasStage puts "print-target" on the unscaled wrapper around the canvas, so
// pages normally only call printFlyer().

const PAGE_STYLE_ID = 'flyer-print-page';
const ANCESTOR_CLASS = 'print-ancestor';
const TARGET_SELECTOR = '.print-target';
const PX_PER_IN = 96;

function pageSizeFor(target) {
  const declared = target.getAttribute('data-print-page');
  if (declared) return declared;
  const width = (target.offsetWidth / PX_PER_IN).toFixed(3);
  const height = (target.offsetHeight / PX_PER_IN).toFixed(3);
  return `${width}in ${height}in`;
}

function preparePrint() {
  const targets = Array.from(document.querySelectorAll(TARGET_SELECTOR));
  if (!targets.length) return;
  cleanupPrint();
  document.documentElement.setAttribute('data-printing', '');
  targets.forEach((target) => {
    let el = target.parentElement;
    while (el && el !== document.documentElement) {
      el.classList.add(ANCESTOR_CLASS);
      el = el.parentElement;
    }
  });
  const style = document.createElement('style');
  style.id = PAGE_STYLE_ID;
  style.textContent = `@page { size: ${pageSizeFor(targets[0])}; margin: 0; }`;
  document.head.appendChild(style);
}

function cleanupPrint() {
  document.documentElement.removeAttribute('data-printing');
  document.querySelectorAll(`.${ANCESTOR_CLASS}`).forEach((el) => el.classList.remove(ANCESTOR_CLASS));
  document.getElementById(PAGE_STYLE_ID)?.remove();
}

let installed = false;

/** Register the print listeners. Safe to call more than once. */
export function installPrintSupport() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('beforeprint', preparePrint);
  window.addEventListener('afterprint', cleanupPrint);
}

/**
 * Open the browser print dialog for the flyer on screen ("Save as PDF" is a
 * destination in that dialog). Waits for fonts so the printout matches the preview.
 * @returns {Promise<boolean>} false when the page has no .print-target.
 */
export async function printFlyer() {
  if (!document.querySelector(TARGET_SELECTOR)) return false;
  installPrintSupport();
  if (document.fonts?.ready) await document.fonts.ready;
  window.print();
  return true;
}

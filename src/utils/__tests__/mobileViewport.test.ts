import { describe, expect, it, vi } from 'vitest';
import {
  computeDrawerKeyboardLiftPx,
  computeEffectiveKeyboardInsetPx,
} from '../../hooks/useMobileKeyboardInset';
import {
  isSoftKeyboardViewportResize,
  isTextInputElement,
} from '../mobileViewport';

function fakeElement(tagName: string, type = 'text', isContentEditable = false): Element {
  return { tagName, type, isContentEditable } as unknown as Element;
}

describe('mobileViewport soft-keyboard resize guard', () => {
  it('identifies text inputs and ignores non-text inputs', () => {
    expect(isTextInputElement(fakeElement('INPUT', 'text'))).toBe(true);
    expect(isTextInputElement(fakeElement('INPUT', 'search'))).toBe(true);
    expect(isTextInputElement(fakeElement('TEXTAREA'))).toBe(true);
    expect(isTextInputElement(fakeElement('DIV', '', true))).toBe(true);
    expect(isTextInputElement(fakeElement('INPUT', 'range'))).toBe(false);
    expect(isTextInputElement(fakeElement('INPUT', 'checkbox'))).toBe(false);
    expect(isTextInputElement(fakeElement('BUTTON'))).toBe(false);
    expect(isTextInputElement(null)).toBe(false);
  });

  it('ignores vertical-only shrink when a text input is focused on mobile landscape or portrait', () => {
    const input = fakeElement('INPUT', 'text');
    // Landscape phone: 844x390 -> 844x160 when soft keyboard opens
    expect(
      isSoftKeyboardViewportResize(844, 390, 844, 160, { activeElement: input })
    ).toBe(true);
    // Portrait phone: 390x844 -> 390x510 when soft keyboard opens
    expect(
      isSoftKeyboardViewportResize(390, 844, 390, 510, { activeElement: input })
    ).toBe(true);
    // Intermediate keyboard-closing frame during blur grace window
    expect(
      isSoftKeyboardViewportResize(844, 390, 844, 240, {
        activeElement: null,
        withinBlurGrace: true,
      })
    ).toBe(true);
  });

  it('allows genuine orientation changes, desktop resizes, and small address bar shifts', () => {
    const input = fakeElement('INPUT', 'text');
    // Orientation rotation changes width significantly -> allow resize
    expect(
      isSoftKeyboardViewportResize(390, 844, 844, 390, { activeElement: input })
    ).toBe(false);
    // Desktop vertical resize with no text input focused -> allow resize
    expect(
      isSoftKeyboardViewportResize(1280, 800, 1280, 520, {
        activeElement: fakeElement('BODY'),
        withinBlurGrace: false,
      })
    ).toBe(false);
    // Small browser URL bar shift (<60px) -> allow resize
    expect(
      isSoftKeyboardViewportResize(844, 390, 844, 345, { activeElement: input })
    ).toBe(false);
    // Full height restoration after keyboard closes -> allow sync
    expect(
      isSoftKeyboardViewportResize(844, 390, 844, 390, {
        activeElement: null,
        withinBlurGrace: true,
      })
    ).toBe(false);
  });

  it('detects keyboard inset from both visualViewport and native Android IME bridge', () => {
    vi.stubGlobal('window', {
      innerHeight: 390,
      visualViewport: { height: 170, offsetTop: 0 },
      __LA_COMANDA_IME_INSET__: 0,
    });
    expect(computeEffectiveKeyboardInsetPx()).toBe(220);

    // Android adjustNothing where visualViewport stays 390, but native IME bridge reports 215px
    vi.stubGlobal('window', {
      innerHeight: 390,
      visualViewport: { height: 390, offsetTop: 0 },
      __LA_COMANDA_IME_INSET__: 215,
    });
    expect(computeEffectiveKeyboardInsetPx()).toBe(215);

    vi.unstubAllGlobals();
  });

  it('lifts drawer ONLY when keyboard blocks the answer blank, while keeping question prompt visible', () => {
    // Case 1 (Screenshot 2): 390px viewport, 195px keyboard -> visible bottom at 187px (8px clearance).
    // Question at y=92, answer blank [P] bottom at y=175 -> NOT blocked -> lift MUST be 0!
    expect(
      computeDrawerKeyboardLiftPx({
        viewportHeight: 390,
        keyboardInsetPx: 195,
        targetTop: 92,
        targetBottom: 175,
        currentLiftPx: 0,
      })
    ).toBe(0);

    // Case 2 (Screenshot 3): Taller keyboard (240px -> visible bottom at 142px) blocks answer blank (y=192).
    // Question prompt starts at y=78 -> lift by 50px so blank sits cleanly above keyboard and question stays at y=28.
    expect(
      computeDrawerKeyboardLiftPx({
        viewportHeight: 390,
        keyboardInsetPx: 240,
        targetTop: 78,
        targetBottom: 192,
        currentLiftPx: 0,
      })
    ).toBe(50);

    // Re-measuring while already lifted by 50px (visual prompt top=28, blank bottom=142) stays stable at 50px
    expect(
      computeDrawerKeyboardLiftPx({
        viewportHeight: 390,
        keyboardInsetPx: 240,
        targetTop: 28,
        targetBottom: 142,
        currentLiftPx: 50,
      })
    ).toBe(50);

    // Case 3: Never push the question prompt off the top of the screen (capped at unliftedTop - 6)
    expect(
      computeDrawerKeyboardLiftPx({
        viewportHeight: 390,
        keyboardInsetPx: 280,
        targetTop: 60,
        targetBottom: 200,
        currentLiftPx: 0,
      })
    ).toBe(54);

    // Keyboard closed -> lift resets to 0
    expect(
      computeDrawerKeyboardLiftPx({
        viewportHeight: 390,
        keyboardInsetPx: 0,
        targetTop: 78,
        targetBottom: 192,
        currentLiftPx: 50,
      })
    ).toBe(0);
  });
});

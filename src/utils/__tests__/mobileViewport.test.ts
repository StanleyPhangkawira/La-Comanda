import { describe, expect, it } from 'vitest';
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
});

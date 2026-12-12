import { describe, expect, it } from 'vitest';
import { isEditableTarget, shouldOpenSearch } from './shortcuts';

const press = (key: string, mods: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey', boolean>> = {}) => ({
  key,
  ...mods,
});

describe('isEditableTarget', () => {
  it('flags input, textarea and select', () => {
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' })).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' })).toBe(true);
  });
  it('flags contenteditable elements', () => {
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  });
  it('allows buttons, links and the document body', () => {
    expect(isEditableTarget({ tagName: 'BUTTON' })).toBe(false);
    expect(isEditableTarget({ tagName: 'A' })).toBe(false);
    expect(isEditableTarget({ tagName: 'BODY' })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);
  });
});

describe('shouldOpenSearch', () => {
  it('accepts a bare slash from a non-editable target', () => {
    expect(shouldOpenSearch(press('/'), { target: { tagName: 'BODY' } })).toBe(true);
    expect(shouldOpenSearch(press('/'))).toBe(true);
  });
  it('ignores modified slashes', () => {
    expect(shouldOpenSearch(press('/', { ctrlKey: true }))).toBe(false);
    expect(shouldOpenSearch(press('/', { metaKey: true }))).toBe(false);
    expect(shouldOpenSearch(press('/', { altKey: true }))).toBe(false);
  });
  it('ignores other keys', () => {
    expect(shouldOpenSearch(press('k'), { target: { tagName: 'BODY' } })).toBe(false);
    expect(shouldOpenSearch(press('?'), { target: { tagName: 'BODY' } })).toBe(false);
  });
  it('ignores the shortcut while typing in an editable field', () => {
    expect(shouldOpenSearch(press('/'), { target: { tagName: 'INPUT' } })).toBe(false);
    expect(shouldOpenSearch(press('/'), { target: { tagName: 'TEXTAREA' } })).toBe(false);
    expect(shouldOpenSearch(press('/'), { target: { tagName: 'DIV', isContentEditable: true } })).toBe(false);
  });
  it('ignores the shortcut while a dialog is open', () => {
    expect(shouldOpenSearch(press('/'), { target: { tagName: 'BUTTON' }, dialogOpen: true })).toBe(false);
  });
});

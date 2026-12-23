/** An input method (Hindi, Japanese, …) is mid-word: its Enter picks a word, not a result. */
export function isComposingKey(event: { isComposing?: boolean; keyCode?: number }): boolean {
  return Boolean(event.isComposing || event.keyCode === 229);
}

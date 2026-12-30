/**
 * The server keeps a copy of 640 pixels of nearly every photo (ThumbnailService): about 80 KB, where an original has several MB. Lists show the
 * copy; the original is for looking at one photo and for saving it. A photo that has no copy falls back to its original by itself.
 */
export const smallOf = (url: string): string => url.replace(/\/gallery\/images\/([^/?#]+)\.\w+(?=$|\?|#)/, '/gallery/thumbs/$1.jpg');

/** For onError: tries the original once, then lets the caller decide. True while there was something left to try. */
export function showOriginal(img: HTMLImageElement, original: string): boolean {
  if (img.dataset.whole || smallOf(original) === original) return false;
  img.dataset.whole = '1'; img.src = original;
  return true;
}

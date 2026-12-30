/** The country's flag as a drawing. Windows has no pictures for flag emoji and shows two letters. */
export function Flag({ iso2 }: { iso2?: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return iso2 ? <img className="ckp-flag" src={`/flags/${iso2.toLowerCase()}.svg`} alt="" width={26} height={18} /> : null;
}

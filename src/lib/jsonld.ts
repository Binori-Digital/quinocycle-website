// Serialise structured data for a <script type="application/ld+json"> block.
// JSON.stringify leaves "<" intact, so a string containing "</script>" (for
// example in a post title or FAQ answer) would close the script element and let
// the rest run as markup. Escaping "<", ">" and "&" as \uXXXX keeps the JSON
// valid and identical in meaning while making that breakout impossible.
export function jsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Răspunsul 404 pentru o adresă fără limbă care nu are rută (API, panou). */
export function inexistent(text = "") {
  return new Response(text, {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "x-robots-tag": "noindex",
    },
  });
}

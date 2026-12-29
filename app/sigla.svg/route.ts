/** Sigla întreagă, folosită în antet, în meniu și în subsol. */
import { siglaSvg } from "@/config/sigla";

export const GET = () =>
  new Response(siglaSvg(), {
    headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=604800, stale-while-revalidate=2592000" },
  });

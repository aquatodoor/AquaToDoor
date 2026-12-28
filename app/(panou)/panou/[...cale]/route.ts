import { ro } from "@/dictionare/ro";
import { inexistent } from "@/lib/http/inexistent";

/** Închide /panou: paginile reale, mai specifice, au prioritate. */
export function GET() {
  return inexistent(ro.negasit.titlu);
}

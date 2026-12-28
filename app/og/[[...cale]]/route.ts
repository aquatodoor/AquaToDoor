import { inexistent } from "@/lib/http/inexistent";

/** Închide /og: ruta imaginilor, mai specifică, are prioritate. */
export function GET() {
  return inexistent();
}

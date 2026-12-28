import { inexistent } from "@/lib/http/inexistent";

/** Închide /api: rutele reale, mai specifice, au prioritate. */
function raspunde() {
  return inexistent();
}

export {
  raspunde as GET,
  raspunde as POST,
  raspunde as PUT,
  raspunde as PATCH,
  raspunde as DELETE,
};

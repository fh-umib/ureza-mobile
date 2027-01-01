// Reads a file of this phone (a photo or a voice note) before it is sent to the server.
//
// On Android the built-in fetch does not decode the address of a local file, so in Expo Go, where
// the project's folder is named "%40...%2F...", it answers 404 with the text "File not found", and
// that text used to be uploaded as if it were the photo. The address is then tried decoded once.
// Throws when the file cannot be read or is empty: an empty photo must never be sent as evidence.
export async function lexoSkedarin(uri: string): Promise<ArrayBuffer> {
  for (const adresa of new Set([uri, eDekoduar(uri)])) {
    const p = await fetch(adresa);
    if (p.status === 404) continue;
    const bajtet = await p.arrayBuffer();
    if (bajtet.byteLength > 0) return bajtet;
  }
  throw new Error("skedari nuk u lexua");
}

function eDekoduar(uri: string): string {
  try {
    return decodeURI(uri);
  } catch {
    return uri; // a lone "%" in the name
  }
}

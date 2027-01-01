// The name under which a PDF is shared ("Ureza-kontrata-0012-2027.pdf"): expo-print gives every
// file a random code as its name, and that is what the family saw in WhatsApp or by email.
//
// The library is loaded only here and inside the try: if the phone cannot copy the file, the PDF
// is still shared, under its first name.
export async function mePdfEmer(uri: string, emri: string): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- see above
    const { File, Paths } = require("expo-file-system") as typeof import("expo-file-system");
    const iRi = new File(Paths.cache, `${emri.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "")}.pdf`);
    await new File(uri).copy(iRi, { overwrite: true });
    return iRi.exists ? iRi.uri : uri;
  } catch {
    return uri;
  }
}

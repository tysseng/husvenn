export interface ChildLoginQrData {
  familyUid: string;
  childId: string;
  token: string;
}

export function parseChildLoginQr(contents: string, expectedOrigin: string): ChildLoginQrData {
  let url: URL;
  try {
    url = new URL(contents);
  } catch {
    throw new Error("Skann en gyldig Husvenn-QR-kode.");
  }
  if (url.origin !== expectedOrigin) throw new Error("QR-koden tilhører ikke Husvenn.");

  const params = new URLSearchParams(url.hash.slice(1));
  const familyUid = params.get("familyUid") ?? "";
  const childId = params.get("childId") ?? "";
  const token = params.get("childLogin") ?? "";
  if (
    !/^[A-Za-z0-9_-]{1,128}$/.test(familyUid)
    || !/^[A-Za-z0-9_-]{1,100}$/.test(childId)
    || !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    throw new Error("QR-koden er ugyldig eller utløpt. Be forelderen lage en ny.");
  }
  return { familyUid, childId, token };
}

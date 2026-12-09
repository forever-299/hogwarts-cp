// Judge0's public API rejects raw multi-byte content and requires
// base64-encoded source_code and stdin (base64_encoded=true).
export function encodeForJudge(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

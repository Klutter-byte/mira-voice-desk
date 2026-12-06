const VALID_ROLES = new Set(['caller', 'mira']);

/**
 * Append a streamed transcript fragment without trimming its edge whitespace.
 * Gemini may split one utterance across multiple WebSocket messages; trimming
 * each fragment independently can accidentally join adjacent words together.
 */
export function appendTranscriptFragment(buffers, role, fragment, maxLength = 8000) {
  if (!VALID_ROLES.has(role)) throw new TypeError(`Unsupported transcript role: ${role}`);
  const text = String(fragment ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ');
  const current = String(buffers[role] ?? '');
  // A whitespace-only packet can be a real separator between two text chunks.
  // Ignore leading whitespace only when there is no text to separate yet.
  if (!text || (!text.trim() && !current.trim())) return null;
  const next = (current + text).slice(-maxLength);
  buffers[role] = next;
  return next;
}

/** Take one complete speaker utterance, trimming only its outer whitespace. */
export function takeTranscriptBuffer(buffers, role) {
  if (!VALID_ROLES.has(role)) throw new TypeError(`Unsupported transcript role: ${role}`);
  const text = String(buffers[role] ?? '').trim();
  buffers[role] = '';
  return text;
}

export function resetTranscriptBuffers(buffers) {
  buffers.caller = '';
  buffers.mira = '';
}

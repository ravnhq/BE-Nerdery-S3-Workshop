/**
 * Sanitizes a string to contain only printable ASCII characters.
 *
 * This is required for AWS S3 metadata headers because:
 *
 * 1. **Signature Mismatch**: S3 metadata values are included in the AWS Signature
 *    Version 4 signing process. Non-ASCII characters (like Unicode) can cause the
 *    SDK's computed signature to differ from what S3 calculates, resulting in
 *    `SignatureDoesNotMatch` errors.
 *
 * 2. **macOS Filenames**: macOS uses special Unicode characters in filenames that
 *    look like regular characters but aren't. For example, the narrow no-break
 *    space (U+202F) appears before AM/PM in screenshot timestamps:
 *    "Screenshot 2026-02-05 at 5.48.16 PM.png"
 *                                    ↑ This is U+202F, not a regular space
 *
 * 3. **HTTP Header Compatibility**: HTTP headers should contain only printable
 *    ASCII characters (0x20-0x7E). Non-ASCII characters in headers can cause
 *    encoding issues across different systems.
 *
 * The regex `/[^\x20-\x7E]/g` matches any character that is NOT in the printable
 * ASCII range (space through tilde) and replaces it with an underscore.
 *
 * @param value - The string to sanitize
 * @returns The sanitized string with non-ASCII characters replaced by underscores
 *
 * @example
 * // macOS screenshot filename with narrow no-break space before "PM"
 * sanitizeForMetadata("Screenshot 2026-02-05 at 5.48.16 PM.png")
 * // Returns: "Screenshot 2026-02-05 at 5.48.16_PM.png"
 */
export function sanitizeForMetadata(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, '_');
}

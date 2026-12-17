export type FileErrorCode = "too_big" | "empty" | "unsupported" | "image" | "password" | "corrupt" | "scanned" | "server";

/** Every message is safe to show to the founder as it is. */
export class FileReadError extends Error {
  constructor(message: string, public code: FileErrorCode) {
    super(message);
    this.name = "FileReadError";
  }
}

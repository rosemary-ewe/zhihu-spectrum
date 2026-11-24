export class PreviewError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.name = "PreviewError";
    this.errorCode = errorCode;
  }
}

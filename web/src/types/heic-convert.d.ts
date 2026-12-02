declare module "heic-convert" {
  type Options = { buffer: Buffer | Uint8Array | ArrayBuffer; format: "JPEG" | "PNG"; quality?: number };
  export default function convert(o: Options): Promise<ArrayBuffer | Buffer>;
}

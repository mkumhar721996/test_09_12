import { Request } from 'express';
import { StorageEngine } from 'multer';

/**
 * Memory storage that buffers at most `maxBytes` per file. Bytes past the cap are counted and
 * discarded, so `size` stays the real upload size (the service reports it as over the limit)
 * while memory per file stays bounded and the other files in the request are kept.
 */
export class CappedMemoryStorage implements StorageEngine {
  constructor(private readonly maxBytes: number) {}

  _handleFile(
    _req: Request,
    file: Express.Multer.File,
    cb: (error?: unknown, info?: Partial<Express.Multer.File>) => void,
  ): void {
    const chunks: Buffer[] = [];
    let kept = 0;
    let size = 0;
    file.stream.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (kept < this.maxBytes) {
        const part = chunk.subarray(0, this.maxBytes - kept);
        chunks.push(part);
        kept += part.length;
      }
    });
    file.stream.on('error', cb);
    file.stream.on('end', () => cb(null, { buffer: Buffer.concat(chunks), size }));
  }

  _removeFile(_req: Request, file: Express.Multer.File, cb: (error: Error | null) => void): void {
    delete (file as { buffer?: Buffer }).buffer;
    cb(null);
  }
}

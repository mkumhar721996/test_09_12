import { Readable } from 'stream';
import { CappedMemoryStorage } from './capped-memory-storage';

function handle(storage: CappedMemoryStorage, chunks: Buffer[]) {
  const file = { stream: Readable.from(chunks) } as unknown as Express.Multer.File;
  return new Promise<Partial<Express.Multer.File>>((resolve, reject) =>
    storage._handleFile({} as never, file, (err, info) => (err ? reject(err) : resolve(info ?? {}))),
  );
}

describe('CappedMemoryStorage', () => {
  it('keeps a file under the cap whole', async () => {
    const info = await handle(new CappedMemoryStorage(10), [Buffer.from('hello')]);
    expect(info.size).toBe(5);
    expect(info.buffer?.toString()).toBe('hello');
  });

  it('buffers at most the cap but reports the real size', async () => {
    const info = await handle(new CappedMemoryStorage(4), [Buffer.alloc(3), Buffer.alloc(3), Buffer.alloc(3)]);
    expect(info.size).toBe(9);
    expect(info.buffer).toHaveLength(4);
  });
});

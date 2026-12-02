import test from "node:test";
import assert from "node:assert/strict";
import { shareZip } from "../src/lib/share-pack.ts";

test("carousel archive preserves file order, offsets and CRC", async () => {
  const zip = await shareZip([
    { name: "01-overview.png", blob: new Blob(["123456789"]) },
    { name: "story-and-caption.txt", blob: new Blob(["a story"]) },
  ]);
  const bytes = await zip.arrayBuffer();
  const v = new DataView(bytes);
  const u32 = offset => v.getUint32(offset, true);
  const u16 = offset => v.getUint16(offset, true);
  const name = (start, length) => new TextDecoder().decode(bytes.slice(start, start + length));
  const end = bytes.byteLength - 22;
  assert.equal(zip.type, "application/zip");
  assert.equal(u32(0), 0x04034b50);
  assert.equal(u32(14), 0xcbf43926);
  assert.equal(name(30, u16(26)), "01-overview.png");
  assert.equal(u32(end), 0x06054b50);
  assert.equal(u16(end + 10), 2);
  const central = u32(end + 16), second = central + 46 + u16(central + 28);
  assert.equal(u32(central), 0x02014b50);
  assert.equal(u32(second + 42), 30 + u16(26) + 9);
  assert.equal(name(second + 46, u16(second + 28)), "story-and-caption.txt");
});

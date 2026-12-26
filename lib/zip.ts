/** A plain ZIP file without compression. Pictures and PDFs are compressed already, so nothing is lost. */
import { crc32 } from "node:zlib";

export function zip(files: { name: string; data: Uint8Array }[], now = new Date()): Buffer {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const body: Buffer[] = [];
  const list: Buffer[] = [];
  let at = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const same = Buffer.alloc(26);
    same.writeUInt16LE(20, 0);
    same.writeUInt16LE(0x0800, 2); // the name is UTF-8
    same.writeUInt16LE(0, 4);
    same.writeUInt16LE(time, 6);
    same.writeUInt16LE(date, 8);
    same.writeUInt32LE(crc32(f.data), 10);
    same.writeUInt32LE(f.data.length, 14);
    same.writeUInt32LE(f.data.length, 18);
    same.writeUInt16LE(name.length, 22);
    body.push(Buffer.from("PK\x03\x04", "latin1"), same, name, Buffer.from(f.data));
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    list.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), same, tail, name);
    at += 30 + name.length + f.data.length;
  }
  const index = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", 0, "latin1");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, index, end]);
}

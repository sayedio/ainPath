/** Width and height from the file header, so boxes can be placed on the picture. PNG, JPEG and WebP. */
export type Size = { w: number; h: number };

export function imageSize(buf: Buffer): Size | null {
  try {
    if (buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (buf.readUInt16BE(0) === 0xffd8) {
      for (let at = 2; at + 9 < buf.length; ) {
        const marker = buf[at + 1];
        if (buf[at] !== 0xff || marker === 0xff) at++;
        else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
          return { h: buf.readUInt16BE(at + 5), w: buf.readUInt16BE(at + 7) };
        else at += marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9) ? 2 : 2 + buf.readUInt16BE(at + 2);
      }
      return null;
    }
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
      const kind = buf.toString("ascii", 12, 16);
      if (kind === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
      if (kind === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
      const bits = buf.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
  } catch {
    /* a cut-off header: the picture still works, only without boxes */
  }
  return null;
}

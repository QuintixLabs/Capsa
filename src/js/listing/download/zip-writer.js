// ============================================================
// listing/download/zip-writer.js
// Makes the zip file.
// ============================================================

// A plain script, not a module, so every browser's service worker can load it.
(function (root) {
  const LIMIT_32 = 0xffffffff;
  const LIMIT_16 = 0xffff;
  const encoder = new TextEncoder();

  // ------------------------------------------------------------
  // Size and stream
  // ------------------------------------------------------------

  // Works out names, offsets and which entries need ZIP64, once, for both size() and stream().
  function plan(entries, forceZip64) {
    let offset = 0;
    const items = entries.map((entry) => {
      const name = encoder.encode(entry.path.join('/'));
      const zip64 = forceZip64 || entry.size >= LIMIT_32;
      const item = { ...entry, name, zip64, offset, centralZip64: zip64 || offset >= LIMIT_32 };
      offset += 30 + name.length + (zip64 ? 20 : 0) + entry.size + (zip64 ? 24 : 16);
      return item;
    });
    const centralStart = offset;
    for (const item of items) offset += 46 + item.name.length + (item.centralZip64 ? 28 : 0);
    const centralSize = offset - centralStart;
    const needsZip64 = forceZip64 || items.length >= LIMIT_16 || centralStart >= LIMIT_32 || centralSize >= LIMIT_32;
    const total = offset + (needsZip64 ? 56 + 20 : 0) + 22;
    return { items, centralStart, centralSize, needsZip64, total };
  }

  function size(entries, { forceZip64 = false } = {}) {
    return plan(entries, forceZip64).total;
  }

  function stream(entries, { forceZip64 = false, onProgress } = {}) {
    const chunks = generate(plan(entries, forceZip64), onProgress);
    return new ReadableStream({
      async pull(controller) {
        const { value, done } = await chunks.next();
        if (done) controller.close();
        else controller.enqueue(value);
      },
      async cancel() {
        await chunks.return();
      }
    });
  }

  // ------------------------------------------------------------
  // Writing the zip
  // ------------------------------------------------------------

  async function* generate({ items, centralStart, centralSize, needsZip64 }, onProgress) {
    const crcs = [];
    let done = 0;

    for (const item of items) {
      const { time, date } = dosDateTime(item.modified);
      item.time = time;
      item.date = date;

      // Local header, name, ZIP64 extra. Bit 3: CRC comes after the data, so it can stream.
      const header = new DataView(new ArrayBuffer(30));
      header.setUint32(0, 0x04034b50, true);
      header.setUint16(4, item.zip64 ? 45 : 20, true);
      header.setUint16(6, 0x0808, true); // data descriptor + UTF-8 names
      header.setUint16(8, 0, true);      // stored
      header.setUint16(10, time, true);
      header.setUint16(12, date, true);
      header.setUint32(18, item.zip64 ? LIMIT_32 : 0, true);
      header.setUint32(22, item.zip64 ? LIMIT_32 : 0, true);
      header.setUint16(26, item.name.length, true);
      header.setUint16(28, item.zip64 ? 20 : 0, true);
      yield new Uint8Array(header.buffer);
      yield item.name;
      if (item.zip64) {
        const extra = new DataView(new ArrayBuffer(20));
        extra.setUint16(0, 0x0001, true);
        extra.setUint16(2, 16, true);
        yield new Uint8Array(extra.buffer);
      }

      // The file itself, chunk by chunk.
      const response = await fetch(item.url);
      if (!response.ok || !response.body) throw new Error(`Couldn't download ${item.path.join('/')} (HTTP ${response.status}).`);
      const reader = response.body.getReader();
      let crc = 0xffffffff;
      let written = 0;
      try {
        for (;;) {
          const { value, done: finished } = await reader.read();
          if (finished) break;
          crc = crcUpdate(crc, value);
          written += value.length;
          done += value.length;
          onProgress?.(done);
          yield value;
        }
      } finally {
        reader.releaseLock();
      }
      // The size was promised up front, so a file that changed since the build can't be zipped.
      if (written !== item.size) throw new Error(`${item.path.join('/')} changed since the site was built. Rebuild and try again.`);
      crc = (crc ^ 0xffffffff) >>> 0;
      crcs.push(crc);

      const descriptor = new DataView(new ArrayBuffer(item.zip64 ? 24 : 16));
      descriptor.setUint32(0, 0x08074b50, true);
      descriptor.setUint32(4, crc, true);
      if (item.zip64) {
        descriptor.setBigUint64(8, BigInt(item.size), true);
        descriptor.setBigUint64(16, BigInt(item.size), true);
      } else {
        descriptor.setUint32(8, item.size, true);
        descriptor.setUint32(12, item.size, true);
      }
      yield new Uint8Array(descriptor.buffer);
    }

    // Central directory: the zip's table of contents.
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const z = item.centralZip64;
      const header = new DataView(new ArrayBuffer(46));
      header.setUint32(0, 0x02014b50, true);
      header.setUint16(4, z ? 45 : 20, true);
      header.setUint16(6, z ? 45 : 20, true);
      header.setUint16(8, 0x0808, true);
      header.setUint16(12, item.time, true);
      header.setUint16(14, item.date, true);
      header.setUint32(16, crcs[i], true);
      header.setUint32(20, z ? LIMIT_32 : item.size, true);
      header.setUint32(24, z ? LIMIT_32 : item.size, true);
      header.setUint16(28, item.name.length, true);
      header.setUint16(30, z ? 28 : 0, true);
      header.setUint32(42, z ? LIMIT_32 : item.offset, true);
      yield new Uint8Array(header.buffer);
      yield item.name;
      if (z) {
        const extra = new DataView(new ArrayBuffer(28));
        extra.setUint16(0, 0x0001, true);
        extra.setUint16(2, 24, true);
        extra.setBigUint64(4, BigInt(item.size), true);
        extra.setBigUint64(12, BigInt(item.size), true);
        extra.setBigUint64(20, BigInt(item.offset), true);
        yield new Uint8Array(extra.buffer);
      }
    }

    if (needsZip64) {
      const zip64End = centralStart + centralSize;
      const record = new DataView(new ArrayBuffer(56));
      record.setUint32(0, 0x06064b50, true);
      record.setBigUint64(4, 44n, true);
      record.setUint16(12, 45, true);
      record.setUint16(14, 45, true);
      record.setBigUint64(24, BigInt(items.length), true);
      record.setBigUint64(32, BigInt(items.length), true);
      record.setBigUint64(40, BigInt(centralSize), true);
      record.setBigUint64(48, BigInt(centralStart), true);
      yield new Uint8Array(record.buffer);

      const locator = new DataView(new ArrayBuffer(20));
      locator.setUint32(0, 0x07064b50, true);
      locator.setBigUint64(8, BigInt(zip64End), true);
      locator.setUint32(16, 1, true);
      yield new Uint8Array(locator.buffer);
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, needsZip64 ? LIMIT_16 : items.length, true);
    end.setUint16(10, needsZip64 ? LIMIT_16 : items.length, true);
    end.setUint32(12, needsZip64 ? LIMIT_32 : centralSize, true);
    end.setUint32(16, needsZip64 ? LIMIT_32 : centralStart, true);
    yield new Uint8Array(end.buffer);
  }

  // ------------------------------------------------------------
  // Dates and checksums
  // ------------------------------------------------------------

  // Zip files store dates the old MS-DOS way: 2-second steps, years from 1980.
  function dosDateTime(ms) {
    const d = new Date(ms || Date.now());
    const year = Math.max(1980, d.getFullYear());
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }

  let crcTable = null;
  function crcUpdate(crc, data) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
    }
    for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    return crc;
  }

  root.CapsaZip = { size, stream };
})(typeof self !== 'undefined' ? self : globalThis);

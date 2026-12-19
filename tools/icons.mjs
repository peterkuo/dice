import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const dx = Math.abs(x+.5-n/2), dy = Math.abs(y+.5-n/2);
    const face = Math.hypot(Math.max(0,dx/n-.195),Math.max(0,dy/n-.195))<.112;
    const pips = Math.hypot(dx/n-.145,dy/n-.145)<.051;
    const ink = Math.hypot(dx,dy)<.052*n || pips;
    data.writeUIntBE(face ? (ink ? 0xb63c26 : 0xfff4dc) : 0x154739, y*(n*3+1)+1+x*3, 3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}

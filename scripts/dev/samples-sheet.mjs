// A sheet of frames in rows (session 97's strips of the lab's samples):
// each frame scaled to a cell, its fleet time written in its corner (read
// from the file's name, as samples-shots.mjs writes it). Development only.
//
//   node scripts/dev/samples-sheet.mjs <out.jpg> <columns> <cell width> <frame.png> ...
import path from "node:path";
import sharp from "sharp";

const [out, columnsArg, widthArg, ...files] = process.argv.slice(2);
const columns = Number(columnsArg);
const width = Number(widthArg);
if (!out || !columns || !width || files.length === 0) {
  console.error(
    "usage: samples-sheet.mjs <out.jpg> <columns> <cell width> <frame.png> ...",
  );
  process.exit(1);
}
const first = await sharp(files[0]).metadata();
const height = Math.round((width * first.height) / first.width);
const gap = 6;
const rows = Math.ceil(files.length / columns);
const timeOf = (file) => {
  const m = path.basename(file).match(/-\d\d-(\d{4,8})-/);
  if (!m) return "";
  const d = m[1];
  const parts = [d.slice(0, 2), d.slice(2, 4)];
  if (d.length >= 6) parts.push(d.slice(4, 6));
  return parts.join(".") + (d.length > 6 ? `.${d.slice(6)}` : "");
};
const cells = await Promise.all(
  files.map(async (file, i) => {
    const label = timeOf(file);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="0" y="0" width="${label.length * 10 + 14}" height="24" fill="#0b1a26"/><text x="7" y="17" font-family="monospace" font-size="15" fill="#f4efe4">${label}</text></svg>`;
    const input = await sharp(file)
      .resize({ width, height, fit: "fill" })
      .composite(label ? [{ input: Buffer.from(svg), left: 0, top: 0 }] : [])
      .png()
      .toBuffer();
    return {
      input,
      left: gap + (i % columns) * (width + gap),
      top: gap + Math.floor(i / columns) * (height + gap),
    };
  }),
);
await sharp({
  create: {
    width: gap + columns * (width + gap),
    height: gap + rows * (height + gap),
    channels: 3,
    background: "#0b1a26",
  },
})
  .composite(cells)
  .jpeg({ quality: 86 })
  .toFile(out);
console.log(
  `${out}: ${files.length} frames, ${columns} columns of ${width}x${height}`,
);

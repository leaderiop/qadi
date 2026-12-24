/**
 * `/apple-touch-icon.png`: the header mark on an opaque Ink square, 180 by 180 px, rendered by `sharp` at build.
 *
 * The mark is `public/favicon.svg` read as raw text, so the geometry has one source and this endpoint reads no file
 * itself. The PNG is a build product and never committed (D-17); the links gate holds its size (`[head-asset]`).
 */
import type { APIRoute } from "astro";
import sharp from "sharp";
import mark from "../../public/favicon.svg?raw";

export const GET: APIRoute = async () => {
  const png = await sharp({
    create: { width: 180, height: 180, channels: 4, background: "#0c1016" },
  })
    .composite([
      {
        input: await sharp(Buffer.from(mark)).resize(120, 120).png().toBuffer(),
        top: 30,
        left: 30,
      },
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};

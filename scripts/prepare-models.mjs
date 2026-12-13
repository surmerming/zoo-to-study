import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { MeshoptSimplifier as simplify } from "three/addons/libs/meshopt_simplifier.module.js";

await simplify.ready;
const dir = "public/assets/images";
for (const file of readdirSync(dir)) {
  if (file.endsWith(".glb")) prepare(file.slice(0, -4));
}
function prepare(key) {
  // The supplied GLB has one indexed primitive and three embedded JPEGs.
  // Repack its geometry only, keeping the original textures and PBR material.
  const file = readFileSync(dir + "/" + key + ".glb");
  const end = 20 + file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString("utf8", 20, end));
  const views = gltf.bufferViews.map(({ byteOffset = 0, byteLength }) =>
    file.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength),
  );
  const data = (i, Type = Float32Array) =>
    new Type(views[i].buffer, views[i].byteOffset, views[i].length / 4);
  const prim = gltf.meshes[0].primitives[0];
  if (
    prim.indices !== 0 ||
    prim.attributes.POSITION !== 1 ||
    prim.attributes.TEXCOORD_0 !== 2 ||
    prim.attributes.NORMAL !== 3 ||
    gltf.accessors[0].componentType !== 5125 ||
    gltf.accessors.some((a, i) => a.bufferView !== i || a.byteOffset)
  )
    throw Error("Unexpected GLB layout: " + key);
  const [indices] = simplify.simplifyWithAttributes(
    data(0, Uint32Array),
    data(1),
    3,
    data(2),
    2,
    [0.1, 0.1],
    null,
    600000,
    0.003,
  );
  const [remap, count] = simplify.compactMesh(indices);
  views[0] = Buffer.from(
    indices.buffer,
    indices.byteOffset,
    indices.byteLength,
  );
  Object.assign(gltf.accessors[0], { count: indices.length, max: [count - 1] });
  for (const i of [1, 2, 3]) {
    const src = data(i),
      stride = i === 2 ? 2 : 3;
    const dst = new Float32Array(count * stride);
    const min = Array(stride).fill(Infinity),
      max = Array(stride).fill(-Infinity);
    remap.forEach((to, from) => {
      if (to >= count) return;
      for (let j = 0; j < stride; j++) {
        const v = src[from * stride + j];
        dst[to * stride + j] = v;
        min[j] = Math.min(min[j], v);
        max[j] = Math.max(max[j], v);
      }
    });
    views[i] = Buffer.from(dst.buffer);
    Object.assign(gltf.accessors[i], { count, min, max });
  }
  const align = (n) => (n + 3) & ~3;
  let size = 0;
  views.forEach((v, i) => {
    Object.assign(gltf.bufferViews[i], {
      byteOffset: size,
      byteLength: v.length,
    });
    size += align(v.length);
  });
  gltf.buffers[0].byteLength = size;
  const json = Buffer.from(JSON.stringify(gltf));
  const offset = 20 + align(json.length);
  const out = Buffer.alloc(offset + 8 + size);
  file.copy(out, 0, 0, 20);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(offset - 20, 12);
  out.fill(32, 20, offset);
  json.copy(out, 20);
  out.writeUInt32LE(size, offset);
  out.write("BIN\0", offset + 4);
  views.forEach((v, i) =>
    v.copy(out, offset + 8 + gltf.bufferViews[i].byteOffset),
  );
  writeFileSync("src/models/" + key + "-web.glb", out);
  console.log(key, indices.length / 3, "triangles", out.length, "bytes");
}

// STL (binary) -> облегчённый GLB для веба.
// node stl2glb.mjs in.stl out.glb [targetFaces=90000] [cutBottom=0] [upAxis=z]
//   cutBottom — доля высоты снизу, которую отрезать (постамент), 0..1
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, reorder, quantize, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const [, , inPath, outPath, targetArg = '90000', cutArg = '0', upAxis = 'z'] = process.argv;
const target = Number(targetArg), cut = Number(cutArg);

const buf = fs.readFileSync(inPath);
const n = buf.readUInt32LE(80);
if (84 + n * 50 !== buf.length) throw new Error('not a binary STL');

// позиции, Y вверх
let pos = new Float32Array(n * 9);
for (let t = 0; t < n; t++) {
  const o = 84 + t * 50 + 12;
  for (let v = 0; v < 3; v++) {
    const x = buf.readFloatLE(o + v * 12), y = buf.readFloatLE(o + v * 12 + 4), z = buf.readFloatLE(o + v * 12 + 8);
    const i = t * 9 + v * 3;
    if (upAxis === 'z') { pos[i] = x; pos[i + 1] = z; pos[i + 2] = -y; }
    else { pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; }
  }
}

const bbox = (p) => {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[i + a]); mx[a] = Math.max(mx[a], p[i + a]); }
  return { mn, mx };
};

// отрезаем постамент: треугольники, у которых все вершины ниже порога
let { mn, mx } = bbox(pos);
if (cut > 0) {
  const yCut = mn[1] + (mx[1] - mn[1]) * cut;
  const keep = [];
  for (let t = 0; t < pos.length / 9; t++) {
    const ys = [pos[t * 9 + 1], pos[t * 9 + 4], pos[t * 9 + 7]];
    if (Math.max(...ys) > yCut) keep.push(t);
  }
  const p2 = new Float32Array(keep.length * 9);
  keep.forEach((t, k) => p2.set(pos.subarray(t * 9, t * 9 + 9), k * 9));
  pos = p2;
  ({ mn, mx } = bbox(pos));
}

// центр по X/Z, низ в 0, высота = 1
const h = mx[1] - mn[1], cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
for (let i = 0; i < pos.length; i += 3) {
  pos[i] = (pos[i] - cx) / h; pos[i + 1] = (pos[i + 1] - mn[1]) / h; pos[i + 2] = (pos[i + 2] - cz) / h;
}

const doc = new Document();
const buffer = doc.createBuffer();
const acc = doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer);
const prim = doc.createPrimitive().setAttribute('POSITION', acc);
const mat = doc.createMaterial('plaster').setBaseColorFactor([0.92, 0.9, 0.86, 1]).setRoughnessFactor(0.85).setMetallicFactor(0);
prim.setMaterial(mat);
const mesh = doc.createMesh('head').addPrimitive(prim);
doc.createScene().addChild(doc.createNode('head').setMesh(mesh));

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const before = pos.length / 9;
await doc.transform(
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, target / before), error: 0.002 }),
  // нормали посчитает браузер (computeVertexNormals): normals() здесь разваривает сетку
  dedup(), prune(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 10 }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(outPath, doc);

const idx = doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices();
console.log(`${inPath.split('/').pop()}: ${before} -> ${idx.getCount() / 3} faces, ${(fs.statSync(outPath).size / 1024).toFixed(0)} KB, aspect w/h=${((mx[0] - mn[0]) / h).toFixed(2)} d/h=${((mx[2] - mn[2]) / h).toFixed(2)}`);

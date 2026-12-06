import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function makeLaptop(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const metal = new THREE.MeshPhysicalMaterial({
    color: 0x879a98,
    metalness: 0.88,
    roughness: 0.32,
    clearcoat: 0.25,
  });
  const rim = new THREE.MeshStandardMaterial({ color: 0x13282d, metalness: 0.65, roughness: 0.25 });
  const keys = new THREE.MeshStandardMaterial({
    color: 0x172a2f,
    metalness: 0.12,
    roughness: 0.65,
  });
  const edge = new THREE.MeshStandardMaterial({ color: 0x9f9b81, metalness: 0.9, roughness: 0.22 });
  const add = (w, h, d, r, mat, x, y, z, parent = group) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  add(8.6, 0.3, 5.4, 0.12, metal, 0, -2.48, 1.38);
  for (const x of [-4.25, 4.25]) add(0.045, 0.025, 5.2, 0.012, edge, x, -2.317, 1.38);
  for (const z of [-1.24, 4]) add(8.45, 0.025, 0.045, 0.012, edge, 0, -2.317, z);
  add(8.25, 0.035, 5.05, 0.08, rim, 0, -2.638, 1.38);
  add(7.75, 0.045, 2.3, 0.08, rim, 0, -2.285, 0.72);
  const keyGeo = new RoundedBoxGeometry(0.47, 0.075, 0.34, 2, 0.04);
  const keyboard = new THREE.InstancedMesh(keyGeo, keys, 65);
  const transform = new THREE.Object3D();
  let n = 0;
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 13; col++) {
      transform.position.set(-3.55 + col * 0.59, -2.22, -0.2 + row * 0.43);
      transform.updateMatrix();
      keyboard.setMatrixAt(n++, transform.matrix);
    }
  group.add(keyboard);
  // One instanced label layer: readable key legends without dozens of draw calls.
  const atlas = document.createElement('canvas');
  atlas.width = 832;
  atlas.height = 320;
  const ink = atlas.getContext('2d');
  ink.font = '20px sans-serif';
  ink.fillStyle = '#d5dedb';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  const legends = [
    ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
    ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
    ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'enter'],
    ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'up', 'shift'],
  ];
  const offsets = new Float32Array(65 * 2);
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 13; c++) {
      ink.fillText(legends[r][c], c * 64 + 32, r * 64 + 32);
      offsets[(r * 13 + c) * 2] = c / 13;
      offsets[(r * 13 + c) * 2 + 1] = (4 - r) / 5;
    }
  const keyTexture = new THREE.CanvasTexture(atlas);
  keyTexture.colorSpace = THREE.SRGBColorSpace;
  const labelGeometry = new THREE.PlaneGeometry(0.34, 0.23);
  labelGeometry.rotateX(-Math.PI / 2);
  labelGeometry.setAttribute('keyOffset', new THREE.InstancedBufferAttribute(offsets, 2));
  const labelMaterial = new THREE.MeshBasicMaterial({
    map: keyTexture,
    transparent: true,
    depthWrite: false,
  });
  labelMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 keyOffset;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv = uv/vec2(13.,5.)+keyOffset;',
      );
  };
  const labels = new THREE.InstancedMesh(labelGeometry, labelMaterial, 65);
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 13; c++) {
      transform.position.set(-3.55 + c * 0.59, -2.175, -0.2 + r * 0.43);
      transform.updateMatrix();
      labels.setMatrixAt(r * 13 + c, transform.matrix);
    }
  group.add(labels);
  add(2.45, 0.055, 0.25, 0.035, keys, 0, -2.22, 1.96);

  add(2.8, 0.026, 1.27, 0.08, metal, 0, -2.292, 2.75);
  add(2.87, 0.015, 1.34, 0.08, rim, 0, -2.31, 2.75);
  add(1.2, 0.07, 0.07, 0.03, rim, 0, -2.36, 4.06);
  for (const x of [-4.305, 4.305])
    for (const z of [0.35, 1.05, 1.75]) add(0.025, 0.1, 0.42, 0.025, keys, x, -2.47, z);
  for (const x of [-3.5, 3.5]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.05, 20), rim);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(x, -2.28, -1.1);
    group.add(hinge);
  }
  const lid = new THREE.Group();
  lid.position.set(0, -2.3, -1.1);
  group.add(lid);
  add(8.6, 5.55, 0.19, 0.18, metal, 0, 2.76, 0, lid);
  add(8.35, 5.27, 0.05, 0.13, rim, 0, 2.76, 0.116, lid);
  // A separate physical display surface, with live HTML projected just in front of it.
  const surface = add(
    8.03,
    5.018,
    0.012,
    0.025,
    new THREE.MeshBasicMaterial({ color: 0xfaf9f5 }),
    0,
    2.76,
    0.148,
    lid,
  );
  const cameraDot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), keys);
  cameraDot.position.set(0, 5.41, 0.15);
  lid.add(cameraDot);
  const anchor = new THREE.Object3D();
  anchor.position.set(0, 2.76, 0.17);
  lid.add(anchor);
  const arcCurve = new THREE.EllipseCurve(0, 0, 6.5, 3.9, 0, Math.PI * 1.35, false, 0.1);
  const arcPoints = arcCurve.getPoints(100).map((p) => new THREE.Vector3(p.x, p.y, -2.3));
  const arc = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(arcPoints),
    new THREE.LineBasicMaterial({ color: 0xd5b97e, transparent: true, opacity: 0.25 }),
  );
  arc.rotation.x = 0.65;
  arc.position.set(2, -0.8, -1);
  scene.add(arc);
  return { keyTexture, group, lid, anchor, surface, arc, screenWidth: 8.03, screenHeight: 5.018 };
}

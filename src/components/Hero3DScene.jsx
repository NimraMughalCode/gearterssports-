"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useTheme } from "@/context/ThemeContext";

/**
 * Welds duplicate vertices and runs Loop Subdivision (with crisp boundary preservation)
 * so faceted low-poly meshes become smoothly sculpted anatomical forms.
 */
function smoothSubdivideGeometry(sourceGeo, iterations = 2) {
  const posAttr = sourceGeo.getAttribute("position");
  if (!posAttr) return sourceGeo;

  const srcIdx = sourceGeo.getIndex();
  const rawIndices = srcIdx
    ? Array.from(srcIdx.array)
    : Array.from({ length: posAttr.count }, (_, i) => i);

  // 1. Weld vertices by quantized position so face creases share vertices cleanly
  const vertMap = new Map();
  let verts = [];
  const remap = new Int32Array(posAttr.count);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = verts.length / 3;
      vertMap.set(key, idx);
      verts.push(x, y, z);
    }
    remap[i] = idx;
  }

  let tris = [];
  for (let i = 0; i < rawIndices.length; i += 3) {
    const a = remap[rawIndices[i]];
    const b = remap[rawIndices[i + 1]];
    const c = remap[rawIndices[i + 2]];
    if (a !== b && b !== c && a !== c) {
      tris.push(a, b, c);
    }
  }

  // 2. Run Loop Subdivision passes
  for (let pass = 0; pass < iterations; pass++) {
    const vCount = verts.length / 3;
    const edgeMap = new Map();
    const neighbors = Array.from({ length: vCount }, () => new Set());
    const boundaryNeighbors = Array.from({ length: vCount }, () => []);

    const edgeKey = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);

    for (let i = 0; i < tris.length; i += 3) {
      const t = [tris[i], tris[i + 1], tris[i + 2]];
      for (let e = 0; e < 3; e++) {
        const a = t[e];
        const b = t[(e + 1) % 3];
        const opp = t[(e + 2) % 3];
        neighbors[a].add(b);
        neighbors[b].add(a);

        const k = edgeKey(a, b);
        let rec = edgeMap.get(k);
        if (!rec) {
          rec = { a: Math.min(a, b), b: Math.max(a, b), opps: [], midIdx: -1 };
          edgeMap.set(k, rec);
        }
        rec.opps.push(opp);
      }
    }

    const nextVerts = new Array(verts.length).fill(0);

    // Compute odd edge vertices
    for (const rec of edgeMap.values()) {
      const { a, b, opps } = rec;
      rec.midIdx = nextVerts.length / 3;

      if (opps.length === 2) {
        const o1 = opps[0];
        const o2 = opps[1];
        nextVerts.push(
          0.375 * (verts[a * 3] + verts[b * 3]) + 0.125 * (verts[o1 * 3] + verts[o2 * 3]),
          0.375 * (verts[a * 3 + 1] + verts[b * 3 + 1]) +
            0.125 * (verts[o1 * 3 + 1] + verts[o2 * 3 + 1]),
          0.375 * (verts[a * 3 + 2] + verts[b * 3 + 2]) +
            0.125 * (verts[o1 * 3 + 2] + verts[o2 * 3 + 2])
        );
      } else {
        boundaryNeighbors[a].push(b);
        boundaryNeighbors[b].push(a);
        nextVerts.push(
          0.5 * (verts[a * 3] + verts[b * 3]),
          0.5 * (verts[a * 3 + 1] + verts[b * 3 + 1]),
          0.5 * (verts[a * 3 + 2] + verts[b * 3 + 2])
        );
      }
    }

    // Reposition even vertices
    for (let v = 0; v < vCount; v++) {
      const bN = boundaryNeighbors[v];
      if (bN.length === 2) {
        const n1 = bN[0];
        const n2 = bN[1];
        nextVerts[v * 3] = 0.75 * verts[v * 3] + 0.125 * (verts[n1 * 3] + verts[n2 * 3]);
        nextVerts[v * 3 + 1] =
          0.75 * verts[v * 3 + 1] + 0.125 * (verts[n1 * 3 + 1] + verts[n2 * 3 + 1]);
        nextVerts[v * 3 + 2] =
          0.75 * verts[v * 3 + 2] + 0.125 * (verts[n1 * 3 + 2] + verts[n2 * 3 + 2]);
      } else {
        const adj = Array.from(neighbors[v]);
        const n = adj.length;
        if (n < 3) {
          nextVerts[v * 3] = verts[v * 3];
          nextVerts[v * 3 + 1] = verts[v * 3 + 1];
          nextVerts[v * 3 + 2] = verts[v * 3 + 2];
        } else {
          const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
          const selfWeight = 1 - n * beta;
          let sx = selfWeight * verts[v * 3];
          let sy = selfWeight * verts[v * 3 + 1];
          let sz = selfWeight * verts[v * 3 + 2];
          for (const nb of adj) {
            sx += beta * verts[nb * 3];
            sy += beta * verts[nb * 3 + 1];
            sz += beta * verts[nb * 3 + 2];
          }
          nextVerts[v * 3] = sx;
          nextVerts[v * 3 + 1] = sy;
          nextVerts[v * 3 + 2] = sz;
        }
      }
    }

    // Build 4 refined sub-triangles per triangle
    const nextTris = [];
    for (let i = 0; i < tris.length; i += 3) {
      const v0 = tris[i];
      const v1 = tris[i + 1];
      const v2 = tris[i + 2];
      const m01 = edgeMap.get(edgeKey(v0, v1)).midIdx;
      const m12 = edgeMap.get(edgeKey(v1, v2)).midIdx;
      const m20 = edgeMap.get(edgeKey(v2, v0)).midIdx;

      nextTris.push(
        v0, m01, m20,
        v1, m12, m01,
        v2, m20, m12,
        m01, m12, m20
      );
    }

    verts = nextVerts;
    tris = nextTris;
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  outGeo.setIndex(tris);
  outGeo.computeVertexNormals();

  // Compute smooth box/cylindrical UVs so procedural leather grain tiles evenly across all faces
  outGeo.computeBoundingBox();
  const bbox = outGeo.boundingBox;
  const spanX = Math.max(bbox.max.x - bbox.min.x, 1e-4);
  const spanY = Math.max(bbox.max.y - bbox.min.y, 1e-4);
  const spanZ = Math.max(bbox.max.z - bbox.min.z, 1e-4);
  const uvs = new Float32Array((verts.length / 3) * 2);
  for (let i = 0; i < verts.length / 3; i++) {
    const nx = (verts[i * 3] - bbox.min.x) / spanX;
    const ny = (verts[i * 3 + 1] - bbox.min.y) / spanY;
    const nz = (verts[i * 3 + 2] - bbox.min.z) / spanZ;
    uvs[i * 2] = nx * 0.65 + nz * 0.35;
    uvs[i * 2 + 1] = ny;
  }
  outGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

  return outGeo;
}

/**
 * Generates a subtle procedural full-grain leather micro-texture for PBR bump & roughness.
 */
function createLeatherBumpTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Deterministic pseudo-noise pebbles for fine cowhide grain
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const grain = 115 + Math.floor(rand() * 45);
    data[i] = grain;
    data[i + 1] = grain;
    data[i + 2] = grain;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Interactive 360-Degree 3D Boxing Gloves Studio Scene.
 * Loads /models/boxing-gloves.glb, applies Loop Subdivision leather smoothing,
 * and stages them inside wrapping metallic gold/obsidian orbital rings and a warm wave.
 */
export default function Hero3DScene({
  viewPreset = "front",
  colorway = "obsidian",
  onInteract = () => {},
}) {
  const containerRef = useRef(null);
  const { isDark } = useTheme();
  const [modelLoaded, setModelLoaded] = useState(false);

  const stateRef = useRef({
    targetRotY: -Math.PI * 0.16,
    targetRotX: 0.08,
    isDragging: false,
    autoSpin: true,
    mats: null,
    gloveMaterials: [],
    renderOnce: null,
  });

  // Smoothly spin between Front and Backside preset
  useEffect(() => {
    const s = stateRef.current;
    s.targetRotY = viewPreset === "back" ? Math.PI * 0.84 : -Math.PI * 0.16;
    s.targetRotX = 0.08;
  }, [viewPreset]);

  // Apply chosen colorway dynamically across shell & cuff leather materials
  const applyColorway = (matsList, mode) => {
    matsList.forEach(({ mat, isCuff }) => {
      if (mode === "crimson") {
        if (isCuff) {
          mat.color.setHex(0x16171d);
          mat.metalness = 0.18;
          mat.roughness = 0.42;
        } else {
          mat.color.setHex(0xa61c17);
          mat.metalness = 0.12;
          mat.roughness = 0.34;
        }
      } else if (mode === "champagne") {
        if (isCuff) {
          mat.color.setHex(0xc67d00);
          mat.metalness = 0.48;
          mat.roughness = 0.28;
        } else {
          mat.color.setHex(0xe3d8c5);
          mat.metalness = 0.08;
          mat.roughness = 0.38;
        }
      } else {
        // Obsidian Matte Black Shell + Burnished Champagne Gold Cuff
        if (isCuff) {
          mat.color.setHex(0xc98814);
          mat.metalness = 0.46;
          mat.roughness = 0.28;
        } else {
          mat.color.setHex(0x18191f);
          mat.metalness = 0.14;
          mat.roughness = 0.34;
        }
      }
      mat.needsUpdate = true;
    });
  };

  useEffect(() => {
    if (stateRef.current.gloveMaterials.length > 0) {
      applyColorway(stateRef.current.gloveMaterials, colorway);
      stateRef.current.renderOnce?.();
    }
  }, [colorway]);

  // Adapt stage lighting & wave materials to Warm Champagne / Obsidian theme
  useEffect(() => {
    const m = stateRef.current.mats;
    if (!m) return;

    if (isDark) {
      m.silkMat.color.setHex(0x18181b);
      m.silkMat.emissive.setHex(0x09090b);
      m.ringDarkMat.color.setHex(0xfca600);
      m.ringChromeMat.color.setHex(0x71717a);
      m.orbMat.color.setHex(0xfca600);
      m.particleMat.color.setHex(0xfca600);
      m.particleMat.opacity = 0.45;
      m.ambientLight.intensity = 1.5;
    } else {
      m.silkMat.color.setHex(0xe3d9c8);
      m.silkMat.emissive.setHex(0xc6b89e);
      m.ringDarkMat.color.setHex(0x18181b);
      m.ringChromeMat.color.setHex(0xc67d00);
      m.orbMat.color.setHex(0xc67d00);
      m.particleMat.color.setHex(0x8c5a00);
      m.particleMat.opacity = 0.32;
      m.ambientLight.intensity = 1.85;
    }
    stateRef.current.renderOnce?.();
  }, [isDark]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animationFrameId = null;
    let renderer;
    let disposed = false;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.12, 7.6);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Studio Lighting tuned for genuine leather grain & golden metallic highlights
      const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 1.5 : 1.85);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff8ed, 3.6);
      keyLight.position.set(5, 7, 6);
      scene.add(keyLight);

      const rimLightLeft = new THREE.DirectionalLight(0xfde6ba, 2.8);
      rimLightLeft.position.set(-7, 4, -3);
      scene.add(rimLightLeft);

      const rimLightRight = new THREE.PointLight(0xffffff, 26, 22);
      rimLightRight.position.set(4, 1, 5);
      scene.add(rimLightRight);

      const topBackRim = new THREE.DirectionalLight(0xffffff, 2.2);
      topBackRim.position.set(0, 6, -6);
      scene.add(topBackRim);

      // 1. Lower Diagonal Sculpted Satin Wave
      const silkGeo = new THREE.PlaneGeometry(24, 9, 40, 16);
      const waveUniforms = { uTime: { value: 0 } };

      const silkMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x18181b : 0xe3d9c8,
        emissive: isDark ? 0x09090b : 0xc6b89e,
        emissiveIntensity: 0.18,
        metalness: 0.25,
        roughness: 0.42,
        side: THREE.DoubleSide,
      });

      silkMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = waveUniforms.uTime;
        shader.vertexShader =
          "uniform float uTime;\n" +
          shader.vertexShader
            .replace(
              "#include <beginnormal_vertex>",
              `#include <beginnormal_vertex>
              float dzdx = 0.1428 * cos(position.x * 0.42 + uTime * 0.75);
              float dzdy = -0.121 * sin(position.y * 0.55 + uTime * 0.6);
              objectNormal = normalize(vec3(-dzdx, -dzdy, 1.0));`
            )
            .replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
              transformed.z += sin(position.x * 0.42 + uTime * 0.75) * 0.34 + cos(position.y * 0.55 + uTime * 0.6) * 0.22;`
            );
      };

      const silkMesh = new THREE.Mesh(silkGeo, silkMat);
      silkMesh.rotation.x = -Math.PI * 0.42;
      silkMesh.rotation.z = 0.08;
      silkMesh.position.set(1.2, -2.05, -1.4);
      scene.add(silkMesh);

      // 2. Hero Centerpiece Stage Group (3D Boxing Gloves + Wrapping Orbital Rings)
      const stageGroup = new THREE.Group();
      const STAGE_RADIUS = 2.18;
      const updateStagePlacement = (w, h) => {
        const aspect = w / Math.max(h, 1);
        const camZ = w >= 1024 ? 7.6 : 8.2;
        camera.position.z = camZ;
        camera.position.y = w >= 1024 ? 0.08 : 0.12;

        const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(20));
        const halfW = halfH * aspect;

        if (w >= 1024) {
          const maxScaleH = (halfH * 0.88) / STAGE_RADIUS;
          const maxScaleW = (halfW * 0.48) / STAGE_RADIUS;
          const s = Math.min(1.0, maxScaleH, maxScaleW);
          const targetX = Math.min(1.65, Math.max(1.15, halfW - STAGE_RADIUS * s - 0.2));
          stageGroup.scale.setScalar(s);
          stageGroup.position.set(targetX, 0.02, 0);
        } else {
          const maxScaleW = (halfW * 0.9) / STAGE_RADIUS;
          const maxScaleH = (halfH * 0.45) / STAGE_RADIUS;
          const s = Math.min(0.76, maxScaleW, maxScaleH);
          const bottomMargin = 0.22;
          const minY = -halfH + camera.position.y + STAGE_RADIUS * s + bottomMargin;
          stageGroup.scale.setScalar(s);
          stageGroup.position.set(0, Math.min(-0.9, minY), 0);
        }
      };
      updateStagePlacement(width, height);
      scene.add(stageGroup);

      // Pivot group for 360° Boxing Gloves rotation
      const glovePivot = new THREE.Group();
      stageGroup.add(glovePivot);

      const leatherBumpMap = createLeatherBumpTexture();
      const gltfLoader = new GLTFLoader();
      let loadedGltfScene = null;

      gltfLoader.load(
        "/models/boxing-gloves.glb",
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          loadedGltfScene = model;

          const collectedMats = [];
          const subdividedGeos = [];

          // Smooth-subdivide each mesh geometry & upgrade materials with leather grain
          model.traverse((child) => {
            if (child.isMesh) {
              if (child.geometry) {
                const oldGeo = child.geometry;
                const smoothGeo = smoothSubdivideGeometry(oldGeo, 2);
                oldGeo.dispose();
                child.geometry = smoothGeo;
                subdividedGeos.push(smoothGeo);
              }

              const materials = Array.isArray(child.material)
                ? child.material
                : [child.material];

              const newMats = materials.map((mat) => {
                if (!mat) return mat;
                const matName = (mat.name || "").toLowerCase();
                const isCuff = matName.includes("lower");

                const pbrMat = new THREE.MeshStandardMaterial({
                  name: mat.name,
                  side: THREE.DoubleSide,
                  bumpMap: leatherBumpMap,
                  bumpScale: isCuff ? 0.012 : 0.018,
                  metalness: isCuff ? 0.46 : 0.14,
                  roughness: isCuff ? 0.28 : 0.34,
                });

                mat.dispose?.();
                collectedMats.push({ mat: pbrMat, isCuff });
                return pbrMat;
              });

              child.material = Array.isArray(child.material) ? newMats : newMats[0];
            }
          });

          // Normalize scale and center at pivot origin
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const targetSize = 2.45;
          const uniformScale = targetSize / maxDim;

          model.scale.multiplyScalar(uniformScale);
          model.position.set(
            -center.x * uniformScale,
            -center.y * uniformScale,
            -center.z * uniformScale
          );

          stateRef.current.gloveMaterials = collectedMats;
          applyColorway(collectedMats, colorway);

          glovePivot.add(model);
          setModelLoaded(true);
        },
        undefined,
        (err) => {
          console.error("Failed to load 3D boxing gloves model:", err);
        }
      );

      // Wrapping Studio Rings (intersecting front & back around the gloves)
      const ringDarkMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0xfca600 : 0x18181b,
        metalness: 0.9,
        roughness: 0.18,
      });

      const ringChromeMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x71717a : 0xc67d00,
        metalness: 0.88,
        roughness: 0.2,
      });

      const orbMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0xfca600 : 0xc67d00,
        metalness: 0.94,
        roughness: 0.12,
      });

      const ring1Geo = new THREE.TorusGeometry(1.78, 0.036, 16, 72);
      const ring1 = new THREE.Mesh(ring1Geo, ringDarkMat);
      ring1.rotation.x = Math.PI * 0.38;
      ring1.rotation.y = Math.PI * 0.22;
      stageGroup.add(ring1);

      const ring2Geo = new THREE.TorusGeometry(1.46, 0.026, 14, 64);
      const ring2 = new THREE.Mesh(ring2Geo, ringChromeMat);
      ring2.rotation.x = -Math.PI * 0.26;
      ring2.rotation.y = -Math.PI * 0.28;
      stageGroup.add(ring2);

      const ring3Geo = new THREE.TorusGeometry(2.05, 0.022, 12, 72);
      const ring3 = new THREE.Mesh(ring3Geo, ringDarkMat);
      ring3.rotation.x = Math.PI * 0.12;
      ring3.rotation.y = Math.PI * 0.44;
      stageGroup.add(ring3);

      // Orbiting Metallic Spheres
      const orbGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const orb1 = new THREE.Mesh(orbGeo, orbMat);
      orb1.position.set(1.78, 0, 0);
      ring1.add(orb1);

      const orb2 = new THREE.Mesh(orbGeo, orbMat);
      orb2.position.set(-1.46, 0, 0);
      ring2.add(orb2);

      const orb3 = new THREE.Mesh(orbGeo, orbMat);
      orb3.position.set(0, -2.05, 0);
      ring3.add(orb3);

      // 3. Subtle Ambient Studio Particles
      const particleCount = 85;
      const pPos = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 14;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 8;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const particleMat = new THREE.PointsMaterial({
        color: isDark ? 0xfca600 : 0x8c5a00,
        size: 0.032,
        transparent: true,
        opacity: isDark ? 0.45 : 0.32,
        sizeAttenuation: true,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      stateRef.current.mats = {
        silkMat,
        ringDarkMat,
        ringChromeMat,
        orbMat,
        particleMat,
        ambientLight,
      };

      // Interactive 360° Drag-to-Rotate Controls
      let lastX = 0;
      let lastY = 0;
      let currentRotY = stateRef.current.targetRotY;
      let currentRotX = stateRef.current.targetRotX;

      const onPointerDown = (e) => {
        stateRef.current.isDragging = true;
        stateRef.current.autoSpin = false;
        lastX = e.clientX;
        lastY = e.clientY;
        onInteract();
      };

      const onPointerMove = (e) => {
        if (!stateRef.current.isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        stateRef.current.targetRotY += dx * 0.012;
        stateRef.current.targetRotX = Math.max(
          -0.42,
          Math.min(0.45, stateRef.current.targetRotX + dy * 0.008)
        );
      };

      const onPointerUp = () => {
        stateRef.current.isDragging = false;
      };

      const domEl = renderer.domElement;
      domEl.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerup", onPointerUp);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / Math.max(h, 1);
        updateStagePlacement(w, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
      window.addEventListener("resize", handleResize);

      const clock = new THREE.Clock();
      let elapsed = 0;
      let isInView = true;

      const renderScene = () => {
        renderer.render(scene, camera);
      };
      stateRef.current.renderOnce = renderScene;

      const animate = () => {
        if (disposed || !isInView || document.hidden) {
          animationFrameId = null;
          return;
        }
        animationFrameId = requestAnimationFrame(animate);

        const dt = Math.min(clock.getDelta(), 0.05);
        elapsed += dt;

        waveUniforms.uTime.value = elapsed;

        if (!stateRef.current.isDragging && stateRef.current.autoSpin) {
          stateRef.current.targetRotY += 0.16 * dt;
        }

        const lerpFactor = 1 - Math.pow(1 - 0.085, dt * 60);
        currentRotY += (stateRef.current.targetRotY - currentRotY) * lerpFactor;
        currentRotX += (stateRef.current.targetRotX - currentRotX) * lerpFactor;

        glovePivot.rotation.y = currentRotY;
        glovePivot.rotation.x = currentRotX;
        glovePivot.position.y = Math.sin(elapsed * 1.15) * 0.055;

        ring1.rotation.z = elapsed * 0.22;
        ring2.rotation.z = -elapsed * 0.18;
        ring3.rotation.z = elapsed * 0.14;

        particles.rotation.y = elapsed * 0.015;

        renderScene();
      };

      const startLoop = () => {
        if (!disposed && isInView && !document.hidden && animationFrameId === null) {
          clock.getDelta();
          animate();
        }
      };

      const stopLoop = () => {
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      };

      const observer = new IntersectionObserver(
        ([entry]) => {
          isInView = Boolean(entry?.isIntersecting);
          if (isInView) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      observer.observe(container);

      const onVisibilityChange = () => {
        if (document.hidden) stopLoop();
        else startLoop();
      };
      document.addEventListener("visibilitychange", onVisibilityChange);

      startLoop();

      return () => {
        disposed = true;
        stopLoop();
        observer.disconnect();
        resizeObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibilityChange);
        domEl.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("resize", handleResize);
        stateRef.current.mats = null;
        stateRef.current.gloveMaterials = [];
        stateRef.current.renderOnce = null;
        if (loadedGltfScene) {
          loadedGltfScene.traverse((child) => {
            if (child.isMesh) {
              child.geometry?.dispose();
              const mats = Array.isArray(child.material)
                ? child.material
                : [child.material];
              mats.forEach((m) => m?.dispose?.());
            }
          });
        }
        leatherBumpMap.dispose();
        silkGeo.dispose();
        silkMat.dispose();
        ring1Geo.dispose();
        ring2Geo.dispose();
        ring3Geo.dispose();
        orbGeo.dispose();
        ringDarkMat.dispose();
        ringChromeMat.dispose();
        orbMat.dispose();
        particleGeo.dispose();
        particleMat.dispose();
        renderer.dispose();
      };
    } catch (err) {
      console.warn("WebGL fallback triggered:", err);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      title="Drag to rotate boxing gloves 360°"
      className={`absolute inset-0 w-full h-full z-[1] cursor-grab active:cursor-grabbing touch-pan-y transition-opacity duration-700 ${
        modelLoaded ? "opacity-100" : "opacity-80"
      }`}
    />
  );
}

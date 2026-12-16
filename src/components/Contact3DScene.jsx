"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Interactive 360-Degree 3D Global Export Sculpture for the Contact Section.
 * Represents Gearters Sports' Sialkot HQ factory & global boxing gear distribution
 * with a faceted obsidian metallic core, champagne-gold geodesic lattice sphere,
 * interlocking orbital gold rings, and draggable 360-degree rotation.
 */
export default function Contact3DScene() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animationFrameId = null;
    let renderer;
    let disposed = false;

    try {
      const width = container.clientWidth || 420;
      const height = container.clientHeight || 540;

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0, 6.2);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Warm Obsidian & Champagne Gold Studio Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff3d6, 4.2);
      keyLight.position.set(5, 6, 6);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xfca600, 3.2);
      rimLight.position.set(-5, -4, 3);
      scene.add(rimLight);

      const topSpot = new THREE.PointLight(0xffffff, 18, 16);
      topSpot.position.set(0, 4, 3);
      scene.add(topSpot);

      const masterGroup = new THREE.Group();
      scene.add(masterGroup);

      // 1. Faceted Obsidian-Chrome Core
      const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x16171d,
        metalness: 0.94,
        roughness: 0.14,
        flatShading: true,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      masterGroup.add(coreMesh);

      // 2. Burnished Gold Geodesic Globe Lattice
      const globeGeo = new THREE.IcosahedronGeometry(1.38, 2);
      const globeMat = new THREE.MeshBasicMaterial({
        color: 0xfca600,
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      });
      const globeMesh = new THREE.Mesh(globeGeo, globeMat);
      masterGroup.add(globeMesh);

      // 3. Interlocking Brushed Gold & Warm Champagne Orbital Rings
      const ringMatGold = new THREE.MeshStandardMaterial({
        color: 0xfca600,
        metalness: 0.9,
        roughness: 0.16,
      });

      const ringMatChampagne = new THREE.MeshStandardMaterial({
        color: 0xe7d6b5,
        metalness: 0.86,
        roughness: 0.2,
      });

      const ring1Geo = new THREE.TorusGeometry(1.72, 0.026, 14, 72);
      const ring1 = new THREE.Mesh(ring1Geo, ringMatGold);
      ring1.rotation.x = Math.PI * 0.35;
      ring1.rotation.y = Math.PI * 0.15;
      masterGroup.add(ring1);

      const ring2Geo = new THREE.TorusGeometry(1.98, 0.019, 12, 72);
      const ring2 = new THREE.Mesh(ring2Geo, ringMatChampagne);
      ring2.rotation.x = -Math.PI * 0.28;
      ring2.rotation.z = Math.PI * 0.22;
      masterGroup.add(ring2);

      // Orbiting Global Distribution Hub Spheres
      const nodeGeo = new THREE.SphereGeometry(0.068, 14, 14);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0xfca600,
        emissive: 0xc67d00,
        emissiveIntensity: 0.55,
        metalness: 0.82,
        roughness: 0.12,
      });

      const node1 = new THREE.Mesh(nodeGeo, nodeMat);
      node1.position.set(1.72, 0, 0);
      ring1.add(node1);

      const node2 = new THREE.Mesh(nodeGeo, nodeMat);
      node2.position.set(-1.72, 0, 0);
      ring1.add(node2);

      const node3 = new THREE.Mesh(nodeGeo, nodeMat);
      node3.position.set(0, 1.98, 0);
      ring2.add(node3);

      // 4. Subtle Ambient Golden Stardust
      const pCount = 90;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 9;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 5;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        color: 0xfca600,
        size: 0.032,
        transparent: true,
        opacity: 0.45,
      });
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);

      // Interactive Drag Rotation
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;
      let targetRotY = 0;
      let targetRotX = 0.15;
      let currRotY = 0;
      let currRotX = 0.15;

      const domEl = renderer.domElement;

      const onDown = (e) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      };

      const onMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetRotY += dx * 0.012;
        targetRotX = Math.max(-0.8, Math.min(0.8, targetRotX + dy * 0.01));
      };

      const onUp = () => {
        isDragging = false;
      };

      domEl.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || 420;
        const h = container.clientHeight || 540;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const clock = new THREE.Clock();
      let elapsed = 0;
      let isInView = false;

      const animate = () => {
        if (disposed || !isInView || document.hidden) {
          animationFrameId = null;
          return;
        }
        animationFrameId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        elapsed += dt;

        if (!isDragging) {
          targetRotY += 0.21 * dt;
        }

        const lerpFactor = 1 - Math.pow(1 - 0.08, dt * 60);
        currRotY += (targetRotY - currRotY) * lerpFactor;
        currRotX += (targetRotX - currRotX) * lerpFactor;

        masterGroup.rotation.y = currRotY;
        masterGroup.rotation.x = currRotX;
        masterGroup.position.y = Math.sin(elapsed * 1.1) * 0.08;

        coreMesh.rotation.y = -elapsed * 0.25;
        globeMesh.rotation.z = elapsed * 0.08;
        ring1.rotation.z = elapsed * 0.3;
        ring2.rotation.z = -elapsed * 0.22;
        particles.rotation.y = elapsed * 0.02;

        renderer.render(scene, camera);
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

      // Render one initial frame, then animate only while visible in viewport
      renderer.render(scene, camera);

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

      return () => {
        disposed = true;
        stopLoop();
        observer.disconnect();
        document.removeEventListener("visibilitychange", onVisibilityChange);
        domEl.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        resizeObserver.disconnect();
        coreGeo.dispose();
        coreMat.dispose();
        globeGeo.dispose();
        globeMat.dispose();
        ring1Geo.dispose();
        ring2Geo.dispose();
        ringMatGold.dispose();
        ringMatChampagne.dispose();
        nodeGeo.dispose();
        nodeMat.dispose();
        pGeo.dispose();
        pMat.dispose();
        renderer.dispose();
      };
    } catch (err) {
      console.warn("Contact WebGL fallback triggered:", err);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      title="Drag to spin 3D Global Network"
      className="absolute inset-0 w-full h-full z-[1] cursor-grab active:cursor-grabbing touch-pan-y"
    />
  );
}

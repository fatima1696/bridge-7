import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Easing, interpolate } from "remotion";
import { FPS } from "./scriptData";

interface Bridge3DSceneProps {
  frame: number;
  width: number;
  height: number;
}

function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([
    65, 65, 65, 255,
    155, 155, 155, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function createDeckTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b8c4d0";
  ctx.fillRect(0, 0, 256, 512);
  // Subtle panel seams & brushed stripes
  ctx.strokeStyle = "#8a99a8";
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  // Center walkway strips
  ctx.fillStyle = "#9fb0c0";
  ctx.fillRect(28, 0, 200, 512);
  ctx.strokeStyle = "#7a8b9c";
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 512);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

function createWaterTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6f9cb5";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#8cb7cf";
  ctx.lineWidth = 4;
  for (let y = 16; y < 256; y += 32) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin((x / 256) * Math.PI * 4) * 4;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  return tex;
}

function createBuildingTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = "#7a8a99";
  for (let y = 14; y < 240; y += 22) {
    for (let x = 12; x < 114; x += 22) {
      ctx.fillRect(x, y, 12, 13);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createConcreteTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#9aa3ad";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#88919b" : "#aeb7c2";
    ctx.fillRect((i * 37) % 128, (i * 73) % 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function addOutline(mesh: THREE.Mesh, thresholdAngle = 24) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x14181f })
  );
  mesh.add(line);
}

interface Walker {
  group: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  forceArrow: THREE.Mesh;
  baseZ: number;
  baseX: number;
  speed: number;
  phaseOffset: number;
}

export const Bridge3DScene: React.FC<Bridge3DSceneProps> = ({
  frame,
  width,
  height,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sec = frame / FPS;

  const world = useMemo(() => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3efe4);
    scene.fog = new THREE.Fog(0xf3efe4, 52, 130);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 220);

    const gradientMap = createToonGradient();
    const toon = (
      color: number,
      opts: Partial<THREE.MeshToonMaterialParameters> = {}
    ) => new THREE.MeshToonMaterial({ color, gradientMap, ...opts });

    const hemi = new THREE.HemisphereLight(0xfff9ee, 0x6b7c8f, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e5, 1.35);
    sun.position.set(18, 28, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    scene.add(sun);

    // Textured Animated Thames River
    const waterTex = createWaterTexture();
    const riverGeo = new THREE.PlaneGeometry(200, 200);
    riverGeo.rotateX(-Math.PI / 2);
    const river = new THREE.Mesh(riverGeo, toon(0xffffff, { map: waterTex }));
    river.position.y = -4.5;
    river.receiveShadow = true;
    scene.add(river);

    // Embankment wall + trees
    const bank = new THREE.Mesh(
      new THREE.BoxGeometry(140, 2.2, 6),
      toon(0x8c8578)
    );
    bank.position.set(0, -3.5, -36);
    addOutline(bank);
    scene.add(bank);

    // Textured London Skyline & St. Paul's Cathedral
    const skylineGroup = new THREE.Group();
    const bldgPalette = ["#c8bfb0", "#b8aa99", "#c2b6a6", "#a89d90"];
    const bldgSpecs: [number, number, number, number, number, number][] = [
      [-28, 7, 8, 11, -46, 0],
      [-17, 9, 7, 16, -49, 1],
      [-7, 6, 8, 9, -45, 2],
      [8, 10, 8, 17, -51, 3],
      [20, 8, 9, 13, -48, 0],
      [31, 7, 8, 11, -46, 1],
    ];
    for (const [x, w, d, h, z, cIdx] of bldgSpecs) {
      const tex = createBuildingTexture(bldgPalette[cIdx]);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        toon(0xffffff, { map: tex })
      );
      m.position.set(x, -4.5 + h / 2, z);
      addOutline(m);
      skylineGroup.add(m);
    }
    const domeMat = toon(0x9fb0c2);
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.6, 5.8, 20),
      domeMat
    );
    drum.position.set(0, 10.5, -52);
    addOutline(drum);
    skylineGroup.add(drum);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    dome.position.set(0, 13.4, -52);
    addOutline(dome);
    skylineGroup.add(dome);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.7, 3.2, 10),
      toon(0xd4af37)
    );
    spire.position.set(0, 18.2, -52);
    addOutline(spire);
    skylineGroup.add(spire);
    scene.add(skylineGroup);

    // Fixed Concrete Piers with Concrete Texture & Y-Arms
    const concreteTex = createConcreteTexture();
    const pierGroup = new THREE.Group();
    const pierMat = toon(0xffffff, { map: concreteTex });
    const pierZPositions = [-16, 16];
    for (const pz of pierZPositions) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 4.6, 2.0),
        pierMat
      );
      base.position.set(0, -2.5, pz);
      base.castShadow = true;
      base.receiveShadow = true;
      addOutline(base);
      pierGroup.add(base);

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 2.4, 0.65),
          toon(0x64748b)
        );
        arm.position.set(side * 1.45, -0.35, pz);
        arm.rotation.z = side * -0.58;
        addOutline(arm);
        pierGroup.add(arm);
      }
    }
    scene.add(pierGroup);

    // Swaying Bridge Deck Group with Brushed Steel Texture
    const deckGroup = new THREE.Group();
    const deckTex = createDeckTexture();
    const deckMat = toon(0xffffff, {
      map: deckTex,
      transparent: true,
      opacity: 1,
    });
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.34, 68),
      deckMat
    );
    deckMesh.position.y = 0.6;
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    addOutline(deckMesh);
    deckGroup.add(deckMesh);

    const trussMat = toon(0x475569);
    for (let z = -32; z <= 32; z += 2.4) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.4, 0.22),
        trussMat
      );
      rib.position.set(0, 0.24, z);
      addOutline(rib);
      deckGroup.add(rib);
    }

    const railMat = toon(0x334155);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.14, 68),
        railMat
      );
      rail.position.set(side * 2.25, 1.45, 0);
      addOutline(rail);
      deckGroup.add(rail);

      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 68, 8),
        railMat
      );
      cable.rotation.x = Math.PI / 2;
      cable.position.set(side * 2.75, 0.45, 0);
      deckGroup.add(cable);

      for (let z = -30; z <= 30; z += 3.0) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.85, 0.08),
          railMat
        );
        post.position.set(side * 2.25, 1.05, z);
        deckGroup.add(post);
      }
    }

    // Red CLOSED Barrier
    const barrierGroup = new THREE.Group();
    const barrierBar = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.48, 0.25),
      toon(0xff453a)
    );
    barrierBar.position.set(0, 1.85, 12);
    addOutline(barrierBar);
    barrierGroup.add(barrierBar);
    barrierGroup.visible = false;
    deckGroup.add(barrierGroup);

    // Yellow Viscous Hydraulic Dampers (unobstructed diagonal mounts under deck)
    const damperGroup = new THREE.Group();
    const damperPistons: { rod: THREE.Mesh; side: number; baseX: number }[] = [];
    const yellowMat = toon(0xffd60a);
    const silverMat = toon(0xe2e8f0);
    for (const pz of pierZPositions) {
      for (const side of [-1, 1]) {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 2.2, 12),
          yellowMat
        );
        cyl.position.set(side * 1.15, -0.45, pz + 1.1);
        cyl.rotation.z = side * 0.78;
        addOutline(cyl);
        damperGroup.add(cyl);

        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 1.7, 10),
          silverMat
        );
        rod.position.set(side * 1.65, -0.1, pz + 1.1);
        rod.rotation.z = side * 0.78;
        addOutline(rod);
        damperGroup.add(rod);
        damperPistons.push({ rod, side, baseX: side * 1.65 });
      }
    }
    damperGroup.visible = false;
    scene.add(damperGroup);

    // Articulated 3D Pedestrians (head, hair, jacket, swinging arms, thighs+shoes)
    const walkers: Walker[] = [];
    const jacketColors = [0xff9f0a, 0x2563eb, 0x16a34a, 0xdc2626, 0x9333ea, 0x0d9488];
    const hairColors = [0x292524, 0x78350f, 0xd97706, 0x4b5563];
    const walkerCount = 32;
    for (let i = 0; i < walkerCount; i++) {
      const g = new THREE.Group();
      const jColor = jacketColors[i % jacketColors.length];
      const hColor = hairColors[i % hairColors.length];

      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.56, 0.22),
        toon(jColor)
      );
      torso.position.y = 0.96;
      torso.castShadow = true;
      addOutline(torso);
      g.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 12, 12),
        toon(0xfcd5b5)
      );
      head.position.y = 1.4;
      head.castShadow = true;
      addOutline(head);
      g.add(head);

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        toon(hColor)
      );
      hair.position.y = 1.42;
      g.add(hair);

      const makeArm = (xOffset: number) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 1.2, 0);
        const armMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.48, 0.12),
          toon(jColor)
        );
        armMesh.position.y = -0.22;
        addOutline(armMesh);
        pivot.add(armMesh);
        g.add(pivot);
        return pivot;
      };
      const leftArm = makeArm(-0.27);
      const rightArm = makeArm(0.27);

      const makeLeg = (xOffset: number) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.68, 0);
        const legMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.54, 0.15),
          toon(0x1e293b)
        );
        legMesh.position.y = -0.27;
        addOutline(legMesh);
        pivot.add(legMesh);

        const shoe = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 0.1, 0.24),
          toon(0xf8fafc)
        );
        shoe.position.set(0, -0.56, 0.04);
        addOutline(shoe);
        pivot.add(shoe);
        g.add(pivot);
        return pivot;
      };
      const leftHip = makeLeg(-0.11);
      const rightHip = makeLeg(0.11);

      // Lateral footstep force arrow on deck under walker
      const forceArrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.36, 4),
        toon(0xff9f0a)
      );
      forceArrow.position.set(0, 0.06, 0);
      forceArrow.rotation.z = Math.PI / 2;
      forceArrow.visible = false;
      g.add(forceArrow);

      // Cleanly staggered rows so people never clip
      const lane = i % 4;
      const row = Math.floor(i / 4);
      const baseX = (lane - 1.5) * 0.95 + (row % 2 === 0 ? 0.12 : -0.12);
      const baseZ = -26 + row * 6.5;
      g.position.set(baseX, 0.78, baseZ);
      deckGroup.add(g);

      walkers.push({
        group: g,
        leftHip,
        rightHip,
        leftArm,
        rightArm,
        forceArrow,
        baseZ,
        baseX,
        speed: 1.55 + (i % 2) * 0.15,
        phaseOffset: (i * 1.9) % (Math.PI * 2),
      });
    }

    scene.add(deckGroup);

    return {
      scene,
      camera,
      waterTex,
      deckGroup,
      deckMat,
      barrierGroup,
      damperGroup,
      damperPistons,
      walkers,
    };
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [width, height]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const {
      scene,
      camera,
      waterTex,
      deckGroup,
      deckMat,
      barrierGroup,
      damperGroup,
      damperPistons,
      walkers,
    } = world;

    // Animated Thames water flow
    waterTex.offset.y = sec * 0.08;
    waterTex.offset.x = Math.sin(sec * 0.4) * 0.03;

    // Lateral sway (~1 Hz resonance)
    let swayAmp = 0;
    if (sec >= 15 && sec < 26) swayAmp = 0.14;
    else if (sec >= 26 && sec < 36) swayAmp = 0.3;
    else if (sec >= 36 && sec < 47) swayAmp = 0.46;
    else if (sec >= 55 && sec < 67) swayAmp = 0.24;
    else if (sec >= 67 && sec < 76) {
      swayAmp = interpolate(sec, [69, 74], [0.02, 0.36], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    const swayOffset = Math.sin(sec * Math.PI * 2 * 1.0) * swayAmp;
    deckGroup.position.x = swayOffset;

    const isCutaway = sec >= 47.3 && sec < 76.2;
    deckMat.opacity = isCutaway ? 0.35 : 1.0;
    barrierGroup.visible = sec >= 47.3 && sec < 55.3;
    damperGroup.visible = sec >= 76.2;

    if (damperGroup.visible) {
      const comp = Math.sin(sec * Math.PI * 2 * 1.4) * 0.22;
      for (const p of damperPistons) {
        p.rod.position.x = p.baseX + p.side * comp * 0.55;
      }
    }

    const syncLock = interpolate(sec, [26, 36], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const wideStance = interpolate(
      sec,
      [15, 36, 76, 88],
      [0.11, 0.25, 0.25, 0.11],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const visibleWalkers =
      sec >= 67 && sec < 76
        ? Math.round(
            interpolate(sec, [67.5, 74], [4, walkers.length], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          )
        : sec >= 47.3 && sec < 55.3
        ? 0
        : walkers.length;

    const syncedPhase = sec * Math.PI * 2 * 1.0;
    const showForceArrows = sec >= 16 && sec < 47;

    walkers.forEach((w, idx) => {
      w.group.visible = idx < visibleWalkers;
      if (!w.group.visible) return;

      const zLoop = ((w.baseZ + sec * w.speed + 32) % 64) - 32;
      w.group.position.z = zLoop;

      const phase =
        (sec * 5.6 + w.phaseOffset) * (1 - syncLock) + syncedPhase * syncLock;
      const stride = Math.sin(phase) * 0.58;
      w.leftHip.rotation.x = stride;
      w.rightHip.rotation.x = -stride;
      w.leftArm.rotation.x = -stride * 0.85;
      w.rightArm.rotation.x = stride * 0.85;
      w.leftHip.position.x = -wideStance;
      w.rightHip.position.x = wideStance;

      w.group.rotation.z =
        sec >= 26 && sec < 47 ? Math.sin(syncedPhase) * 0.15 : 0;

      w.forceArrow.visible = showForceArrows;
      if (showForceArrows) {
        const pushDir =
          syncLock > 0.5
            ? Math.sin(syncedPhase) >= 0
              ? -1
              : 1
            : idx % 2 === 0
            ? 1
            : -1;
        w.forceArrow.rotation.z = pushDir * (Math.PI / 2);
      }
    });

    // Dynamic 3D Camera + FOV Zoom-Ins / Zoom-Outs across all 11 beats
    const ease = {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp" as const,
      extrapolateRight: "clamp" as const,
    };

    camera.fov = interpolate(
      sec,
      [0, 5, 15, 26, 36, 47, 55, 67, 76, 88, 97, 105],
      [48, 36, 42, 28, 44, 34, 42, 40, 32, 30, 44, 48],
      ease
    );
    camera.updateProjectionMatrix();

    // Note: At 76s-88s (Dampers), camera sits cleanly OUTSIDE the pier looking diagonally under the truss!
    camera.position.set(
      interpolate(
        sec,
        [0, 5, 15, 26, 36, 47, 55, 67, 76, 88, 97, 105],
        [10.5, 6.2, 2.5, 1.6, 0.4, 7.2, 6.4, 8.8, 6.8, 5.4, 9.5, 12.0],
        ease
      ),
      interpolate(
        sec,
        [0, 5, 15, 26, 36, 47, 55, 67, 76, 88, 97, 105],
        [6.8, 4.2, 1.6, 1.3, 9.2, 4.4, 5.8, 4.8, -1.6, -1.1, 5.8, 7.0],
        ease
      ),
      interpolate(
        sec,
        [0, 5, 15, 26, 36, 47, 55, 67, 76, 88, 97, 105],
        [29, 20, 10, 6.2, 12, 22, 18, 22, 11.8, 12.6, 24, 31],
        ease
      )
    );

    camera.lookAt(
      swayOffset * 0.4,
      interpolate(
        sec,
        [0, 15, 36, 47, 76, 88, 97, 105],
        [0.8, 0.9, 0.8, 1.0, -0.3, -0.3, 1.0, 0.8],
        ease
      ),
      interpolate(
        sec,
        [0, 15, 36, 47, 76, 88, 97, 105],
        [0, 2, 0, 4, 16.8, 16.8, 2, 0],
        ease
      )
    );

    renderer.render(scene, camera);
  }, [frame, sec, world]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width, height, display: "block" }}
    />
  );
};

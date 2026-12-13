import * as T from "three";

type Rig = {
  // Successive joint pivots in the original mesh's local coordinates.
  pivots: [number, number, number][];
  // Fractional bone index blends adjacent links, zero anchors the body.
  influence: (x: number, y: number, z: number) => number;
  pose: (bones: T.Bone[], t: number) => void;
};
const { sin, cos } = Math;
const ramp = T.MathUtils.smoothstep;
const rigs: Record<string, Rig> = {
  oryx: {
    pivots: [[0.24, 0.1, 0.1]],
    influence: (x, y) => ramp(x + y * 0.46, 0.21, 0.36) * ramp(y, -0.13, 0.03),
    pose: ([head], t) => {
      head.rotation.set(
        0.025 * sin(t),
        0.1 * sin(1.24 * t),
        0.05 * sin(1.6 * t),
      );
    },
  },
  "white-rhino": {
    pivots: [[-0.13, 0.09, 0.12]],
    influence: (x, y, z) =>
      ramp(-x + 0.36 * z, 0.15, 0.32) * ramp(y, -0.1, 0.045),
    pose: ([head], t) => {
      head.rotation.set(
        0.04 * sin(1.3 * t),
        0.11 * sin(0.8 * t),
        0.055 * sin(1.3 * t),
      );
    },
  },
  "emperor-penguin": {
    pivots: [[0.015, 0.345, 0]],
    influence: (_, y) => ramp(y, 0.29, 0.405),
    pose: ([head], t) => {
      const glance = 0.22 * sin(0.95 * t) + 0.06 * sin(2.3 * t);
      const nod = 0.09 * Math.max(0, sin(1.8 * t)) ** 4;
      head.rotation.set(0.025 * sin(t), glance, 0.045 * sin(1.2 * t) - nod);
    },
  },
  "giant-panda": {
    pivots: [[0, 0.49, 0.01]],
    influence: (_, y, z) => ramp(y + 0.09 * z, 0.4, 0.56),
    pose: ([head], t) => {
      const glance = sin(0.92 * t) * (0.65 + 0.35 * cos(1.6 * t));
      head.rotation.set(
        0.09 * sin(1.8 * t) + 0.04 * sin(3.6 * t),
        0.38 * glance,
        0.12 * sin(1.15 * t),
      );
    },
  },
  toucan: {
    pivots: [[-0.12, 0.54, 0]],
    influence: (x, y) => ramp(y - 0.28 * (x + 0.12), 0.46, 0.62),
    pose: ([head], t) => {
      const look = Math.tanh(2.4 * sin(1.9 * t));
      head.rotation.set(
        0.16 * sin(2 * t),
        0.32 * look,
        0.09 * sin(2.4 * t) + 0.13 * Math.pow(Math.max(0, sin(2.9 * t)), 6),
      );
    },
  },
  hippopotamus: {
    pivots: [[0.26, 0.41, 0]],
    influence: (x, y) => ramp(x, 0.15, 0.37) * ramp(y, 0.16, 0.31),
    pose: ([head], t) => {
      head.rotation.set(
        0.035 * sin(1.7 * t),
        0.13 * sin(1.1 * t),
        0.04 + 0.115 * sin(1.45 * t) + 0.025 * sin(2.9 * t),
      );
    },
  },
  "asian-elephant": {
    pivots: [
      [0, 0.34, 0.47],
      [0, 0.235, 0.47],
      [0, 0.14, 0.45],
    ],
    influence: (x, y, z) => {
      // Keep the tusks and front legs outside the trunk chain.
      if (z < 0.28 || y > 0.42) return 0;
      const trunk = ramp(z, 0.28, 0.41) * (1 - ramp(Math.abs(x), 0.049, 0.085));
      return (
        trunk *
        (1 -
          ramp(y, 0.27, 0.42) +
          1 -
          ramp(y, 0.17, 0.27) +
          1 -
          ramp(y, 0.07, 0.17))
      );
    },
    pose: (bones, t) =>
      bones.forEach((bone, i) => {
        const phase = 1.65 * t - i * 0.65;
        bone.rotation.set(
          -0.11 * (1 + sin(phase)),
          0,
          (0.21 - 0.03 * i) * sin(phase + 0.5),
        );
      }),
  },
  "whale-shark": {
    pivots: [
      [0, 0.14, 0.14],
      [0, 0.14, -0.08],
      [0, 0.14, -0.27],
      [0, 0.14, -0.44],
      [0, 0.14, -0.59],
    ],
    influence: (_, __, z) => T.MathUtils.clamp((0.25 - z) * 5.2, 0, 5),
    pose: (bones, t) =>
      bones.forEach((bone, i) => {
        const wave = 2.85 * t - i * 0.96;
        bone.rotation.y = (0.065 + 0.046 * i) * sin(wave);
      }),
  },
};

// Generated meshes are centered in their own coordinate system. Keep the
// contact point fixed on land and allow free movement in the water.
const swimmers = new Set([
  "african-manatee",
  "beluga-whale",
  "pacific-white-sided-dolphin",
  "indo-pacific-bottlenose-dolphin",
  "green-sea-turtle",
  "alligator-gar",
  "arapaima",
  "scalloped-hammerhead",
  "reef-manta-ray",
  "moon-jelly",
  "chinese-sturgeon",
  "ray",
]);

function idleMotion(key: string, mesh: T.Mesh) {
  const bounds = new T.Box3().setFromObject(mesh);
  const foot = bounds.min.y;
  const height = bounds.max.y - foot;
  const swimming = swimmers.has(key);
  return {
    update(t: number) {
      if (swimming) {
        mesh.position.y = 0.035 * sin(1.45 * t);
        mesh.rotation.y = 0.07 * sin(1.15 * t);
        mesh.rotation.z = 0.045 * sin(1.45 * t + 0.8);
      } else {
        const breath = sin(1.9 * t) * 0.009;
        mesh.scale.y = 1 + breath;
        mesh.position.y = -foot * breath;
        mesh.rotation.y = 0.023 * sin(0.95 * t);
        mesh.scale.z = 1 + breath * Math.min(1, height);
      }
    },
    dispose() {},
  };
}

function embeddedMotion(scene: T.Group, clips: T.AnimationClip[]) {
  const mixer = new T.AnimationMixer(scene);
  const idle = mixer.clipAction(
    clips.find((c) => c.name === "Idle") ?? clips[0],
  );
  const walkClip = clips.find((c) => c.name === "Walk");
  const walk = walkClip && mixer.clipAction(walkClip);
  idle.play();
  let last = 0;
  let walking = false;
  let blend = 0;
  return {
    setWalking:
      walk &&
      ((enabled: boolean) => {
        walking = enabled;
        if (enabled && !walk.isRunning())
          walk.reset().setEffectiveWeight(0).play();
      }),
    update(t: number) {
      const dt = t - last;
      last = t;
      if (walk) {
        blend = T.MathUtils.clamp(blend + (walking ? dt : -dt) / 0.3, 0, 1);
        idle.setEffectiveWeight(1 - blend);
        walk.setEffectiveWeight(blend);
        if (!walking && !blend && walk.isRunning()) walk.stop();
      }
      mixer.update(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      const skeletons = new Set<T.Skeleton>();
      scene.traverse((o) => {
        if (o instanceof T.SkinnedMesh) skeletons.add(o.skeleton);
      });
      skeletons.forEach((s) => s.dispose());
    },
  };
}

type Motion = {
  update(t: number): void;
  dispose(): void;
  setWalking?(enabled: boolean): void;
};

export function bindMotion(
  key: string,
  scene: T.Group,
  clips: T.AnimationClip[],
): Motion | undefined {
  if (clips.length) return embeddedMotion(scene, clips);
  const rig = rigs[key];
  const mesh = scene.children[0];
  if (!(mesh instanceof T.Mesh) || mesh instanceof T.SkinnedMesh) return;
  if (!rig) return idleMotion(key, mesh);
  const geometry = mesh.geometry as T.BufferGeometry;
  const p = geometry.getAttribute("position");
  const indices = new Uint16Array(p.count * 4);
  const weights = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const v = rig.influence(p.getX(i), p.getY(i), p.getZ(i));
    const a = Math.floor(v);
    indices[4 * i] = a;
    indices[4 * i + 1] = Math.min(a + 1, rig.pivots.length);
    weights[4 * i] = 1 - (v - a);
    weights[4 * i + 1] = v - a;
  }
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(geometry, mesh.material);
  const root = new T.Bone();
  skin.add(root);
  const bones = [root];
  const previous = new T.Vector3();
  for (const point of rig.pivots) {
    const bone = new T.Bone();
    bone.position.set(...point).sub(previous);
    previous.set(...point);
    bones[bones.length - 1].add(bone);
    bones.push(bone);
  }
  skin.bind(new T.Skeleton(bones));
  scene.remove(mesh);
  scene.add(skin);
  const links = bones.slice(1);
  return {
    update(t: number) {
      rig.pose(links, t);
      if (key === "whale-shark") {
        root.rotation.y = 0.055 * sin(2.85 * t + 0.95);
        root.position.y = 0.018 * sin(1.425 * t);
      }
    },
    dispose: () => skin.skeleton.dispose(),
  };
}

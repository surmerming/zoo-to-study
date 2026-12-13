import { bindMotion } from "./motion";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const models = import.meta.glob<string>("./models/*-web.glb", {
  eager: true,
  import: "default",
  query: "?url",
});
const yawDegrees: Record<string, number> = {
  hippopotamus: -30,
  "asian-elephant": -55,
  "giant-panda": 0,
  toucan: 12,
  "whale-shark": 75,
};

const loader = new GLTFLoader();
export async function loadAnimal(key: string) {
  const url = models["./models/" + key + "-web.glb"];
  if (!url) return undefined;
  const { scene, animations } = await loader.loadAsync(url);
  const body = new T.Group();
  const bounds = new T.Box3().setFromObject(scene);
  const dimensions = bounds.getSize(new T.Vector3());
  const motion = bindMotion(key, scene, animations);
  scene.position.sub(bounds.getCenter(new T.Vector3()));
  body.add(scene);
  const group = new T.Group();
  const sun = new T.DirectionalLight(0xfff6e7, 1.55);
  sun.position.set(-3, 5, 4);
  group.add(body, sun, new T.HemisphereLight(0xfffaff, 0xd9e2ef, 2.32));
  return {
    group,
    body,
    dimensions,
    motion,
    initialYaw: T.MathUtils.degToRad(yawDegrees[key] ?? 0),
    dispose() {
      motion?.dispose();
      const textures = new Set<T.Texture>();
      scene.traverse((mesh) => {
        if (!(mesh instanceof T.Mesh)) return;
        mesh.geometry.dispose();
        for (const mat of [mesh.material].flat()) {
          for (const value of Object.values(mat)) {
            if (value instanceof T.Texture) textures.add(value);
          }
          mat.dispose();
        }
      });
      for (const texture of textures) {
        texture.dispose();
        if (texture.image instanceof ImageBitmap) texture.image.close();
      }
    },
  };
}

import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeLaptop } from './laptop';
import { makeClouds } from './clouds';
const smooth = (a, b, x) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function mountSkyfold({ host, world, slot, progress, landscape, onReady, onFailure }) {
  const compact = () => host.clientWidth < 1000;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !compact(),
      powerPreference: 'high-performance',
    });
  } catch {
    onFailure();
    return () => {};
  }
  let shaderFailed = false;
  renderer.debug.onShaderError = () => {
    if (!shaderFailed) {
      shaderFailed = true;
      onFailure();
    }
  };
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.domElement.className = 'skyfold-webgl';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  const css = new CSS3DRenderer();
  css.domElement.className = 'skyfold-dom';
  host.append(css.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xdde4df, 0.018);
  const cssScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.03, 180);
  const room = new RoomEnvironment(),
    pmrem = new THREE.PMREMGenerator(renderer),
    environment = pmrem.fromScene(room, 0.06);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe8f1f5, 0x6d7d70, 1.05));
  const sun = new THREE.DirectionalLight(0xffe6b7, 2.4);
  sun.position.set(-9, 13, 7);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xb9d4dc, 1.6);
  rim.position.set(8, 3, -7);
  scene.add(rim);
  const laptop = makeLaptop(scene);
  const clouds = makeClouds(scene);
  // A relief surface gives the distant terrain genuine camera parallax.
  const terrainGeo = new THREE.PlaneGeometry(90, 50, 160, 90);
  terrainGeo.rotateX(-Math.PI / 2);
  const vertices = terrainGeo.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const ridge = Math.exp(-Math.pow((z + 3) / 15, 2));
    const peak =
      13 * Math.exp(-Math.pow((x - 2) / 9, 2)) +
      9 * Math.exp(-Math.pow((x + 19) / 7, 2)) +
      10 * Math.exp(-Math.pow((x - 22) / 8, 2));
    const crag =
      Math.sin(x * 1.7 + z * 0.8) * Math.sin(z * 1.3 - x * 0.6) * 0.7 +
      Math.sin(x * 3.6 + z * 2.2) * 0.24;
    vertices.setY(i, (peak + crag) * ridge - 8);
  }
  terrainGeo.computeVertexNormals();
  const rockTexture = landscape ? new THREE.Texture(landscape) : null;
  if (rockTexture) {
    rockTexture.colorSpace = THREE.SRGBColorSpace;
    rockTexture.needsUpdate = true;
  }
  const terrainMat = new THREE.MeshStandardMaterial({
    map: rockTexture,
    color: 0x9baaa5,
    roughness: 1,
    metalness: 0.05,
    transparent: true,
    depthWrite: false,
  });
  terrainMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 terrainUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n terrainUV=uv;',
      );
    shader.fragmentShader =
      'varying vec2 terrainUV;\n' +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n diffuseColor.a *= smoothstep(0.,.16,terrainUV.x)*(1.-smoothstep(.84,1.,terrainUV.x))*smoothstep(0.,.16,terrainUV.y)*(1.-smoothstep(.84,1.,terrainUV.y));',
      );
  };
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.set(0, -1, -36);
  scene.add(terrain);
  let announced = false;
  const digital = world.querySelector('.skyfold-digital-intro');
  const placeholder = document.createElement('div');
  placeholder.className = 'skyfold-intro-placeholder';
  const journeyScreens = () =>
    Number.parseFloat(getComputedStyle(digital).getPropertyValue('--journey-screens')) || 1;
  const exitDistance = () => {
    const probe = digital.querySelector('.tunnel-exit-distance');
    return probe ? Number.parseFloat(getComputedStyle(probe).height) || 0 : 0;
  };
  placeholder.style.height = `${host.clientHeight * journeyScreens() + exitDistance()}px`;
  digital.before(placeholder);
  const screenWindow = document.createElement('div');
  screenWindow.className = 'skyfold-screen-window';
  screenWindow.append(digital);
  const screenObject = new CSS3DObject(screenWindow);
  cssScene.add(screenObject);
  const intro = host.parentElement.querySelector('.skyfold-copy');
  const hint = host.parentElement.querySelector('.skyfold-scroll-label');
  const initialPosition = new THREE.Vector3(0, 2.3, 17.8),
    initialTarget = new THREE.Vector3(0, 0, 0),
    finalPosition = new THREE.Vector3(),
    finalTarget = new THREE.Vector3();
  const anchorPosition = new THREE.Vector3(),
    anchorQuaternion = new THREE.Quaternion(),
    offset = new THREE.Vector3();
  const pointer = new THREE.Vector2(),
    pointerSmooth = new THREE.Vector2(),
    cloudPointer = new THREE.Vector3();
  let gustTarget = 0,
    gust = 0;
  const interactionHost = host.parentElement;
  const navigation = document.getElementById('editorial-menu');
  let frameCount = 0,
    frameSeconds = 0;
  let width = 0,
    height = 0,
    pixelRatio = Math.min(devicePixelRatio, 1),
    native = false,
    visible = true,
    disposed = false,
    frame = 0,
    time = 0,
    last = performance.now(),
    samples = 0,
    totalMs = 0,
    slow = 0,
    resizeFrame = 0;
  const attach = () => {
    if (native) {
      screenWindow.append(digital);
      native = false;
      window.dispatchEvent(new Event('skyfold:projection'));
    }
    host.classList.remove('is-native');
    world.dataset.projected = 'true';
    placeholder.style.display = '';
    digital.style.width = `${width}px`;
  };
  const detach = () => {
    if (!native) {
      world.insertBefore(digital, placeholder);
      placeholder.style.display = 'none';
      world.dataset.projected = 'false';
      digital.style.width = '';
      digital.style.height = '';
      native = true;
      world.style.width = '';
      window.dispatchEvent(new Event('skyfold:projection'));
    }
    host.classList.add('is-native');
  };
  const measure = () => {
    if (disposed) return;
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    if (compact()) {
      const distance = 11.7 / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * camera.aspect);
      initialTarget.set(0, distance * 0.115, 0);
      initialPosition.set(0, initialTarget.y + 2.5, distance);
    } else {
      initialTarget.set(0, 0, 0);
      initialPosition.set(0, 2.3, 17.8);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    css.setSize(width, height);
    digital.style.width = native ? '' : `${width}px`;
    placeholder.style.height = `${height * journeyScreens() + exitDistance()}px`;
    slot.style.minHeight = `${world.scrollHeight}px`;
  };
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measure);
  });
  resize.observe(host);
  let worldMeasureFrame = 0;
  const worldSize = new ResizeObserver(() => {
    cancelAnimationFrame(worldMeasureFrame);
    worldMeasureFrame = requestAnimationFrame(() => {
      const next = `${world.scrollHeight}px`;
      if (slot.style.minHeight !== next) slot.style.minHeight = next;
    });
  });
  worldSize.observe(world);
  const pointerMove = (e) => {
    if (e.pointerType !== 'mouse' || navigation?.open) return;
    const x = THREE.MathUtils.clamp((e.clientX / width - 0.5) * 2, -1, 1);
    const y = THREE.MathUtils.clamp((e.clientY / height - 0.5) * 2, -1, 1);
    gustTarget = Math.min(1, gustTarget + Math.hypot(x - pointer.x, y - pointer.y) * 0.7);
    pointer.set(x, y);
  };
  const pointerLeave = () => pointer.set(0, 0);
  interactionHost.addEventListener('pointermove', pointerMove, { passive: true });
  interactionHost.addEventListener('pointerleave', pointerLeave);
  const observed = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      last = performance.now();
      if (!frame) frame = requestAnimationFrame(tick);
    }
  });
  observed.observe(host);
  const pageVisibility = () => {
    if (!document.hidden && !navigation?.open && visible && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', pageVisibility);
  const menuObserver = new MutationObserver(pageVisibility);
  if (navigation) menuObserver.observe(navigation, { attributes: true, attributeFilter: ['open'] });
  const contextLost = (e) => {
    e.preventDefault();
    detach();
    onFailure();
  };
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  measure();
  const announce = () => {
    if (announced || shaderFailed) return;
    announced = true;
    host.classList.add('is-ready');
    onReady();
  };
  function tick(now) {
    frame = 0;
    if (disposed) return;
    const p = progress.current;
    // Deep links and fast section jumps can finish the approach after the
    // hero leaves view. Restore the live page even when we skip rendering.
    if (p >= 0.999) {
      intro.style.opacity = '0';
      hint.style.opacity = '0';
      detach();
      host.dataset.phase = 'inside';
      host.dataset.progress = '1';
      announce();
      return;
    }
    if (!visible || document.hidden || navigation?.open) return;
    const realDt = Math.max(0, (now - last) / 1000);
    const dt = Math.min(realDt, 0.06);
    last = now;
    time += dt;
    frameCount++;
    frameSeconds += realDt;
    if (frameCount >= 45) {
      const fps = frameCount / Math.max(frameSeconds, 0.01);
      host.dataset.fps = fps.toFixed(1);
      if (fps < 45 && pixelRatio > 0.65) {
        pixelRatio = Math.max(0.65, pixelRatio - 0.15);
        renderer.setPixelRatio(pixelRatio);
        host.dataset.resolution = pixelRatio.toFixed(2);
      }
      frameCount = 0;
      frameSeconds = 0;
    }
    const textOpacity = 1 - smooth(0.15, 0.4, p);
    intro.style.opacity = textOpacity;
    hint.style.opacity = 1 - smooth(0.2, 0.5, p);
    attach();
    host.dataset.progress = p.toFixed(3);
    host.dataset.phase =
      p < 0.2 ? 'arrival' : p < 0.45 ? 'awakening' : p < 0.8 ? 'entering' : 'digital';
    const align = smooth(0.2, 0.64, p),
      travel = smooth(0.16, 0.82, p),
      open = smooth(0.62, 0.82, p),
      idle = 1 - smooth(0.1, 0.45, p);
    screenWindow.style.setProperty('--intro-reveal', smooth(0.66, 0.88, p).toFixed(3));
    pointerSmooth.lerp(pointer, Math.min(1, dt * 3));
    gust += (gustTarget - gust) * (1 - Math.exp(-dt * 6));
    gustTarget *= Math.exp(-dt * 4);
    cloudPointer.set(pointerSmooth.x * idle, pointerSmooth.y * idle, gust * idle);
    const portrait = width < 1000;
    screenWindow.dataset.compact = String(portrait);
    if (portrait)
      screenWindow.style.setProperty('--screen-chrome', smooth(0.62, 0.88, p).toFixed(3));
    laptop.group.position.set(portrait ? 0 : 2.3, 0.12 + Math.sin(time * 0.65) * 0.035 * idle, 0);
    laptop.group.rotation.set(
      0.025 * idle + pointerSmooth.y * 0.025 * idle,
      (portrait ? -0.16 : -0.27) * (1 - align) + pointerSmooth.x * 0.045 * idle,
      (portrait ? -0.018 : -0.035) * (1 - align),
    );
    laptop.lid.rotation.x = -0.13 * (1 - align);
    laptop.group.updateMatrixWorld(true);
    laptop.anchor.getWorldPosition(anchorPosition);
    laptop.anchor.getWorldQuaternion(anchorQuaternion);
    const scale = laptop.screenWidth / width;
    const originalHeight = laptop.screenHeight / scale;
    const windowHeight = THREE.MathUtils.lerp(originalHeight, height, open);
    if (screenWindow.style.width !== `${width}px`) screenWindow.style.width = `${width}px`;
    const heightString = `${windowHeight}px`;
    if (screenWindow.style.height !== heightString) screenWindow.style.height = heightString;
    if (digital.style.height !== heightString) digital.style.height = heightString;
    const screenTop =
      width <= 650 ? (height <= 740 ? 92 : 102) : !portrait && height <= 800 ? 95 : 110;
    screenWindow.style.setProperty('--screen-top', `${34 + (screenTop - 34) * open}px`);
    screenWindow.dataset.entering = p > 0.18 ? 'true' : 'false';
    offset
      .set(0, (-(windowHeight - originalHeight) * scale) / 2, 0)
      .applyQuaternion(anchorQuaternion);
    screenObject.position.copy(anchorPosition).add(offset);
    screenObject.quaternion.copy(anchorQuaternion);
    screenObject.scale.setScalar(scale);
    screenObject.updateMatrixWorld();
    finalTarget.copy(screenObject.position);
    const fov = THREE.MathUtils.lerp(36, 32, travel);
    camera.fov = fov;
    const distance =
      laptop.screenWidth / camera.aspect / (2 * Math.tan(THREE.MathUtils.degToRad(32) / 2));
    finalPosition.copy(finalTarget);
    finalPosition.z += distance;
    camera.position.lerpVectors(initialPosition, finalPosition, travel);
    camera.lookAt(offset.copy(initialTarget).lerp(finalTarget, travel));
    camera.updateProjectionMatrix();
    // Stable material programs: the physical bezel passes beyond the viewport.
    // Avoid changing the device's blending/render state partway through entry.
    laptop.group.visible = p < 0.82;
    laptop.surface.visible = p < 0.82;
    laptop.arc.material.opacity = 0.23 * (1 - travel);
    terrain.visible = p < 0.82;
    laptop.arc.visible = p < 0.82;
    terrainMat.opacity = 0.6 * (1 - smooth(0.65, 0.88, p));
    const cloudSteps = portrait ? (p < 0.35 ? 9 : 6) : p < 0.3 ? 14 : p < 0.5 ? 10 : 8;
    clouds.update(time, 1 - smooth(0.3, 0.68, p), cloudSteps, cloudPointer);
    if (frameCount % 15 === 0)
      host.dataset.cloudResponse = `${cloudPointer.x.toFixed(3)},${cloudPointer.y.toFixed(3)},${cloudPointer.z.toFixed(3)}`;
    if (samples % 30 === 0) {
      host.dataset.cloudTime = time.toFixed(2);
      host.dataset.cloudX = clouds.list[0].position.x.toFixed(3);
    }
    screenWindow.inert = p < 0.88;
    const started = performance.now();
    if (p < 0.825) renderer.render(scene, camera);
    else renderer.clear();
    host.dataset.renderMode = p < 0.825 ? 'webgl' : 'dom';
    css.render(cssScene, camera);
    const elapsed = performance.now() - started;
    if (p < 0.9) {
      samples++;
      totalMs += elapsed;
      if (elapsed > 24) slow++;
      if (samples % 90 === 0) {
        host.dataset.meanRenderMs = (totalMs / samples).toFixed(1);
        host.dataset.drawCalls = p < 0.825 ? renderer.info.render.calls : 0;
        if (slow > 20 && pixelRatio > 0.65) {
          pixelRatio = Math.max(0.65, pixelRatio - 0.15);
          renderer.setPixelRatio(pixelRatio);
          slow = 0;
          host.dataset.resolution = pixelRatio.toFixed(2);
        }
      }
    }
    announce();
    frame = requestAnimationFrame(tick);
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, pixelRatio));
  measure();
  frame = requestAnimationFrame(tick);
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(worldMeasureFrame);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(resizeFrame);
    resize.disconnect();
    worldSize.disconnect();
    observed.disconnect();
    menuObserver.disconnect();
    document.removeEventListener('visibilitychange', pageVisibility);
    interactionHost.removeEventListener('pointermove', pointerMove);
    interactionHost.removeEventListener('pointerleave', pointerLeave);
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    detach();
    slot.style.minHeight = '';
    digital.style.width = '';
    digital.style.height = '';
    placeholder.remove();
    delete world.dataset.projected;
    screenObject.removeFromParent();
    css.domElement.remove();
    scene.traverse((object) => {
      object.geometry?.dispose();
      if (object.material) {
        for (const mat of Array.isArray(object.material) ? object.material : [object.material])
          mat.dispose();
      }
    });
    clouds.texture.dispose();
    laptop.keyTexture?.dispose();
    rockTexture?.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    host.classList.remove('is-ready', 'is-native');
    for (const key of Object.keys(host.dataset)) delete host.dataset[key];
    intro.style.opacity = '';
    hint.style.opacity = '';
  };
  dispose.wake = () => {
    const needsHandoff = !native && progress.current >= 0.999;
    if (
      !disposed &&
      !frame &&
      (needsHandoff || (visible && !document.hidden && !navigation?.open))
    ) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  return dispose;
}

// This source is also embedded in index.html for a self-contained page.
// THREE is imported from the bundled r170 ES module by index.html.
(() => {
  'use strict';
  const frame = document.querySelector('.hands-frame');
  const fallback = document.querySelector('.hands-art');
  const canvas = document.getElementById('hands-canvas');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const LOOP = 12;
  const TAU = Math.PI * 2;
  let resolveReady;
  window.__handsReady = new Promise(resolve => { resolveReady = resolve; });

  async function initialize() {
    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, powerPreference: 'low-power'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0xffffff, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-5, 5, 2, -2, .1, 30);
    camera.position.set(0, -.25, 10);
    const loader = new THREE.TextureLoader();
    const texture = await loader.loadAsync(fallback.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const geometry = new THREE.PlaneGeometry(10, 10 * texture.image.height / texture.image.width, 96, 48);
    const rig = new THREE.Group();
    // Preserve the horizontal mirroring requested for this page.
    rig.scale.x = -1;
    scene.add(rig);
    let shaderFailed = false;
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      shaderFailed = true;
      console.error('Hands shader:', gl.getProgramInfoLog(program),
        gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
    };

    function createHand(isUpper) {
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uImage: { value: texture },
          uUpper: { value: isUpper ? 1 : 0 },
          uPhase: { value: 0 },
          uMotion: { value: 1 },
          uOpacity: { value: 1 }
        },
        vertexShader: `
          varying vec2 vImageUv;
          uniform float uUpper;
          uniform float uPhase;
          uniform float uMotion;
          void main() {
            // Reuse the original red/black cutout at its full, unaltered aspect ratio.
            vImageUv = uv;
            vec3 p = position;
            float fingers = uUpper > .5
              ? smoothstep(.23, .50, uv.x)
              : 1.0 - smoothstep(.50, .78, uv.x);
            float phase = uPhase + (uUpper > .5 ? 0.0 : 3.14159265);
            float flex = fingers * fingers * uMotion;
            p.y += flex * (.032 * sin(phase * 2.0 + .4) + .009 * sin(phase * 3.0));
            p.x += flex * .012 * sin(phase * 2.0);
            p.z += flex * .045 * sin(phase);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vImageUv;
          uniform sampler2D uImage;
          uniform float uOpacity;
          uniform float uUpper;
          void main() {
            // The fingertips meet along a short diagonal seam in the original image.
            float seam = .495 + .012 * smoothstep(.47, .51, vImageUv.y);
            vec4 skin = texture2D(uImage, vImageUv);
            float edge = smoothstep(seam - .006, seam + .006, vImageUv.x);
            skin.a *= uUpper > .5 ? 1.0 - edge : edge;
            if (skin.a < .006) discard;
            skin.a *= uOpacity;
            gl_FragColor = skin;
            #include <colorspace_fragment>
          }
        `
      });
      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(geometry, material);
      if (isUpper) {
        pivot.position.set(-5.34, 0, 0);
        mesh.position.set(5, 0, 0);
      } else {
        pivot.position.set(5.34, 0, 0);
        mesh.position.set(-5, 0, .02);
      }
      pivot.add(mesh);
      rig.add(pivot);
      return { pivot, material, mesh };
    }

    const upper = createHand(true);
    const lower = createHand(false);
    // At contact use the same complete supplied image, preserving every fingertip.
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10 * texture.image.height / texture.image.width),
      new THREE.MeshBasicMaterial({
        map: texture, transparent: true, opacity: 0, depthWrite: false, toneMapped: false
      })
    );
    contact.position.set(0, 0, .08);
    contact.renderOrder = 3;
    rig.add(contact);
    let raf = 0;
    let paused = false;
    let lastTime = 0;
    let origin = performance.now();
    let state = { stage:'rest', approach:0, grip:0 };

    function smooth(from, to, value) {
      const p = THREE.MathUtils.clamp((value - from) / (to - from), 0, 1);
      return p * p * (3 - 2 * p);
    }

    function render(seconds = 0) {
      lastTime = ((seconds % LOOP) + LOOP) % LOOP;
      const phase = lastTime / LOOP * TAU;
      // Approach and gently breathe using only the user's supplied hand artwork.
      const t = lastTime;
      const approach = smooth(.8, 3.2, t) * (1 - smooth(5.45, 8.2, t));
      // Keep the pose exchange brief so fingers do not linger as double silhouettes.
      const grip = smooth(3.08, 3.32, t) * (1 - smooth(5.12, 5.36, t));
      const idle = 1 - approach;
      const reach = .025 * Math.sin(phase) * idle;
      upper.pivot.position.x = -5.34 + .34 * approach + reach;
      lower.pivot.position.x = 5.34 - .34 * approach - reach;
      upper.pivot.position.y = .025 * Math.sin(phase * 2) * idle;
      lower.pivot.position.y = -.020 * Math.sin(phase * 2) * idle;
      upper.pivot.rotation.z = .01 * Math.sin(phase) * idle;
      lower.pivot.rotation.z = -.01 * Math.sin(phase) * idle;
      upper.pivot.scale.setScalar(1 + .005 * Math.sin(phase) * idle);
      lower.pivot.scale.setScalar(1 - .005 * Math.sin(phase) * idle);
      upper.material.uniforms.uPhase.value = phase;
      lower.material.uniforms.uPhase.value = phase;
      for (const hand of [upper, lower]) {
        hand.material.uniforms.uMotion.value = idle;
        hand.material.uniforms.uOpacity.value = 1 - grip;
        hand.mesh.visible = grip < .999;
      }

      const hold = THREE.MathUtils.clamp((t - 3.32) / 1.80, 0, 1);
      const squeeze = Math.pow(Math.sin(Math.PI * hold), 2);
      const shake = Math.sin(TAU * hold) * Math.sin(Math.PI * hold);
      contact.visible = grip > .001;
      contact.material.opacity = grip;
      contact.scale.set(1 - .006 * squeeze, 1 + .006 * squeeze, 1);
      contact.position.set(0, .035 * shake, .08);
      contact.rotation.z = .004 * shake;
      state = {
        stage:t < .8 ? 'rest' : t < 3.08 ? 'approach' : t < 3.32 ? 'closing'
          : t < 5.12 ? 'holding' : t < 5.36 ? 'releasing' : t < 8.2 ? 'retreat' : 'rest',
        approach, grip
      };
      renderer.render(scene, camera);
    }

    function resize() {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      camera.top = 5 * height / width;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      render(lastTime);
    }

    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function tick(now) {
      raf = 0;
      if (paused || document.hidden || motionPreference.matches) return;
      render((now - origin) / 1000);
      raf = requestAnimationFrame(tick);
    }
    function start() {
      stop();
      if (paused || document.hidden || motionPreference.matches) return;
      origin = performance.now() - lastTime * 1000;
      raf = requestAnimationFrame(tick);
    }

    window.handsAnimation = {
      pause() { paused = true; stop(); },
      play() { paused = false; start(); },
      render,
      info() {
        return { engine:'Three.js', revision:THREE.REVISION, palette:'red-black', sourceImages:1, layers:3, loopSeconds:LOOP,
          time:lastTime, mirrored:rig.scale.x < 0, shaderReady:!shaderFailed,
          ...state,
          textureSize:[texture.image.width, texture.image.height],
          upperPosition:upper.pivot.position.toArray(), lowerPosition:lower.pivot.position.toArray() };
      }
    };
    window.__render = render;
    window.__pause = window.handsAnimation.pause;
    window.__play = window.handsAnimation.play;
    new ResizeObserver(resize).observe(frame);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    motionPreference.addEventListener('change', () => {
      stop();
      if (motionPreference.matches) render(0);
      else start();
    });
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      stop();
      frame.classList.remove('is-animated');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      resize();
      frame.classList.add('is-animated');
      start();
    });

    resize();
    if (shaderFailed) throw new Error('Hands shader failed to compile');
    frame.classList.add('is-animated');
    resolveReady(true);
    start();
  }

  initialize().catch(error => {
    console.error('Hands animation unavailable; showing the static artwork.', error);
    resolveReady(false);
  });
})();

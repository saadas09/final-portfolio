import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
const vertex = `out vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const fragment = `precision highp float;precision highp sampler3D;
in vec3 vWorld;out vec4 fragColor;uniform sampler3D volume;uniform vec3 center;uniform vec3 extent;uniform float time;uniform float opacity;uniform float steps;uniform vec3 interaction;
float field(vec3 p){vec3 wind=vec3(time*.018,time*.004,-time*.008)+vec3(interaction.xy*.035,interaction.z*.025);
vec3 bound=(p-center)/extent;float border=smoothstep(0.,.32,1.-abs(bound.x))*smoothstep(0.,.32,1.-abs(bound.y))*smoothstep(0.,.32,1.-abs(bound.z));
float a=texture(volume,p*.06+wind).r;float b=texture(volume,p*.19-wind*.7).r;float c=texture(volume,p*.47+wind*.4).r;
vec3 q=bound+vec3(a-.5,b-.5,c-.5)*1.2;q.xy+=vec2(q.y,-q.x)*interaction.z*.09;float shape=1.-dot(q*vec3(.85,1.15,1.),q*vec3(.85,1.15,1.));
float n=a*.58+b*.28+c*.14;return max(0.,shape*.32+(n-.5)*1.7-.015)*2.6*border;}
float shadowDensity(vec3 p){vec3 q=(p-center)/extent;float shape=1.-dot(q*vec3(.85,1.15,1.),q*vec3(.85,1.15,1.));float n=texture(volume,p*.06+vec3(time*.018,time*.004,-time*.008)).r;return max(0.,shape*.32+(n-.5)*1.7-.015)*2.6;}
void main(){vec3 rd=normalize(vWorld-cameraPosition);vec3 lo=center-extent,hi=center+extent;vec3 t0=(lo-cameraPosition)/rd,t1=(hi-cameraPosition)/rd;vec3 a=min(t0,t1),b=max(t0,t1);float entry=max(max(a.x,a.y),a.z),exit=min(min(b.x,b.y),b.z);entry=max(entry,0.);if(exit<=entry)discard;
float stepSize=(exit-entry)/steps;vec3 p=cameraPosition+rd*(entry+stepSize*.5);vec4 sum=vec4(0.);vec3 sun=normalize(vec3(-.6,.8,.35));
for(int i=0;i<20;i++){if(float(i)>=steps)break;float d=field(p);if(d>.01){float shade=shadowDensity(p+sun*.65);float light=clamp(1.-shade*.5,.45,1.);vec3 col=mix(vec3(.67,.75,.77),vec3(1.,.985,.95),light);float alpha=1.-exp(-d*stepSize*1.2);alpha*=opacity;sum.rgb+=(1.-sum.a)*col*alpha;sum.a+=(1.-sum.a)*alpha;if(sum.a>.97)break;}p+=rd*stepSize;}
if(sum.a<.015)discard;fragColor=vec4(sum.rgb/max(sum.a,.001),sum.a);}`;
export function makeClouds(scene) {
  const size = 32,
    data = new Uint8Array(size * size * size);
  const noise = new ImprovedNoise();
  const blend = (a, b, t) => a + (b - a) * t;
  for (let z = 0; z < size; z++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = x / size,
          v = y / size,
          w = z / size;
        const sx = u * u * (3 - 2 * u),
          sy = v * v * (3 - 2 * v),
          sz = w * w * (3 - 2 * w);
        const n = (dx, dy, dz) =>
          noise.noise(
            ((x - dx) * 64) / size / 12,
            ((y - dy) * 64) / size / 12,
            ((z - dz) * 64) / size / 12,
          );
        const a = blend(
          blend(n(0, 0, 0), n(size, 0, 0), sx),
          blend(n(0, size, 0), n(size, size, 0), sx),
          sy,
        );
        const b = blend(
          blend(n(0, 0, size), n(size, 0, size), sx),
          blend(n(0, size, size), n(size, size, size), sx),
          sy,
        );
        data[x + size * (y + size * z)] = Math.round((blend(a, b, sz) * 0.5 + 0.5) * 255);
      }
  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.format = THREE.RedFormat;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  const boxes = [
    [-12, -2, -9, 9, 3.2, 5],
    [9, -4, -4, 10, 3.4, 6],
    [0, -6, 5, 13, 3, 4],
    [14, 4, -18, 7, 3, 5],
    [-14, 4, -18, 8, 3, 5],
  ];
  const list = boxes.map((a, i) => {
    const extent = new THREE.Vector3(a[3], a[4], a[5]);
    const center = new THREE.Vector3(a[0], a[1], a[2]);
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        volume: { value: tex },
        center: { value: center },
        extent: { value: extent },
        time: { value: i * 35 },
        opacity: { value: 1 },
        steps: { value: 20 },
        interaction: { value: new THREE.Vector3() },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(a[3] * 2, a[4] * 2, a[5] * 2), material);
    mesh.position.copy(center);
    mesh.renderOrder = i;
    scene.add(mesh);
    return mesh;
  });
  const origins = list.map((mesh) => mesh.position.clone());
  const depths = [0.8, 0.65, 1.1, 0.25, 0.35];
  const opacities = [0.65, 0.55, 0.8, 0.45, 0.4];
  return {
    list,
    texture: tex,
    update(time, fade, steps = 20, interaction) {
      for (let i = 0; i < list.length; i++) {
        const phase = time * (0.065 + i * 0.009) + i * 1.7;
        const depth = depths[i];
        list[i].position.x = origins[i].x + Math.sin(phase) * 1.1 - (interaction?.x || 0) * depth;
        list[i].position.y =
          origins[i].y + Math.sin(phase * 0.7) * 0.16 - (interaction?.y || 0) * depth * 0.35;
        if (interaction) list[i].material.uniforms.interaction.value.copy(interaction);
        list[i].material.uniforms.center.value.copy(list[i].position);
        list[i].material.uniforms.time.value = time * (0.65 + i * 0.14) + i * 35;
        list[i].visible = fade > 0.02;
        list[i].material.uniforms.opacity.value = fade * opacities[i];
        list[i].material.uniforms.steps.value = steps;
      }
    },
  };
}

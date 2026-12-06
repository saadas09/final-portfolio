import { useEffect, useRef } from 'react';
const vertex =
  'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
const fragment = `precision mediump float;varying vec2 uv;uniform float time;uniform float aspect;uniform vec3 interaction;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float n=0.;float a=.57;for(int i=0;i<4;i++){n+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return n;}
void main(){vec2 p=vec2(uv.x*aspect,uv.y)*3.;p+=vec2(p.y,-p.x)*interaction.z*.025;vec2 wind=vec2(time*.045,time*.009)+interaction.xy*.13;float warp=fbm(p*.65+wind*.5);float n=fbm(p+wind+vec2(warp,-warp));float m=fbm(p*1.8-wind*.7);float bank=exp(-pow((uv.y-.23)/.24,2.))*.8+exp(-pow((uv.y-.65)/.16,2.))*.45;float density=smoothstep(.34,.69,n*.72+m*.28)*bank;vec3 shade=mix(vec3(.68,.76,.77),vec3(.98,.975,.92),clamp(n*1.5,0.,1.));gl_FragColor=vec4(shade,density*.76);}`;
export default function CloudVeil({ active }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    const gl = canvas?.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) {
      canvas.style.display = 'none';
      return;
    }
    const shader = (type, source) => {
      const item = gl.createShader(type);
      gl.shaderSource(item, source);
      gl.compileShader(item);
      return item;
    };
    const vs = shader(gl.VERTEX_SHADER, vertex),
      fs = shader(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const attr = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    const clock = gl.getUniformLocation(program, 'time'),
      ratio = gl.getUniformLocation(program, 'aspect'),
      interaction = gl.getUniformLocation(program, 'interaction');
    const host = canvas.parentElement;
    const navigation = document.getElementById('editorial-menu');
    let pointerX = 0,
      pointerY = 0,
      smoothX = 0,
      smoothY = 0,
      gust = 0,
      gustTarget = 0;
    let bounds;
    let frame = 0,
      visible = true,
      last = 0,
      elapsed = 0,
      previous = 0;
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      bounds = box;
      const scale = Math.min(1, 640 / Math.max(box.width, 1));
      canvas.width = Math.max(1, Math.round(box.width * scale));
      canvas.height = Math.max(1, Math.round(box.height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(ratio, canvas.width / canvas.height);
    };
    const draw = (now) => {
      frame = 0;
      if (!visible || document.hidden || navigation?.open) return;
      if (now - last >= 32) {
        const dt = previous ? Math.min((now - previous) / 1000, 0.08) : 0.032;
        elapsed += dt;
        previous = now;
        last = now;
        gl.uniform1f(clock, elapsed);
        const blend = 1 - Math.exp(-dt * 5);
        smoothX += (pointerX - smoothX) * blend;
        smoothY += (pointerY - smoothY) * blend;
        gust += (gustTarget - gust) * blend;
        gustTarget *= Math.exp(-dt * 4);
        gl.uniform3f(interaction, smoothX, smoothY, gust);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        canvas.dataset.time = elapsed.toFixed(2);
        canvas.dataset.cloudResponse = `${smoothX.toFixed(3)},${smoothY.toFixed(3)},${gust.toFixed(3)}`;
      }
      frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      previous = 0;
      if (visible && !document.hidden && !navigation?.open && !frame)
        frame = requestAnimationFrame(draw);
    };
    const pointerMove = (event) => {
      if (event.pointerType !== 'mouse' || !visible || navigation?.open || !bounds) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
      const y = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2));
      gustTarget = Math.min(1, gustTarget + Math.hypot(x - pointerX, y - pointerY) * 0.7);
      pointerX = x;
      pointerY = y;
    };
    const pointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    host.addEventListener('pointermove', pointerMove, { passive: true });
    host.addEventListener('pointerleave', pointerLeave);
    const menuObserver = new MutationObserver(wake);
    if (navigation)
      menuObserver.observe(navigation, { attributes: true, attributeFilter: ['open'] });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) bounds = canvas.getBoundingClientRect();
      wake();
    });
    observer.observe(canvas);
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    document.addEventListener('visibilitychange', wake);
    resize();
    wake();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      menuObserver.disconnect();
      sizes.disconnect();
      document.removeEventListener('visibilitychange', wake);
      host.removeEventListener('pointermove', pointerMove);
      host.removeEventListener('pointerleave', pointerLeave);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active]);
  return active ? <canvas ref={ref} className="skyfold-cloud-veil" aria-hidden="true" /> : null;
}

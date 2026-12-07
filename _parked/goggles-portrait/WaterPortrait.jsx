import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../shared/smoothScroll.js'
import './WaterPortrait.css'

/**
 * Two paper-cutout faces stacked on one canvas.
 * - Hover: the cursor leaves a puddle of "water" that shows the face under the gear.
 *   The puddle has a hard, wobbling edge that bends the picture like a lens and dries up when you leave.
 * - Double-click or the button: a water morph floods from the click point and swaps the faces.
 *   Once swapped, hovering shows the gear again.
 * Falls back to two stacked images with a crossfade when WebGL2 or motion is off.
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}`

// Trail pass: fades the previous frame, swirls it slightly, and paints the cursor stroke.
const TRAIL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uPrev;
uniform vec2 uA;
uniform vec2 uB;
uniform float uAspect;
uniform float uRadius;
uniform float uStrength;
uniform float uDecay;
uniform float uTime;
${NOISE}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  vec2 q = vec2(vUv.x * uAspect, vUv.y);
  vec2 swirl = vec2(vnoise(q * 5.0 + uTime * 0.6), vnoise(q * 5.0 - uTime * 0.6 + 7.3)) - 0.5;
  float prev = texture(uPrev, vUv + swirl * 0.004).r;
  prev = max(prev - uDecay, 0.0);
  vec2 a = vec2(uA.x * uAspect, uA.y);
  vec2 b = vec2(uB.x * uAspect, uB.y);
  float d = seg(q, a, b);
  float splat = uStrength * (1.0 - smoothstep(uRadius * 0.15, uRadius, d));
  o = vec4(min(prev + splat * 0.4, 1.0), 0.0, 0.0, 1.0);
}`

// Composite pass: picks gear or face per pixel, bends the image along the water edge, adds a rim of light.
const COMP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uGear;
uniform sampler2D uFace;
uniform sampler2D uTrail;
uniform float uAspect;
uniform float uTime;
uniform float uProgress;
uniform vec2 uOrigin;
${NOISE}
float hoverField(vec2 uv) {
  float t = texture(uTrail, uv).r;
  vec2 q = vec2(uv.x * uAspect, uv.y);
  float n = fbm(q * 6.0 + vec2(uTime * 0.45, -uTime * 0.3));
  return t + (n - 0.5) * 0.55 * smoothstep(0.02, 0.5, t);
}
float morphField(vec2 uv) {
  vec2 q = vec2(uv.x * uAspect, uv.y);
  vec2 c = vec2(uOrigin.x * uAspect, uOrigin.y);
  float n = fbm(q * 3.2 + vec2(uTime * 0.25, uTime * 0.18));
  float wave = sin(uProgress * 3.14159);
  // farthest corner from the click, so the flood always covers the whole sticker
  float far = max(max(length(c), length(c - vec2(uAspect, 0.0))),
                  max(length(c - vec2(0.0, 1.0)), length(c - vec2(uAspect, 1.0))));
  return 0.46 + uProgress * (far * 1.1 + 0.15) - length(q - c) * 1.1 + (n - 0.5) * 0.7 * wave;
}
float edge(float f) {
  float aa = fwidth(f) + 0.002;
  return smoothstep(0.5 - aa, 0.5 + aa, f);
}
void main() {
  vec2 uv = vUv;
  vec2 e = vec2(1.5 / 512.0, 0.0);

  float h = hoverField(uv);
  float m = morphField(uv);
  vec2 gh = vec2(hoverField(uv + e.xy) - h, hoverField(uv + e.yx) - h);
  vec2 gm = vec2(morphField(uv + e.xy) - m, morphField(uv + e.yx) - m);

  // lens: strongest right at each water line
  float bandH = exp(-pow((h - 0.5) / 0.09, 2.0));
  float bandM = exp(-pow((m - 0.5) / 0.12, 2.0)) * step(0.001, uProgress) * step(uProgress, 0.999);
  vec2 bend = normalize(gh + 1e-6) * bandH * 0.035 + normalize(gm + 1e-6) * bandM * 0.03;

  // gentle ripple inside the water
  float inH = edge(h);
  vec2 q = vec2(uv.x * uAspect, uv.y);
  vec2 ripple = (vec2(vnoise(q * 14.0 + uTime), vnoise(q * 14.0 - uTime + 3.1)) - 0.5) * 0.006 * inH;

  vec2 uvS = uv - bend + ripple;
  vec4 gear = texture(uGear, uvS);
  vec4 face;
  face.r = texture(uFace, uvS + bend * 0.25).r;
  face.g = texture(uFace, uvS).g;
  face.b = texture(uFace, uvS - bend * 0.25).b;
  face.a = texture(uFace, uvS).a;

  float hm = inH;
  float mm = edge(m);
  float showFace = mix(hm, 1.0 - hm, mm);
  vec4 col = mix(gear, face, showFace);

  // thin bright meniscus on the inside of each line, a soft shadow just outside it
  float rimH = smoothstep(0.08, 0.0, abs(h - 0.53)) * 0.55 - smoothstep(0.06, 0.0, abs(h - 0.45)) * 0.12;
  float rimM = (smoothstep(0.08, 0.0, abs(m - 0.54)) * 0.6 - smoothstep(0.06, 0.0, abs(m - 0.45)) * 0.12)
               * step(0.001, uProgress) * step(uProgress, 0.999);
  col.rgb += vec3(rimH + rimM) * col.a;
  o = vec4(clamp(col.rgb, 0.0, col.a), col.a);
}`

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s)
    gl.deleteShader(s)
    throw new Error(log)
  }
  return s
}

function program(gl, frag) {
  const p = gl.createProgram()
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag))
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
  const u = {}
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name
    u[name] = gl.getUniformLocation(p, name)
  }
  return { p, u }
}

function makeTarget(gl, w, h) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.clearColor(0, 0, 0, 1)
  gl.clear(gl.COLOR_BUFFER_BIT)
  return { tex, fb }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export default function WaterPortrait({ gearImage, faceImage, alt, width = 1100, height = 1674 }) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const [revealed, setRevealed] = useState(false)
  const [glReady, setGlReady] = useState(false)
  const revealedRef = useRef(false)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const canvas = canvasRef.current
    const gl = canvas?.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
    if (!gl) return

    let disposed = false
    let raf = 0
    let visible = true
    const aspect = width / height
    const state = {
      pointer: { x: 0.5, y: 0.5 },
      last: { x: 0.5, y: 0.5 },
      inside: false,
      strength: 0,
      progress: { value: 0 },
      origin: { x: 0.5, y: 0.45 },
      start: performance.now(),
      prevTime: performance.now(),
    }

    let trail, comp
    try {
      trail = program(gl, TRAIL_FRAG)
      comp = program(gl, COMP_FRAG)
    } catch (err) {
      console.warn('WaterPortrait: falling back to images', err)
      return
    }

    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const TW = 256
    const TH = Math.round(TW / aspect)
    let ping = makeTarget(gl, TW, TH)
    let pong = makeTarget(gl, TW, TH)

    const textures = {}
    const upload = (img) => {
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return tex
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }

    const frame = (now) => {
      raf = 0
      if (disposed) return
      const dt = Math.min((now - state.prevTime) / 16.667, 3)
      state.prevTime = now
      const t = (now - state.start) / 1000

      // ease the brush in and out so entering/leaving feels like water, not a switch
      const target = state.inside ? 1 : 0
      state.strength += (target - state.strength) * Math.min(1, 0.25 * dt)

      // 1) trail
      gl.bindFramebuffer(gl.FRAMEBUFFER, pong.fb)
      gl.viewport(0, 0, TW, TH)
      gl.disable(gl.BLEND)
      gl.useProgram(trail.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, ping.tex)
      gl.uniform1i(trail.u.uPrev, 0)
      gl.uniform2f(trail.u.uA, state.last.x, state.last.y)
      gl.uniform2f(trail.u.uB, state.pointer.x, state.pointer.y)
      gl.uniform1f(trail.u.uAspect, aspect)
      const speed = Math.hypot(state.pointer.x - state.last.x, state.pointer.y - state.last.y)
      gl.uniform1f(trail.u.uRadius, 0.16 + Math.min(speed * 1.2, 0.06))
      gl.uniform1f(trail.u.uStrength, state.strength * Math.min(dt, 1.5))
      gl.uniform1f(trail.u.uDecay, 0.011 * dt)
      gl.uniform1f(trail.u.uTime, t)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      ;[ping, pong] = [pong, ping]
      state.last.x = state.pointer.x
      state.last.y = state.pointer.y

      // 2) composite
      resize()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(comp.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, textures.gear)
      gl.uniform1i(comp.u.uGear, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, textures.face)
      gl.uniform1i(comp.u.uFace, 1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, ping.tex)
      gl.uniform1i(comp.u.uTrail, 2)
      gl.uniform1f(comp.u.uAspect, aspect)
      gl.uniform1f(comp.u.uTime, t)
      gl.uniform1f(comp.u.uProgress, state.progress.value)
      gl.uniform2f(comp.u.uOrigin, state.origin.x, state.origin.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      if (visible) raf = requestAnimationFrame(frame)
    }

    const kick = () => {
      if (!raf && visible && !disposed && textures.gear) raf = requestAnimationFrame(frame)
    }

    Promise.all([loadImage(gearImage), loadImage(faceImage)])
      .then(([g, f]) => {
        if (disposed) return
        textures.gear = upload(g)
        textures.face = upload(f)
        setGlReady(true)
        kick()
      })
      .catch((err) => console.warn('WaterPortrait: image load failed', err))

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) {
        state.prevTime = performance.now()
        kick()
      }
    })
    io.observe(canvas)

    const toUv = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height }
    }

    engineRef.current = {
      move(e) {
        const p = toUv(e)
        if (!state.inside) {
          state.last.x = p.x
          state.last.y = p.y
        }
        state.pointer.x = p.x
        state.pointer.y = p.y
        state.inside = true
      },
      leave() {
        state.inside = false
      },
      morph(toFace, e) {
        if (e) {
          const p = toUv(e)
          state.origin.x = p.x
          state.origin.y = p.y
        } else {
          state.origin.x = 0.5
          state.origin.y = 0.5
        }
        gsap.to(state.progress, {
          value: toFace ? 1 : 0,
          duration: 1.7,
          ease: 'power2.inOut',
          overwrite: true,
        })
      },
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      gsap.killTweensOf(state.progress)
      engineRef.current = null
      const lose = gl.getExtension('WEBGL_lose_context')
      lose?.loseContext()
    }
  }, [gearImage, faceImage, width, height])

  const toggle = (e) => {
    const next = !revealedRef.current
    revealedRef.current = next
    setRevealed(next)
    engineRef.current?.morph(next, e)
    if (!prefersReducedMotion() && rootRef.current) {
      gsap.fromTo(
        rootRef.current.querySelector('.wportrait__sticker'),
        { rotate: -3, scale: 1 },
        {
          keyframes: [
            { rotate: next ? 2 : -6, scale: 1.04, duration: 0.35, ease: 'power2.out' },
            { rotate: -3, scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)' },
          ],
          overwrite: true,
        }
      )
    }
  }

  return (
    <div
      ref={rootRef}
      className={`wportrait${glReady ? ' is-gl' : ''}${revealed ? ' is-revealed' : ''}`}
      style={{ '--ratio': `${width} / ${height}` }}
    >
      <div
        className="wportrait__sticker"
        role="img"
        aria-label={`${alt} ${revealed ? 'Showing the face without gear.' : 'Showing the full ski gear.'}`}
        onPointerMove={(e) => engineRef.current?.move(e)}
        onPointerLeave={() => engineRef.current?.leave()}
        onPointerCancel={() => engineRef.current?.leave()}
        onDoubleClick={toggle}
      >
        <img className="wportrait__img wportrait__img--face" src={faceImage} alt="" draggable="false" />
        <img className="wportrait__img wportrait__img--gear" src={gearImage} alt="" draggable="false" />
        <canvas ref={canvasRef} className="wportrait__canvas" aria-hidden="true" />
      </div>

      <button
        type="button"
        className="btn btn--sm wportrait__btn"
        aria-pressed={revealed}
        onClick={() => toggle()}
      >
        <span className="wportrait__btn-dot" aria-hidden="true" />
        <span>{revealed ? 'Put gear back on' : 'Take off the gear'}</span>
        <span className="wportrait__btn-arrow" aria-hidden="true">↵</span>
      </button>
    </div>
  )
}

"use client";

import {
  Camera,
  Mesh,
  Plane,
  Program,
  Renderer,
  Texture,
  Transform,
} from "ogl";
import { useEffect, useRef } from "react";

import "./circular-gallery.css";

const DEFAULT_FONT = "bold 30px Figtree";
const DEFAULT_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Figtree:wght@400;700&display=swap";

/**
 * @typedef {Object} GalleryProjectCard
 * @property {string} index
 * @property {string} title
 * @property {string} type
 * @property {string} copy
 * @property {string[]} stack
 * @property {string} [accent]
 * @property {string} [glow]
 */

/**
 * @typedef {Object} GalleryItem
 * @property {string} text
 * @property {string} [image]
 * @property {string} [link]
 * @property {GalleryProjectCard} [card]
 */

function debounce(func, wait) {
  let timeout;
  return function debounced(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function autoBind(instance) {
  const proto = Object.getPrototypeOf(instance);
  Object.getOwnPropertyNames(proto).forEach((key) => {
    if (key !== "constructor" && typeof instance[key] === "function") {
      instance[key] = instance[key].bind(instance);
    }
  });
}

function deriveFontFamilyFromUrl(url) {
  const fileName = (url.split("/").pop() || "custom-font").split("?")[0];
  const base = fileName.replace(/\.(woff2?|ttf|otf|eot)$/i, "");
  return (
    base.replace(/[^a-zA-Z0-9-_ ]/g, "").trim() || "CircularGalleryFont"
  );
}

async function loadFontFromStylesheet(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch font stylesheet (${response.status})`);
  }

  const cssText = await response.text();
  const faceBlocks = cssText.match(/@font-face\s*{[^}]*}/g) || [];
  let family = null;
  const fontFaces = [];

  for (const block of faceBlocks) {
    const familyMatch = block.match(/font-family:\s*['"]?([^;'"]+)['"]?/);
    const urlMatch = block.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/);
    if (!familyMatch || !urlMatch) continue;

    family = familyMatch[1].trim();
    const descriptors = {};
    const weightMatch = block.match(/font-weight:\s*([^;]+);/);
    const styleMatch = block.match(/font-style:\s*([^;]+);/);
    const rangeMatch = block.match(/unicode-range:\s*([^;]+);/);
    if (weightMatch) descriptors.weight = weightMatch[1].trim();
    if (styleMatch) descriptors.style = styleMatch[1].trim();
    if (rangeMatch) descriptors.unicodeRange = rangeMatch[1].trim();
    fontFaces.push(
      new FontFace(family, `url(${urlMatch[1]})`, descriptors),
    );
  }

  if (!family) {
    throw new Error("No @font-face rule found in the stylesheet");
  }

  await Promise.allSettled(
    fontFaces.map(async (face) => {
      await face.load();
      document.fonts.add(face);
    }),
  );
  return family;
}

async function loadFontFromFile(url) {
  const family = deriveFontFamilyFromUrl(url);
  const fontFace = new FontFace(family, `url(${url})`);
  await fontFace.load();
  document.fonts.add(fontFace);
  return family;
}

async function loadCustomFont(fontUrl) {
  const isStylesheet =
    fontUrl.includes("fonts.googleapis.com") || /\.css(\?.*)?$/i.test(fontUrl);
  return isStylesheet
    ? loadFontFromStylesheet(fontUrl)
    : loadFontFromFile(fontUrl);
}

async function resolveFont(font, fontUrl) {
  const effectiveUrl =
    fontUrl || (font === DEFAULT_FONT ? DEFAULT_FONT_URL : null);
  if (!effectiveUrl) {
    try {
      await document.fonts.load(font);
      await document.fonts.ready;
    } catch {
      // Canvas will use the closest available fallback.
    }
    return font;
  }

  try {
    const family = await loadCustomFont(effectiveUrl);
    const sizeMatch = font.match(/^\s*(.*?\d+px)/);
    const prefix = sizeMatch ? sizeMatch[1].trim() : "bold 30px";
    const resolved = `${prefix} "${family}"`;
    try {
      await document.fonts.load(resolved);
    } catch {
      // The loaded face can still be used by the canvas.
    }
    return resolved;
  } catch (error) {
    console.error("CircularGallery: unable to load font", error);
    return font;
  }
}

function getFontSize(font) {
  const match = font.match(/(\d+)px/);
  return match ? Number.parseInt(match[1], 10) : 30;
}

function createTextTexture(
  gl,
  text,
  font = "bold 30px monospace",
  color = "black",
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = font;
  const metrics = context.measureText(text);
  const textWidth = Math.ceil(metrics.width);
  const textHeight = Math.ceil(getFontSize(font) * 1.2);
  canvas.width = textWidth + 20;
  canvas.height = textHeight + 20;
  context.font = font;
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new Texture(gl, { generateMipmaps: false });
  texture.image = canvas;
  return { texture, width: canvas.width, height: canvas.height };
}

function roundedRectPath(context, x, y, width, height, radius) {
  const clampedRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + clampedRadius, y);
  context.lineTo(x + width - clampedRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + clampedRadius);
  context.lineTo(x + width, y + height - clampedRadius);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - clampedRadius,
    y + height,
  );
  context.lineTo(x + clampedRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - clampedRadius);
  context.lineTo(x, y + clampedRadius);
  context.quadraticCurveTo(x, y, x + clampedRadius, y);
  context.closePath();
}

function getFontFamily(font) {
  return font.replace(/^\s*.*?\d+px\s*/, "").trim() || "sans-serif";
}

function fitFontSize(context, text, maxWidth, startSize, minSize, family) {
  let size = startSize;
  while (size > minSize) {
    context.font = `700 ${size}px ${family}`;
    if (context.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let wordIndex = 0;

  while (wordIndex < words.length && lines.length < maxLines) {
    let line = words[wordIndex];
    wordIndex += 1;

    while (wordIndex < words.length) {
      const candidate = `${line} ${words[wordIndex]}`;
      if (context.measureText(candidate).width > maxWidth) break;
      line = candidate;
      wordIndex += 1;
    }

    if (lines.length === maxLines - 1 && wordIndex < words.length) {
      while (
        line.length &&
        context.measureText(`${line}…`).width > maxWidth
      ) {
        line = line.slice(0, -1);
      }
      line = `${line.trim()}…`;
    }
    lines.push(line);
  }

  lines.forEach((currentLine, index) => {
    context.fillText(currentLine, x, y + index * lineHeight);
  });
}

function drawPill(context, label, x, y, options = {}) {
  const {
    color = "#aaa6a0",
    border = "rgba(245, 241, 233, 0.16)",
    fill = "rgba(245, 241, 233, 0.025)",
    paddingX = 24,
    height = 64,
  } = options;
  const width = Math.ceil(context.measureText(label).width + paddingX * 2);
  roundedRectPath(context, x, y, width, height, height / 2);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = border;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, x + width / 2, y + height / 2 + 1);
  return width;
}

function createProjectCardTexture(gl, project, font) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 720;
  const context = canvas.getContext("2d");
  const family = getFontFamily(font);
  const accent = project.accent || "#f2a874";
  const glow = project.glow || "rgba(242, 168, 116, 0.2)";

  context.save();
  roundedRectPath(context, 3, 3, 1194, 714, 42);
  context.clip();
  context.fillStyle = "#0d0d15";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const cardGlow = context.createRadialGradient(1040, 90, 0, 1040, 90, 520);
  cardGlow.addColorStop(0, glow);
  cardGlow.addColorStop(1, "rgba(13, 13, 21, 0)");
  context.fillStyle = cardGlow;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const sheen = context.createLinearGradient(0, 0, 1200, 720);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.035)");
  sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  context.fillStyle = sheen;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();

  roundedRectPath(context, 3, 3, 1194, 714, 42);
  context.strokeStyle = "rgba(245, 241, 233, 0.16)";
  context.lineWidth = 3;
  context.stroke();

  context.textBaseline = "alphabetic";
  context.font = `700 30px ${family}`;
  context.fillStyle = accent;
  context.textAlign = "left";
  context.fillText(project.index, 64, 80);
  context.fillStyle = "#aaa6a0";
  context.textAlign = "right";
  context.fillText(project.type.toUpperCase(), 1136, 80);

  context.textAlign = "left";
  context.fillStyle = "#aaa6a0";
  context.font = `700 26px ${family}`;
  context.fillText("PROJECT", 64, 176);

  const titleSize = fitFontSize(
    context,
    project.title,
    1072,
    110,
    68,
    family,
  );
  context.font = `700 ${titleSize}px ${family}`;
  context.fillStyle = "#f5f1e9";
  context.fillText(project.title, 64, 302);

  context.font = `450 36px ${family}`;
  context.fillStyle = "#aaa6a0";
  drawWrappedText(context, project.copy, 64, 402, 840, 50, 2);

  context.font = `700 24px ${family}`;
  let tagX = 64;
  const tagY = 574;
  for (const tag of project.stack.slice(0, 4)) {
    const measuredWidth = context.measureText(tag.toUpperCase()).width + 48;
    if (tagX + measuredWidth > 890) break;
    const width = drawPill(context, tag.toUpperCase(), tagX, tagY);
    tagX += width + 12;
  }

  const githubLabel = "GITHUB  ↗";
  const githubPadding = 30;
  context.font = `700 26px ${family}`;
  const githubWidth =
    Math.ceil(context.measureText(githubLabel).width) + githubPadding * 2;
  drawPill(context, githubLabel, 1136 - githubWidth, 570, {
    color: accent,
    border: accent,
    fill: "rgba(255, 255, 255, 0.025)",
    paddingX: githubPadding,
    height: 72,
  });

  const texture = new Texture(gl, { generateMipmaps: true });
  texture.image = canvas;
  return { texture, width: canvas.width, height: canvas.height };
}

class Title {
  constructor({
    gl,
    plane,
    text,
    textColor = "#545050",
    font = "30px sans-serif",
  }) {
    this.gl = gl;
    this.plane = plane;
    this.text = text;
    this.textColor = textColor;
    this.font = font;
    this.createMesh();
  }

  createMesh() {
    const { texture, width, height } = createTextTexture(
      this.gl,
      this.text,
      this.font,
      this.textColor,
    );
    const geometry = new Plane(this.gl);
    const program = new Program(this.gl, {
      vertex: `
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: `
        precision highp float;
        uniform sampler2D tMap;
        varying vec2 vUv;

        void main() {
          vec4 color = texture2D(tMap, vUv);
          if (color.a < 0.1) discard;
          gl_FragColor = color;
        }
      `,
      uniforms: { tMap: { value: texture } },
      transparent: true,
    });

    this.mesh = new Mesh(this.gl, { geometry, program });
    const aspect = width / height;
    const textHeight = this.plane.scale.y * 0.15;
    const textWidth = textHeight * aspect;
    this.mesh.scale.set(textWidth, textHeight, 1);
    this.mesh.position.y =
      -this.plane.scale.y * 0.5 - textHeight * 0.5 - 0.05;
    this.mesh.setParent(this.plane);
  }
}

class Media {
  constructor({
    geometry,
    gl,
    card,
    image,
    index,
    length,
    link,
    scene,
    screen,
    text,
    viewport,
    bend,
    textColor,
    borderRadius = 0,
    font,
  }) {
    this.extra = 0;
    this.geometry = geometry;
    this.gl = gl;
    this.card = card;
    this.image = image;
    this.index = index;
    this.length = length;
    this.link = link;
    this.scene = scene;
    this.screen = screen;
    this.text = text;
    this.viewport = viewport;
    this.bend = bend;
    this.textColor = textColor;
    this.borderRadius = borderRadius;
    this.font = font;
    this.createShader();
    this.createMesh();
    if (!this.card) this.createTitle();
    this.onResize();
  }

  createShader() {
    const cardTexture = this.card
      ? createProjectCardTexture(this.gl, this.card, this.font)
      : null;
    const texture =
      cardTexture?.texture ||
      new Texture(this.gl, { generateMipmaps: true });
    this.program = new Program(this.gl, {
      depthTest: false,
      depthWrite: false,
      vertex: `
        precision highp float;
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform float uTime;
        uniform float uSpeed;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 p = position;
          p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5)
            * (0.1 + uSpeed * 0.5);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment: `
        precision highp float;
        uniform vec2 uImageSizes;
        uniform vec2 uPlaneSizes;
        uniform sampler2D tMap;
        uniform float uBorderRadius;
        varying vec2 vUv;

        float roundedBoxSDF(vec2 p, vec2 b, float r) {
          vec2 d = abs(p) - b;
          return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
        }

        void main() {
          vec2 ratio = vec2(
            min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
            min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
          );
          vec2 uv = vec2(
            vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
            vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
          );
          vec4 color = texture2D(tMap, uv);
          float d = roundedBoxSDF(
            vUv - 0.5,
            vec2(0.5 - uBorderRadius),
            uBorderRadius
          );
          float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
          gl_FragColor = vec4(color.rgb, alpha);
        }
      `,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: {
          value: cardTexture
            ? [cardTexture.width, cardTexture.height]
            : [1, 1],
        },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: this.borderRadius },
      },
      transparent: true,
    });

    if (cardTexture) return;

    const image = new Image();
    image.src = this.image;
    image.onload = () => {
      texture.image = image;
      this.program.uniforms.uImageSizes.value = [
        image.naturalWidth,
        image.naturalHeight,
      ];
    };
  }

  createMesh() {
    this.plane = new Mesh(this.gl, {
      geometry: this.geometry,
      program: this.program,
    });
    this.plane.setParent(this.scene);
  }

  createTitle() {
    this.title = new Title({
      gl: this.gl,
      plane: this.plane,
      text: this.text,
      textColor: this.textColor,
      font: this.font,
    });
  }

  update(scroll, direction) {
    this.plane.position.x = this.x - scroll.current - this.extra;
    const x = this.plane.position.x;
    const halfViewport = this.viewport.width / 2;

    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const bend = Math.abs(this.bend);
      const radius =
        (halfViewport * halfViewport + bend * bend) / (2 * bend);
      const effectiveX = Math.min(Math.abs(x), halfViewport);
      const arc =
        radius - Math.sqrt(radius * radius - effectiveX * effectiveX);
      if (this.bend > 0) {
        this.plane.position.y = -arc;
        this.plane.rotation.z =
          -Math.sign(x) * Math.asin(effectiveX / radius);
      } else {
        this.plane.position.y = arc;
        this.plane.rotation.z =
          Math.sign(x) * Math.asin(effectiveX / radius);
      }
    }

    this.speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value += 0.04;
    this.program.uniforms.uSpeed.value = this.speed;

    const planeOffset = this.plane.scale.x / 2;
    const viewportOffset = this.viewport.width / 2;
    this.isBefore = this.plane.position.x + planeOffset < -viewportOffset;
    this.isAfter = this.plane.position.x - planeOffset > viewportOffset;

    if (direction === "right" && this.isBefore) {
      this.extra -= this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
    if (direction === "left" && this.isAfter) {
      this.extra += this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
  }

  onResize({ screen, viewport } = {}) {
    if (screen) this.screen = screen;
    if (viewport) this.viewport = viewport;

    const heightScale = this.screen.height / 1500;
    const widthScale = (this.screen.width * 0.86) / 1466;
    this.scale = Math.min(heightScale, widthScale);
    this.plane.scale.y =
      (this.viewport.height * (880 * this.scale)) / this.screen.height;
    this.plane.scale.x =
      (this.viewport.width * (1466 * this.scale)) / this.screen.width;
    this.plane.program.uniforms.uPlaneSizes.value = [
      this.plane.scale.x,
      this.plane.scale.y,
    ];
    this.padding = 1.5;
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }
}

class GalleryApp {
  constructor(
    container,
    {
      items,
      bend,
      textColor = "#ffffff",
      borderRadius = 0,
      font = DEFAULT_FONT,
      scrollSpeed = 2,
      scrollEase = 0.05,
    } = {},
  ) {
    autoBind(this);
    this.container = container;
    this.scrollSpeed = scrollSpeed;
    this.scroll = { ease: scrollEase, current: 0, target: 0, last: 0 };
    this.onCheckDebounce = debounce(this.onCheck, 200);
    this.createRenderer();
    this.createCamera();
    this.createScene();
    this.onResize();
    this.createGeometry();
    this.createMedias(items, bend, textColor, borderRadius, font);
    this.update();
    this.addEventListeners();
  }

  createRenderer() {
    this.renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.container.appendChild(this.gl.canvas);
  }

  createCamera() {
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
  }

  createScene() {
    this.scene = new Transform();
  }

  createGeometry() {
    this.planeGeometry = new Plane(this.gl, {
      heightSegments: 50,
      widthSegments: 100,
    });
  }

  createMedias(items, bend = 1, textColor, borderRadius, font) {
    const galleryItems = items && items.length ? items : [];
    this.mediasImages = galleryItems.concat(galleryItems);
    this.medias = this.mediasImages.map((data, index) => {
      return new Media({
        card: data.card,
        geometry: this.planeGeometry,
        gl: this.gl,
        image: data.image,
        index,
        length: this.mediasImages.length,
        link: data.link,
        scene: this.scene,
        screen: this.screen,
        text: data.text,
        viewport: this.viewport,
        bend,
        textColor,
        borderRadius,
        font,
      });
    });
  }

  onTouchDown(event) {
    this.isDown = true;
    this.hasDragged = false;
    this.scroll.position = this.scroll.current;
    this.start = event.touches ? event.touches[0].clientX : event.clientX;
  }

  onTouchMove(event) {
    if (!this.isDown) return;
    const x = event.touches ? event.touches[0].clientX : event.clientX;
    const pointerDistance = this.start - x;
    if (Math.abs(pointerDistance) > 5) this.hasDragged = true;
    this.scroll.target =
      this.scroll.position + pointerDistance * (this.scrollSpeed * 0.025);
  }

  onTouchUp(event) {
    if (!this.isDown) return;
    this.isDown = false;
    this.onCheck();

    if (!this.hasDragged) {
      const touch = event.changedTouches?.[0];
      this.openAtPosition(touch ? touch.clientX : event.clientX);
    }
  }

  onWheel(event) {
    const delta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY;
    this.scroll.target +=
      (delta > 0 ? this.scrollSpeed : -this.scrollSpeed) * 0.2;
    this.onCheckDebounce();
  }

  onKeyDown(event) {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        this.scroll.target += this.scrollSpeed * 5;
        this.onCheckDebounce();
        break;
      case "ArrowLeft":
        event.preventDefault();
        this.scroll.target -= this.scrollSpeed * 5;
        this.onCheckDebounce();
        break;
      case "Home":
        event.preventDefault();
        this.scroll.target = 0;
        this.onCheckDebounce();
        break;
      case "Enter":
        event.preventDefault();
        this.openMedia(this.getClosestMedia(0));
        break;
      default:
        break;
    }
  }

  getClosestMedia(x) {
    return this.medias.reduce((closest, media) => {
      if (!closest) return media;
      return Math.abs(media.plane.position.x - x) <
        Math.abs(closest.plane.position.x - x)
        ? media
        : closest;
    }, null);
  }

  openAtPosition(clientX) {
    if (!Number.isFinite(clientX)) return;
    const bounds = this.container.getBoundingClientRect();
    const pointerX =
      ((clientX - bounds.left) / bounds.width - 0.5) * this.viewport.width;
    const media = this.getClosestMedia(pointerX);
    if (
      media &&
      Math.abs(media.plane.position.x - pointerX) <= media.plane.scale.x / 2
    ) {
      this.openMedia(media);
    }
  }

  openMedia(media) {
    if (!media?.link) return;
    window.open(media.link, "_blank", "noopener,noreferrer");
  }

  onCheck() {
    if (!this.medias?.[0]) return;
    const width = this.medias[0].width;
    const itemIndex = Math.round(Math.abs(this.scroll.target) / width);
    const item = width * itemIndex;
    this.scroll.target = this.scroll.target < 0 ? -item : item;
  }

  onResize() {
    this.screen = {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({
      aspect: this.screen.width / this.screen.height,
    });
    const fov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    const width = height * this.camera.aspect;
    this.viewport = { width, height };
    this.medias?.forEach((media) =>
      media.onResize({ screen: this.screen, viewport: this.viewport }),
    );
  }

  update() {
    this.scroll.current = lerp(
      this.scroll.current,
      this.scroll.target,
      this.scroll.ease,
    );
    const direction =
      this.scroll.current > this.scroll.last ? "right" : "left";
    this.medias?.forEach((media) => media.update(this.scroll, direction));
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    this.raf = window.requestAnimationFrame(this.update);
  }

  addEventListeners() {
    window.addEventListener("resize", this.onResize, { passive: true });
    window.addEventListener("mousemove", this.onTouchMove, { passive: true });
    window.addEventListener("mouseup", this.onTouchUp, { passive: true });
    window.addEventListener("touchmove", this.onTouchMove, { passive: true });
    window.addEventListener("touchend", this.onTouchUp, { passive: true });
    this.container.addEventListener("wheel", this.onWheel, { passive: true });
    this.container.addEventListener("mousedown", this.onTouchDown);
    this.container.addEventListener("touchstart", this.onTouchDown, {
      passive: true,
    });
    this.container.addEventListener("keydown", this.onKeyDown);
  }

  destroy() {
    window.cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("mousemove", this.onTouchMove);
    window.removeEventListener("mouseup", this.onTouchUp);
    window.removeEventListener("touchmove", this.onTouchMove);
    window.removeEventListener("touchend", this.onTouchUp);
    this.container.removeEventListener("wheel", this.onWheel);
    this.container.removeEventListener("mousedown", this.onTouchDown);
    this.container.removeEventListener("touchstart", this.onTouchDown);
    this.container.removeEventListener("keydown", this.onKeyDown);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl.canvas.remove();
  }
}

/**
 * @param {{
 *   items?: GalleryItem[],
 *   bend?: number,
 *   textColor?: string,
 *   borderRadius?: number,
 *   font?: string,
 *   fontUrl?: string,
 *   scrollSpeed?: number,
 *   scrollEase?: number
 * }} props
 */
export default function CircularGallery({
  items = [],
  bend = 3,
  textColor = "#ffffff",
  borderRadius = 0.05,
  font = DEFAULT_FONT,
  fontUrl = undefined,
  scrollSpeed = 2,
  scrollEase = 0.05,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;

    let app;
    let isMounted = true;
    resolveFont(font, fontUrl).then((resolvedFont) => {
      if (!isMounted || !containerRef.current) return;
      app = new GalleryApp(containerRef.current, {
        items,
        bend,
        textColor,
        borderRadius,
        font: resolvedFont,
        scrollSpeed,
        scrollEase,
      });
    });

    return () => {
      isMounted = false;
      app?.destroy();
    };
  }, [
    items,
    bend,
    textColor,
    borderRadius,
    font,
    fontUrl,
    scrollSpeed,
    scrollEase,
  ]);

  return (
    <div
      className="circular-gallery"
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="More projects gallery. Use the arrow keys to browse and Enter to open the selected repository."
    />
  );
}

"use strict";

(() => {
  const photo = document.querySelector(".cover-photo");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!photo || motion.matches || !window.WebGLRenderingContext) return;

  const library = new URL("vendor/three-r160.min.js", document.currentScript.src);

  function roundedRectangle(path, width, height, radius) {
    const x = width / 2;
    const y = height / 2;
    const r = Math.max(0, Math.min(radius, x, y));

    path.moveTo(-x + r, -y);
    path.lineTo(x - r, -y);
    path.quadraticCurveTo(x, -y, x, -y + r);
    path.lineTo(x, y - r);
    path.quadraticCurveTo(x, y, x - r, y);
    path.lineTo(-x + r, y);
    path.quadraticCurveTo(-x, y, -x, y - r);
    path.lineTo(-x, -y + r);
    path.quadraticCurveTo(-x, -y, -x + r, -y);
    return path;
  }

  function animateFrame(THREE) {
    const { clientWidth: width, clientHeight: height } = photo;
    if (motion.matches || !THREE || width < 20 || height < 20) return;

    const canvas = document.createElement("canvas");
    const options = { alpha: true, antialias: true };
    let renderer;
    try {
      const context = canvas.getContext("webgl2", options) || canvas.getContext("webgl", options);
      if (!context) return;
      renderer = new THREE.WebGLRenderer({ ...options, canvas, context });
    } catch {
      return;
    }

    const inset = 3;
    const stroke = 2.5;
    const radius = parseFloat(getComputedStyle(photo).borderTopLeftRadius) || 0;
    const outerWidth = width - 2 * inset;
    const outerHeight = height - 2 * inset;
    const rim = roundedRectangle(new THREE.Shape(), outerWidth, outerHeight, radius - inset);
    rim.holes.push(roundedRectangle(
      new THREE.Path(), outerWidth - 2 * stroke, outerHeight - 2 * stroke, radius - inset - stroke,
    ));

    const geometry = new THREE.ShapeGeometry(rim, 12);
    const material = new THREE.MeshBasicMaterial({ color: 0x80bafa, transparent: true });
    const outline = new THREE.Mesh(geometry, material);
    const scene = new THREE.Scene();
    scene.add(outline);
    const camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, .1, 100);
    camera.position.z = 30;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0, 0);
    canvas.className = "cover-motion";
    canvas.setAttribute("aria-hidden", "true");
    photo.append(canvas);

    const duration = 790;
    const start = performance.now();
    let frame;

    function finish() {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
      window.removeEventListener("pagehide", finish);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    }

    function draw(now) {
      const progress = Math.min((now - start) / duration, 1);
      const offset = (1 - progress) ** 3;
      outline.position.set(8 * offset, -6 * offset, 0);
      outline.rotation.z = -.026 * offset;
      outline.scale.setScalar(1 - .065 * offset);
      material.opacity = .86 * (1 - progress);
      renderer.render(scene, camera);

      if (progress < 1) frame = requestAnimationFrame(draw);
      else finish();
    }

    motion.addEventListener("change", finish);
    window.addEventListener("pagehide", finish);
    frame = requestAnimationFrame(draw);
  }

  function loadLibrary() {
    if (motion.matches) return;
    const script = document.createElement("script");
    script.src = library.href;
    script.addEventListener("load", () => animateFrame(window.THREE), { once: true });
    document.head.append(script);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadLibrary();
    });
    observer.observe(photo);
  } else {
    loadLibrary();
  }
})();

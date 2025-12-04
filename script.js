let centerVec, mouseVec;
let total = 200;
let initialForce = 2.2;
let friction = 0.80;
let mouseThreshold = 80;
let mouseRepelForce = 0.12;
let particles = [];

const PALETTE = [
  "hsl(220,80%,60%)",
  "hsl(260,70%,60%)",
  "hsl(200,70%,55%)",
  "hsl(300,80%,65%)",
  "hsl(180,70%,55%)",
];

function init() {
  centerVec = new Vector(window.innerWidth / 2, window.innerHeight / 2);
  mouseVec = new Vector(-9999, -9999);

  window.addEventListener("mousemove", inputMove);
  window.addEventListener("touchmove", inputMove, { passive: false });
  window.addEventListener("resize", resize);

  update();
}

function inputMove(e) {
  if (e.type == "touchmove") e.preventDefault();

  var x, y;
  if (e.type.indexOf("mouse") >= 0) {
    x = e.clientX;
    y = e.clientY;
  } else {
    x = e.changedTouches[0].clientX;
    y = e.changedTouches[0].clientY;
  }

  mouseVec.x = x;
  mouseVec.y = y;
}

function resize() {
  centerVec.x = window.innerWidth / 2;
  centerVec.y = window.innerHeight / 2;
}

function create() {
  const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  const isSquare = Math.random() < 0.18;

  const innerChance = 0.12; 
  let angle = Math.random() * Math.PI * 2;
  let radius;
  if (Math.random() < innerChance) {
    radius = Math.random();
  } else {
    radius = 60 + Math.random() * 180;
  }

  const startX = centerVec.x + Math.cos(angle) * radius;
  const startY = centerVec.y + Math.sin(angle) * radius;

  const particle = new Particle(color, startX, startY, friction, isSquare);

  const velAngle = Math.random() * Math.PI * 2;
  const speed = Math.random() * initialForce * (Math.random() < innerChance ? 0.6 : 1);
  particle.velocity.x = Math.cos(velAngle) * speed;
  particle.velocity.y = Math.sin(velAngle) * speed;

  particles.push(particle);
}

function update() {
  requestAnimationFrame(update);
  if (particles.length < total) create();

  const len = particles.length;
  for (let i = 0; i < len; i++) {
    const p = particles[i];
    p.update();
    repelToMouse(p);
    if (len === total) attractToCenter(p);
  }

  for (let i = 0; i < len; i++) {
    const particleA = particles[i];
    for (let j = i + 1; j < len; j++) {
      const particleB = particles[j];
      repel2(particleA, particleB);
    }
  }
}

function repel2(particleA, particleB) {
  const dir = Vector.sub(particleA.position, particleB.position);
  const dist = dir.mag();
  if (dist === 0) {
    const rnd = new Vector((Math.random()-0.5)*1.5, (Math.random()-0.5)*1.5);
    particleA.position.add(rnd);
    particleB.position.sub(rnd);
    return;
  }

  const desired = (particleA.size + particleB.size) * 0.5 + 2; 
  if (dist < desired) {
    const overlap = (desired - dist);
    dir.normalize();
    const sep = Vector.mult(dir, overlap * 0.5);
    particleA.position.add(sep);
    particleB.position.sub(sep);

    const pushStrength = 0.12;
    const push = Vector.mult(dir, pushStrength * overlap);
    particleA.velocity.add(push);
    particleB.velocity.sub(push);
  }
}

function repelToMouse(particle) {
  const force = Vector.sub(mouseVec, particle.position);
  const dist = force.mag();
  if (dist < mouseThreshold) {
    const x = dist - mouseThreshold;
    force.normalize();
    force.mult(-1 * x * mouseRepelForce);
    particle.velocity.add(force);
  }
}

function attractToCenter(particle) {
  const force = Vector.sub(centerVec, particle.position);
  const dist = force.mag();

  const coef = 0.0015;
  force.normalize();
  force.mult(dist * coef);
  particle.velocity.add(force);
}

class Vector {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;

    return this;
  }

  add(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  mult(n) {
    this.x *= n;
    this.y *= n;
    return this;
  }

  div(n) {
    this.x /= n;
    this.y /= n;
    return this;
  }

  magSQ() {
    return this.x * this.x + this.y * this.y;
  }

  mag() {
    return Math.sqrt(this.magSQ());
  }

  normalize() {
    let m = this.mag();
    if (m != 0) this.div(m);

    return this;
  }

  limit(n) {
    let m = this.mag();
    if (m > n) {
      this.normalize();
      this.mult(n);
    }

    return this;
  }

  static sub(v1, v2) {
    return new Vector(v1.x, v1.y).sub(v2);
  }

  static mult(v1, n) {
    return new Vector(v1.x, v1.y).mult(n);
  }

}

class Particle {
  constructor(color = "#000000", x = 0, y = 0, friction = 1, isSquare = false) {
    this.position = new Vector(x, y);
    this.velocity = new Vector();
    this.friction = friction;

    this.seed = Math.random();

    this.el = document.createElement("div");
    document.body.appendChild(this.el);
    this.el.className = "circle";

    this.color = color;
    this.isSquare = isSquare;
    this.size = 4 + Math.round(this.seed * 14);

    this.el.style.width = this.size + "px";
    this.el.style.height = this.size + "px";
    this.el.style.backgroundColor = this.color;
    this.el.style.borderRadius = this.isSquare ? "6px" : "50%";
    this.el.style.boxShadow = `0 0 ${1 + this.seed * 8}px rgba(0,0,0,${0.10 + this.seed * 0.20})`;
    this.el.style.opacity = 0.95;

    this.rotation = Math.random() * 360;

    this.update();
  }

  update() {
    this.velocity.limit(7 + this.seed * 3);

    this.velocity.mult(this.friction);
    this.position.add(this.velocity);

    const speed = this.velocity.mag();
    const extra = Math.min(6, speed * 1.5);
    const drawSize = this.size + extra;

    if (this.isSquare) {
      this.rotation += speed * 3;
    } else {
      this.rotation = speed * 0.5;
    }

    this.el.style.width = drawSize + "px";
    this.el.style.height = drawSize + "px";
    this.el.style.transform = `translate(${this.position.x - drawSize / 2}px, ${this.position.y - drawSize / 2}px) rotate(${this.rotation}deg)`;
    this.el.style.opacity = 0.6 + Math.min(0.4, speed * 0.05);
  }
}
init();
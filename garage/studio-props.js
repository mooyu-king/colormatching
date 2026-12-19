import * as THREE from 'three';

export const standard = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });

export function element(geometry, material, parent, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function lathe(profile, material, parent, segments = 96) {
  return element(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), material, parent);
}

export function ring(radius, thickness, material, parent, y) {
  const mesh = element(new THREE.TorusGeometry(radius, thickness, 12, 96), material, parent, 0, y, 0);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function tube(points, radius, material, parent, closed = false, segments = 40) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), closed);
  return element(new THREE.TubeGeometry(path, segments, radius, 10, closed), material, parent);
}

function extrude(points, material, parent, thickness, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4,
  });
  geometry.translate(0, 0, -thickness / 2);
  const mesh = element(geometry, material, parent);
  mesh.castShadow = true;
  return mesh;
}

export function buildSprayer(stand) {
  const gun = new THREE.Group();
  stand.add(gun);
  const chrome = standard(0xb1b5b9, 0.96, 0.22);
  const aluminum = new THREE.MeshPhysicalMaterial({
    color: 0x457379, roughness: 0.26, metalness: 0.76, clearcoat: 0.49, clearcoatRoughness: 0.35,
  });
  const black = standard(0x242a2d, 0.06, 0.47);
  const brass = standard(0xaf7e32, 0.86, 0.27);
  const lid = standard(0x303b40, 0.35, 0.54);
  const cup = new THREE.MeshPhysicalMaterial({
    color: 0xcdd7d5, roughness: 0.20, clearcoat: 0.8, transparent: true, opacity: 0.29, depthWrite: false,
  });
  extrude([[-0.42,0.672],[-0.39,0.82],[-0.30,0.858],[0.191,0.843],[0.298,0.784],
    [0.314,0.707],[0.225,0.646],[0.201,0.528],[0.263,0.215],[0.224,0.122],[0.077,0.113],
    [0.023,0.179],[-0.013,0.374],[-0.061,0.543],[-0.125,0.633],[-0.306,0.641]],
    aluminum, gun, 0.168, 0.049);
  for (const z of [-0.126, 0.126]) {
    const panel = extrude([[0.079,0.203],[0.172,0.192],[0.191,0.231],[0.130,0.505],[0.054,0.538],
      [0.036,0.483],[0.058,0.365]], black, gun, 0.019, 0.021);
    panel.position.z = z;
    for (let i = 0; i < 7; i++) {
      const rib = element(new THREE.BoxGeometry(0.085, 0.011, 0.011), chrome, gun, 0.107+i*0.008, 0.46-i*0.032, z*1.29);
      rib.rotation.z = -0.24;
    }
  }
  const nozzle = (x, r, length, material) => {
    const part = element(new THREE.CylinderGeometry(r, r, length, 48), material, gun, x, 0.75, 0);
    part.rotation.z = Math.PI / 2;
    return part;
  };
  nozzle(-0.430,0.108,0.090,chrome);
  nozzle(-0.495,0.083,0.057,black);
  nozzle(-0.542,0.080,0.048,brass);
  nozzle(-0.571,0.034,0.020,black);
  nozzle(0.327,0.070,0.076,chrome);
  nozzle(0.394,0.091,0.067,aluminum);
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI / 11;
    const spline = element(new THREE.BoxGeometry(0.064,0.018,0.013),chrome,gun,0.398,0.75+0.087*Math.cos(a),0.087*Math.sin(a));
    spline.rotation.x = a;
  }
  for (const side of [-1, 1]) {
    const horn = extrude([[-0.58,0.711],[-0.505,0.70],[-0.488,0.735],[-0.501,0.792],[-0.574,0.803],[-0.596,0.773]],
      chrome, gun, 0.039, 0.012);
    horn.position.z = side * 0.072;
  }
  const trigger = new THREE.Group();
  trigger.position.set(-0.23,0.655,0);
  gun.add(trigger);
  extrude([[0,0],[-0.050,0.016],[-0.114,-0.037],[-0.113,-0.116],[-0.075,-0.208],
    [-0.056,-0.229],[-0.016,-0.222],[-0.010,-0.185],[-0.043,-0.126],[-0.050,-0.061]],
    chrome,trigger,0.071,0.014);
  const pin = element(new THREE.CylinderGeometry(0.039,0.039,0.237,32),chrome,gun,-0.215,0.665,0);
  pin.rotation.x = Math.PI / 2;
  tube([[0.025,0.292,0],[-0.07,0.32,0],[-0.166,0.425,0],[-0.236,0.567,0],[-0.247,0.648,0]],0.019,aluminum,gun);
  const cupOrigin = new THREE.Group();
  cupOrigin.position.set(-0.15,0.848,0);
  gun.add(cupOrigin);
  lathe([[0.033,0],[0.050,0.028],[0.060,0.066],[0.057,0.091]],brass,cupOrigin,48);
  lathe([[0.060,0.083],[0.099,0.093],[0.146,0.153],[0.170,0.248],[0.196,0.454],[0.200,0.477],
    [0.179,0.48],[0.170,0.448],[0.152,0.254]],cup,cupOrigin,64);
  const liquid = lathe([[0.001,0],[0.087,0],[0.122,0.063],[0.155,0.14],[0.177,0.282],[0.174,0.304],[0.001,0.304]],
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.23, clearcoat: 0.9 }),cupOrigin,64);
  liquid.position.y=0.10;
  const capPivot=new THREE.Group();
  capPivot.position.set(.196,.47,0);
  cupOrigin.add(capPivot);
  const cap=new THREE.Group();
  cap.position.x=-.196;
  capPivot.add(cap);
  lathe([[0.198,-0.008],[0.208,0.002],[0.209,0.025],[0.202,0.041],[0.190,0.051],[0.001,0.051]],lid,cap,64);
  ring(0.202,0.013,black,cap,0.011);
  element(new THREE.CylinderGeometry(0.035,0.042,0.036,24),chrome,cap,0,0.069,0);
  element(new THREE.CylinderGeometry(.022,.022,.070,24),chrome,cupOrigin,.196,.47,0).rotation.x=Math.PI/2;
  for (let i = 0; i < 5; i++) {
    const tick = element(new THREE.BoxGeometry(i%2===0?0.058:0.035,0.006,0.006),black,cupOrigin,0.048,0.273+i*0.030,0.163+i*0.004);
    tick.rotation.z = 0.035;
  }
  const inlet = new THREE.Group();
  inlet.position.set(0.153,0.106,0);
  gun.add(inlet);
  lathe([[0.04,-0.105],[0.041,-0.078],[0.059,-0.075],[0.059,-0.039],[0.066,-0.036],[0.066,0.005]],brass,inlet,36);
  ring(0.051,0.008,chrome,inlet,-0.052);
  tube([[0,-0.085,0],[0.04,-0.174,0.04],[0.169,-0.204,0.159],[0.342,-0.179,0.266]],0.031,black,inlet);
  gun.rotation.y = -0.15;
  return { gun, fluid: liquid, trigger, cup:cupOrigin, capPivot };
}

export function buildPigmentDispenser(parent) {
  const bottle=new THREE.Group();
  parent.add(bottle);
  const color=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.26,clearcoat:.58});
  const collar=standard(0x77736d,.50,.33);
  const tip=standard(0x353842,.21,.42);
  lathe([[.001,-.285],[.12,-.285],[.15,-.26],[.16,-.20],[.16,.14],[.145,.195],[.083,.23],[.075,.262]],color,bottle,40);
  element(new THREE.CylinderGeometry(.083,.093,.087,36),collar,bottle,0,.288,0);
  lathe([[.082,.33],[.074,.35],[.023,.43],[.018,.49],[.003,.49]],tip,bottle,36);
  for(const height of [.264,.296,.316]) ring(.084,.005,tip,bottle,height);
  bottle.visible=false;
  return {bottle,color};
}

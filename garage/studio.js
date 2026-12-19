import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';
import { mergeGeometries, toCreasedNormals } from './vendor/utils/BufferGeometryUtils.js';
import { pigments } from './pigments.js';
import { standard, element, ring, buildSprayer, buildPigmentDispenser } from './studio-props.js';

const ease = amount => {
  const t=THREE.MathUtils.clamp(amount,0,1);
  return t*t*(3-2*t);
};
const sprayDuration=1700;

function marking(text, color, width, parent, x, y, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = '600 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 60);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = element(new THREE.PlaneGeometry(width, width * 0.1875),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }), parent, x, y, z);
  label.rotation.x = -Math.PI / 2;
}

function contactShadow(parent, size, opacity, x, y, z) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const fade=ctx.createRadialGradient(32,32,5,32,32,31);
  fade.addColorStop(0,'#080c15ee');
  fade.addColorStop(.63,'#080c1599');
  fade.addColorStop(1,'#080c1500');
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,64,64);
  const shadow=element(new THREE.PlaneGeometry(size[0],size[1]),new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(canvas),transparent:true,opacity,depthWrite:false,
  }),parent,x,y,z);
  shadow.rotation.x=-Math.PI/2;
}

function mistTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=48;
  const ctx=canvas.getContext('2d');
  const soft=ctx.createRadialGradient(24,24,0,24,24,24);
  soft.addColorStop(0,'rgba(255,255,255,.96)');
  soft.addColorStop(.48,'rgba(255,255,255,.45)');
  soft.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=soft;
  ctx.fillRect(0,0,48,48);
  return new THREE.CanvasTexture(canvas);
}

function studioFloor(scene) {
  const floor = element(new THREE.PlaneGeometry(180, 180), standard(0x202126, .14, .76), scene, 0, -.165);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const hemi = new THREE.HemisphereLight(0xd8e7ff, 0x5f5368, .92);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffeee3, 2.38);
  key.position.set(-4, 8, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22});
  key.shadow.normalBias = .026;
  key.shadow.bias = -.00018;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xaabfff, 1.86);
  rim.position.set(4,3,-5);
  scene.add(rim);
  return { hemi,key,rim };
}

const vehicles = {
  chiron: {
    path: '/garage/models/bugatti-chiron.glb', paint: 'Paint', yaw: 0,
    smooth: ['Paint', 'DarkBlue'],
    finishes: {
      DarkBlue: { color: 0x15243a, roughness: 0.26, metalness: 0.35 },
      Chrome: { color: 0xa8b2bd, roughness: 0.29, metalness: 0.79 },
      Carbon: { color: 0x151719, roughness: 0.39, metalness: 0.23 },
      Rubber: { color: 0x141516, roughness: 0.87 },
      Glass: { color: 0x4b5c68, roughness: 0.095, opacity: 0.37, depthWrite: false },
      LampHead: { color: 0xadcce1, emissive: 0x889eab, emissiveIntensity: 0.52 },
      LampTail: { color: 0xa21f23, emissive: 0x801218, emissiveIntensity: 0.5 },
    },
  },
  'g-class': {
    path: '/garage/models/mercedes-g-class.glb', paint: 'Material.001', yaw: Math.PI / 2,
    smooth: [],
    finishes: {
      'Material.002': { color: 0xc1c8ce, roughness: 0.31, metalness: 0.78 },
      'Material.003': { color: 0x141719, roughness: 0.48, metalness: 0.17 },
      'Material.004': { color: 0x404a53, roughness: 0.13, opacity: 0.82, depthWrite: false },
      'Material.005': { color: 0x546670, roughness: 0.13, opacity: 0.28, depthWrite: false },
      'Material.006': { color: 0x77828c, roughness: 0.31, metalness: 0.76 },
      'Material.008': { color: 0x31353a, roughness: 0.54, metalness: 0.58 },
      'Material.009': { color: 0x191b1e, roughness: 0.69 },
      'Material.014': { color: 0xa5bdca, roughness: 0.27, emissive: 0x697c88, emissiveIntensity: 0.28 },
    },
  },
};

function prepareVehicle(scene, spec, coat) {
  const model = new THREE.Group();
  const opaque = new Map();
  let paintPrimCount = 0;
  scene.updateMatrixWorld(true);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const name = mesh.material.name;
    const match = name === spec.paint;
    if (match) paintPrimCount++;
    const material = match ? coat : mesh.material;
    if (!match && spec.finishes[name]) material.setValues(spec.finishes[name]);
    material.fog = false;
    if (name === 'Black' && spec.paint === 'Paint') {
      material.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 grillePosition;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ngrillePosition = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 grillePosition;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            vec2 p = grillePosition.zy * 43.0;
            vec2 unit = vec2(1.0, 1.732);
            vec2 a = mod(p, unit) - unit * 0.5;
            vec2 b = mod(p - unit * 0.5, unit) - unit * 0.5;
            vec2 cell = abs(dot(a,a) < dot(b,b) ? a : b);
            float hex = max(cell.x, dot(cell, vec2(0.5, 0.866)));
            float grille = step(2.10, grillePosition.x) * (1.0 - step(0.26, abs(grillePosition.z)));
            diffuseColor.rgb *= mix(1.0, 0.58 + 1.9 * smoothstep(0.37, 0.47, hex), grille);
          `);
      };
    }
    const source = spec.smooth.includes(name) ? toCreasedNormals(mesh.geometry, 0.64) : mesh.geometry.clone();
    const geometry = source.applyMatrix4(mesh.matrixWorld);
    if (material.transparent || material.transmission > 0) {
      element(geometry, material, model);
      return;
    }
    // Batch opaque components while keeping glass and lamp covers separately sortable.
    const layout = Object.entries(geometry.attributes).sort(([a], [b]) => a.localeCompare(b))
      .map(([name, attr]) => `${name}:${attr.itemSize}:${attr.normalized}:${attr.array.constructor.name}`);
    const key = `${material.id}:${Boolean(geometry.index)}:${layout.join('/')}`;
    if (!opaque.has(key)) opaque.set(key, { material, geometry: [] });
    opaque.get(key).geometry.push(geometry);
  });
  if (!paintPrimCount) throw new Error('Missing editable paint material');
  for (const { material, geometry } of opaque.values()) {
    const packed = geometry.length === 1 ? geometry[0] : mergeGeometries(geometry);
    const parts = packed ? [packed] : geometry;
    for (const part of parts) {
      const mesh = element(part, material, model);
      mesh.castShadow = true;
      mesh.receiveShadow = material !== coat;
    }
    if (packed && geometry.length > 1) geometry.forEach(part => part.dispose());
  }
  if (spec.paint === 'Material.001') {
    const ringGeometry = new THREE.TorusGeometry(0.052, 0.0045, 8, 40);
    const lensGeometry = new THREE.SphereGeometry(0.027, 24, 12);
    const ringFinish = new THREE.MeshStandardMaterial({
      color:0xb8c9d5, emissive:0x546b79, emissiveIntensity:0.65, roughness:0.34, fog:false,
    });
    const lensFinish = new THREE.MeshPhysicalMaterial({
      color:0x27343e, roughness:0.16, metalness:0.55, clearcoat:0.75, fog:false,
    });
    for (const side of [-1,1]) {
      const x=0.0077+side*0.419;
      element(ringGeometry, ringFinish, model, x, 0.946, 2.273);
      element(lensGeometry, lensFinish, model, x, 0.946, 2.267).scale.z=0.43;
    }
  }
  model.rotation.y = spec.yaw;
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -bounds.min.y, -center.z);
  const group = new THREE.Group();
  group.add(model);
  group.scale.setScalar(4.13 / Math.max(size.x, size.z));
  return group;
}

function cupPigmentMaterial(material) {
  const weights={value:pigments.map(()=>0)};
  const blend={value:0};
  const shades={value:pigments.map(pigment=>new THREE.Color(pigment.hex))};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{cupWeights:weights,cupBlend:blend,cupShades:shades});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 cupPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncupPosition = position;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 cupPosition;\nuniform float cupWeights[6], cupBlend;\nuniform vec3 cupShades[6];')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float total = 0.0;
        for (int i = 0; i < 6; i++) total += cupWeights[i];
        float turn = atan(cupPosition.z, cupPosition.x + 0.00001);
        float height = clamp(cupPosition.y / .304 - .001, 0.0, 0.999);
        float stripe = mix(height, fract(height + cupBlend * (turn * .72 + length(cupPosition.xz) * 14.0)), min(1.0, cupBlend * 2.6));
        float stop = 0.0;
        vec3 pigment = diffuseColor.rgb;
        for (int i = 0; i < 6; i++) {
          float nextStop = stop + cupWeights[i] / max(total, 1.0);
          if (stripe >= stop && stripe < nextStop) pigment = cupShades[i];
          stop = nextStop;
        }
        diffuseColor.rgb = mix(pigment, diffuseColor.rgb, smoothstep(.18, 1.0, cupBlend));
      `);
  };
  return {weights,blend};
}

export function createStudio(canvas, report) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x232a38);
  scene.fog = new THREE.FogExp2(0x232a38,.068);
  const camera = new THREE.PerspectiveCamera(35,1,.1,75);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room,.05);
  scene.environment = environment.texture;
  scene.environmentIntensity = 1.28;
  room.dispose();
  pmrem.dispose();
  const lamps=studioFloor(scene);
  const boothBackdrop=new THREE.Color(0x232a38);
  const cleanKey=new THREE.Color(0xffeee3);
  const stand = new THREE.Group();
  scene.add(stand);
  const loader = new GLTFLoader();
  const sprayer = buildSprayer(stand);
  const cupMix=cupPigmentMaterial(sprayer.fluid.material);
  const dispenser=buildPigmentDispenser(stand);
  const stream=element(new THREE.CylinderGeometry(.015,.024,1,12),
    new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.27,clearcoat:.92}),stand);
  stream.visible=false;
  const gunRest = new THREE.Vector3(3.13, 0.04, 0.09);
  sprayer.gun.position.copy(gunRest);
  const holder = new THREE.Group();
  holder.position.set(3.19, 0, 0.11);
  stand.add(holder);
  const support = standard(0x30373d, 0.68, 0.42);
  element(new THREE.BoxGeometry(.51,.055,.43),support,holder,0,-.071,0);
  element(new THREE.BoxGeometry(.09,.37,.23),support,holder,0,.12,-.07);
  element(new THREE.BoxGeometry(.34,.071,.39),support,holder,0,.28,0);
  const platform = element(new THREE.CylinderGeometry(2.62,2.72,.13,96),standard(0x333f51,.60,.41),stand,0,-.067,0);
  platform.receiveShadow = true;
  contactShadow(stand,[4.5,2.9],.9,0,.001,0);
  ring(2.53,.012,standard(0x87a7b4,.55,.36),stand,.008);
  marking('PIP / COLOR LAB','#a9b8ce',1.97,stand,0,.011,2.15);
  const pivot = new THREE.Group();
  stand.add(pivot);
  const coat = new THREE.MeshPhysicalMaterial({color:0x8faac7,roughness:.27,metalness:.34,
    clearcoat:1,clearcoatRoughness:.14,envMapIntensity:1.02});
  const coverage={value:1};
  const previousCoat={value:coat.color.clone()};
  coat.onBeforeCompile=shader=>{
    shader.uniforms.paintCoverage=coverage;
    shader.uniforms.previousCoat=previousCoat;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying float paintPosition;')
      .replace('#include <project_vertex>','paintPosition = (modelMatrix * vec4(transformed, 1.0)).x;\n#include <project_vertex>');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float paintPosition;\nuniform float paintCoverage;\nuniform vec3 previousCoat;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float paintEdge = mix(2.85, -2.85, paintCoverage);
        float coatMask = smoothstep(paintEdge - .21, paintEdge + .21, paintPosition);
        diffuseColor.rgb = mix(previousCoat, diffuseColor.rgb, coatMask);
      `);
  };
  const mist = new THREE.BufferGeometry();
  const motes = Array.from({ length: 176 }, (_,i) => ({
    step:((i*73)%97)/97, angle:i*2.399963, ring:((i*29)%97)/97,
  }));
  const positions = new Float32Array(motes.length*3);
  mist.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const spray = new THREE.Points(mist,new THREE.PointsMaterial({
    color:0xffffff,map:mistTexture(),size:.067,opacity:.40,transparent:true,depthWrite:false,
  }));
  spray.frustumCulled=false;
  stand.add(spray);
  const models = new Map();
  let requested = '';
  let vehicleMessage='';
  let contextPaused=false;
  let active = null;
  let spin = 0;
  let spinGoal = 0;
  let lastSpinFrame = 0;
  let mix = { recipe:pigments.map(() => 0), hex:null, progress:0, angle:0 };
  let coating = null;
  let pour=null;
  let queuedPour=null;
  const cupMouth=new THREE.Vector3();
  const feedTip=new THREE.Vector3();
  const feedOffset=new THREE.Vector3();
  const streamEnd=new THREE.Vector3();
  const streamAxis=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  let frame = 0;
  let drawnWidth = 0;
  let drawnHeight = 0;
  const muzzle=new THREE.Vector3();
  const sprayDirection=new THREE.Vector3();

  function updateSprayCup(timestamp) {
    if(!pour && queuedPour) {
      pour={...queuedPour,start:timestamp};
      queuedPour=null;
      const hex=pigments[pour.index].hex;
      dispenser.color.color.set(hex);
      stream.material.color.set(hex);
    }
    const time=pour ? Math.min(1,(timestamp-pour.start)/pour.duration) : 1;
    dispenser.bottle.visible=Boolean(pour);
    stream.visible=Boolean(pour && time>.32 && time<.72);
    if(pour) {
      sprayer.cup.localToWorld(cupMouth.set(0,.485,0));
      const approach=ease(time/.30)*(1-ease((time-.72)/.28));
      const tilt=ease((time-.10)/.23)*(1-ease((time-.65)/.22));
      dispenser.bottle.rotation.z=THREE.MathUtils.lerp(-.40,-2.54,tilt);
      dispenser.bottle.rotation.y=.26;
      feedTip.copy(cupMouth);
      feedTip.x+=.035+(1-approach)*.74;
      feedTip.y+=.31+(1-approach)*.67;
      feedTip.z-=.035+(1-approach)*.32;
      dispenser.bottle.position.copy(feedTip).sub(feedOffset.set(0,.49,0).applyEuler(dispenser.bottle.rotation));
      if(stream.visible) {
        streamEnd.copy(cupMouth).addScaledVector(up,-.045).lerp(feedTip,1-ease((time-.32)/.08));
        streamAxis.subVectors(feedTip,streamEnd);
        stream.position.copy(feedTip).lerp(streamEnd,.5);
        const length=streamAxis.length();
        stream.quaternion.setFromUnitVectors(up,streamAxis.normalize());
        const tail=1-ease((time-.64)/.08);
        stream.scale.set(tail,length,tail);
      }
    }
    const visible=cupMix.weights.value;
    for(const [i,count] of mix.recipe.entries()) {
      const waiting=queuedPour?.index===i ? 1 : 0;
      const flowing=pour?.index===i ? 1-ease((time-.32)/.4) : 0;
      visible[i]=Math.max(0,count-waiting-flowing);
    }
    const count=visible.reduce((sum,weight)=>sum+weight,0);
    const sprayTime=coating ? Math.min(1,(timestamp-coating.start)/sprayDuration) : 0;
    const fill=Math.min(.94,.24+.16*Math.sqrt(count))*(1-.87*ease((sprayTime-.22)/.64));
    sprayer.fluid.visible=count>.01;
    sprayer.fluid.scale.set(.64+fill*.36,fill,.64+fill*.36);
    if(mix.hex) sprayer.fluid.material.color.set(mix.hex);
    cupMix.blend.value=mix.progress;
    const stirring=(1-ease((mix.progress-.86)/.14))*ease(mix.progress/.24);
    sprayer.fluid.rotation.y=mix.angle*1.8;
    sprayer.fluid.rotation.z=Math.sin(mix.angle*2.1)*.05*stirring;
    const capOpen=coating ? 1-ease(sprayTime/.17) : 1;
    sprayer.capPivot.rotation.z=-1.61*capOpen;
    if(time===1) pour=null;
  }

  function draw(timestamp) {
    frame=0;
    if (canvas.clientWidth<2 || canvas.clientHeight<2 || document.hidden) return;
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const aspect=width/height;
    if(width!==drawnWidth || height!==drawnHeight) {
      renderer.setSize(width,height,false);
      drawnWidth=width;
      drawnHeight=height;
    }
    if(camera.aspect!==aspect) {
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
    }
    dispenser.bottle.visible=stream.visible=false;
    scene.background.copy(boothBackdrop);
    scene.fog.color.copy(boothBackdrop);
    scene.environmentIntensity=.94;
    lamps.hemi.intensity=.36;
    lamps.key.intensity=2.08;
    lamps.key.color.copy(cleanKey);
    lamps.rim.intensity=1.40;
      camera.position.set(4.05,2.03,5.38);
      camera.lookAt(.40,.69,-.07);
    if(spin!==spinGoal) {
      const elapsed=lastSpinFrame ? Math.min(45,timestamp-lastSpinFrame) : 16;
      spin+= (spinGoal-spin)*(1-Math.exp(-elapsed/51));
      if(Math.abs(spinGoal-spin)<.002) spin=spinGoal;
      lastSpinFrame=timestamp;
    }
    pivot.rotation.y=spin-.24;
    spray.visible=false;
    if(coating) {
      const t=Math.min(1,(timestamp-coating.start)/sprayDuration);
      coverage.value=ease((t-.22)/.56);
      const reach=ease((t-.09)/.21)*(1-ease((t-.78)/.22));
      const flare=ease((t-.20)/.09)*(1-ease((t-.72)/.15));
      sprayer.gun.position.set(gunRest.x-.49*reach,gunRest.y+.30*reach,gunRest.z+.24*reach);
      sprayer.gun.rotation.y=-.15-.13*reach+.28*reach*t;
      sprayer.trigger.rotation.z=.23*flare;
      spray.visible=flare>.01;
      spray.material.opacity=.52*flare;
      sprayer.gun.updateWorldMatrix(true,false);
      sprayer.gun.localToWorld(muzzle.set(-.592,.75,0));
      sprayDirection.set(-1,0,0).transformDirection(sprayer.gun.matrixWorld);
      for(let i=0;i<motes.length;i++) {
        const mote=motes[i];
        const step=(mote.step+t*4.1)%1;
        const spread=step*.39*mote.ring;
        positions[i*3]=muzzle.x+sprayDirection.x*step*1.92;
        positions[i*3+1]=muzzle.y+Math.cos(mote.angle)*spread;
        positions[i*3+2]=muzzle.z+sprayDirection.z*step*1.92+Math.sin(mote.angle)*spread;
      }
      mist.attributes.position.needsUpdate=true;
      if(t===1) {
        const complete=coating.complete;
        coating=null;
        queueMicrotask(complete);
      }
    }
    updateSprayCup(timestamp);
    renderer.render(scene,camera);
    if(pour || queuedPour || coating || spin!==spinGoal) invalidate();
  }

  function invalidate() {
    if (!frame) frame=requestAnimationFrame(draw);
  }

  function reportSceneStatus() {
    report(contextPaused ? "3D paused. Color tools are available." : vehicleMessage, !contextPaused && !requested && !!vehicleMessage);
  }

  async function selectCar(id) {
    if (requested===id) return;
    requested=id;
    if(active) {
      pivot.remove(active);
      active=null;
    }
    vehicleMessage='Loading 3D vehicle…';
    reportSceneStatus();
    try {
      const spec=vehicles[id];
      if (!models.has(id)) models.set(id,loader.loadAsync(spec.path).then(gltf=>prepareVehicle(gltf.scene, spec, coat)).catch(error=>{
        models.delete(id);
        throw error;
      }));
      const car=await models.get(id);
      if(requested!==id) return;
      active=car;
      pivot.add(active);
      // 车模就绪时异步准备调色杯材质，避免第一滴颜料触发同步着色器编译。
      renderer.compileAsync(sprayer.fluid,camera,scene).catch(()=>{});
      vehicleMessage='';
      reportSceneStatus();
      invalidate();
    } catch {
      if(requested!==id) return;
      requested='';
      vehicleMessage='3D unavailable · Color preview';
      reportSceneStatus();
    }
  }

  new ResizeObserver(invalidate).observe(canvas);
  document.addEventListener('visibilitychange',invalidate);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    contextPaused=true;
    reportSceneStatus();
    if(coating) {
      const complete=coating.complete;
      coating=null;
      complete();
    }
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    contextPaused=false;
    reportSceneStatus();
    invalidate();
  });
  invalidate();
  function cancelCarEffects() {
    pour=null;
    queuedPour=null;
    coating=null;
    coverage.value=1;
    sprayer.gun.position.copy(gunRest);
    sprayer.gun.rotation.y=-.15;
    sprayer.trigger.rotation.z=0;
    invalidate();
  }
  return {
    mix(state) { mix=state; invalidate(); },
    selectCar,
    carReady() {return Boolean(active) && !contextPaused;},
    cancelCarEffects,
    finishPour() {
      // 提交后按完整配方混合，合并尚未播放的逐滴动画。
      pour=null;
      queuedPour=null;
      invalidate();
    },
    pourPigment(index) {
      // 配方已经包含每一滴。连续点按只保留最后一次待播动作，缩短当前动作的收尾。
      if(pour) {
        const elapsed=Math.max(0,performance.now()-pour.start);
        pour.duration=Math.min(pour.duration,elapsed+110);
      }
      queuedPour={index,duration:pour||queuedPour?360:790};
      invalidate();
    },
    rotate(amount,animate=false) {
      spinGoal+=amount;
      if(!animate) spin=spinGoal;
      lastSpinFrame=0;
      invalidate();
    },
    setCarTarget(hex) {
      coat.color.set(hex);
      spin=spinGoal=0;
      cancelCarEffects();
    },
    sprayCar(hex,complete) {
      if(contextPaused) {
        complete();
        return;
      }
      previousCoat.value.copy(coat.color);
      coat.color.set(hex);
      spray.material.color.set(hex);
      coverage.value=0;
      coating={start:performance.now(),complete};
      invalidate();
    },
  };
}

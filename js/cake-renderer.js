import { outline } from './outline.js';
import { colours, dripColours as glazes } from './config.js';
import { writingColour } from './lettering.js';
import { drawCanvasCutaway } from './canvas-cutaway.js';
import {sprinkleBrush} from './sprinkle-brush.js';
import {
  drawTopping,
  radius,
  spacing
} from './toppings.js';

const tau = Math.PI * 2;
function shapePath(points) {
  const path = new Path2D();
  for (const p of points) path.lineTo(p.u, p.v);
  path.closePath();
  return path;
}

// Intersect a vertical line with the projected outline. The closest crossing
// identifies the visible side even when the heart is turned sideways.
function edgeAt(points, u) {
  let hit;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    if ((a.u <= u) === (b.u <= u)) return;
    const f = (u - a.u) / (b.u - a.u);
    const v = a.v + (b.v - a.v) * f;
    if (hit && hit.v > v) return;
    hit = { u, v, x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
  });
  return hit;
}

// The same normalized tier coordinates travel between WebGL, Canvas and shared links.
export function createCanvasScene(host, place, move, reject) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.setAttribute('role', 'img');
  host.replaceChildren(canvas);
  let state, mode, start, layers, pitch, vertical, frame, centre, scale;
  let filmShot;
  let savedAngle;

  let angle = 0;

  let sliceProfile = null;
  let sliceProgress = 0;
  let sliceView = null;

  let points = [];
  const at = (x, z, r, y) => ({
    x, z,
    u: 300 + (x * Math.cos(angle) - z * Math.sin(angle)) * r,
    v: y + (z * Math.cos(angle) + x * Math.sin(angle)) * r * pitch
  });

  function ball(x, y, r, colour, aspect = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, aspect);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fillStyle = colour;
    ctx.fill();
    const light = ctx.createRadialGradient(-r*.32, -r*.4, 0, 0, 0, r);
    light.addColorStop(0,'#ffffff99');
    light.addColorStop(.5,'#ffffff00');
    light.addColorStop(1,'#45142455');
    ctx.fillStyle = light;
    ctx.fill();
    ctx.restore();
  }

  function layer(tier, r, bottom, h) {
    const y = bottom - vertical*h;
    const shape = outline(state.shape, 1);
    const ring = shape.getSpacedPoints(200).map(p => at(p.x, -p.y, r, y));
    const path = shapePath(ring);
    const a = state.appearance;
    const frosting = a.icingColour || colours[state.colour];
    const glaze = glazes[state.finish] && (a.dripColour || glazes[state.finish]);
    const cap = glaze || frosting;
    const height = bottom - y;
    const side = ctx.createLinearGradient(300-r,0,300+r,0);
    for (const [s,c] of [[0,'#3d0b243d'],[.26,'#ffffff33'],[.54,'#ffffff02'],[.93,'#3c0f2547'],[1,'#48132536']]) side.addColorStop(s,c);
    const pointsBelow = ring.map(p=>({u:p.u,v:p.v+height}));
    ctx.save();
    ctx.fillStyle = frosting;
    ctx.shadowColor = '#45203235';
    ctx.shadowBlur = 17*scale;
    ctx.shadowOffsetY = 6*scale;
    ctx.fill(shapePath(pointsBelow));
    ctx.restore();

    // Sweep the silhouette between top and bottom and shade the outside once.
    // Give each side quad the same winding as the top so overlapping edges
    // of the heart form a union. Cost depends on the outline, never the height.
    const face = new Path2D(path);
    const winding = Math.sign(ring.reduce((sum, p, i) => {
      const q = ring[(i + 1) % ring.length];
      return sum + p.u * q.v - q.u * p.v;
    }, 0));
    for (let i = 0; i < ring.length && height > 0; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      const [a, b] = (q.u - p.u) * winding > 0 ? [p, q] : [q, p];
      face.moveTo(a.u, a.v);
      face.lineTo(b.u, b.v);
      face.lineTo(b.u, b.v + height);
      face.lineTo(a.u, a.v + height);
      face.closePath();
    }
    ctx.fillStyle = frosting;
    ctx.fill(face);
    ctx.fillStyle = side;
    ctx.fill(face);

    if (glaze && height>1) {
      // Soft shoulders at the rim narrow into irregular rounded drops.
      const count = tier ? 17 : 24;
      const drops = Array.from({length: count}, (_, i) => ({
        centre: (i + .5 + .23 * Math.sin(i * 17 + tier)) / count,
        width: (0.105 + 0.036 * Math.sin(i * 7.13)) / count,
        depth: .12 + .27 * Math.abs(Math.cos(i * 1.97 + tier))
      }));
      const edge = shape.getSpacedPoints(460).map((p, index) => {
        const q = at(p.x, -p.y, r, y);
        const along = index / 460;
        let depth = .054 + .008 * Math.cos(along * tau * 8);
        for (const drop of drops) {
          const diff = Math.abs(along - drop.centre);
          const t = Math.min(diff, 1 - diff) / drop.width;
          depth += drop.depth * (.8 * Math.exp(-t*t) + .2 * Math.exp(-t*t*.16));
        }
        return { u: q.u, v: q.v + depth * height };
      });
      ctx.fillStyle = glaze;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = glaze;
      ctx.lineWidth = 4;
      const flow = shapePath(edge);
      ctx.fill(flow);
      ctx.stroke(flow);
      ctx.strokeStyle = '#ffffff25';
      ctx.lineWidth = 1;
      ctx.stroke(flow);
    }
    ctx.fillStyle=cap;
    ctx.fill(path);
    const light=ctx.createLinearGradient(300-r,y-r*pitch,300+r,y+r*pitch);
    light.addColorStop(0,'#ffffff69');
    light.addColorStop(1,'#ffffff00');
    ctx.fillStyle=light;
    ctx.fill(path);
    ctx.strokeStyle='#fff6ea77';
    ctx.lineWidth=1;
    ctx.stroke(path);
    if (state.finish==='Piping') {
      const icing = a.pipingColour || frosting;
      for (const p of ring.filter((_,i)=>i%4===0).sort((a,b)=>a.v-b.v)) {
        if (height>1 && edgeAt(ring,p.u)?.v<=p.v+1) ball(p.u,p.v+height-4,5.6,icing,.8);
        ball(p.u,p.v,9.5,icing,.89);
      }
    }
    const info = { tier, r, y, height, ring, path, face };
    layers.push(info);

    state.placements.forEach((p,index) => {
      if (p.tier!==tier) return;
      const q = at(p.x,p.z,r,y+height*(1-p.y));
      const side = p.surface==='side';
      if (side && (!height || edgeAt(ring,q.u)?.v > q.v-height*(1-p.y)+4)) return;
      const { u:x, v:z } = q;
      points.push({x, z, index});
      ctx.save();
      ctx.translate(x,z);
      ctx.shadowColor='#4a1c2140';ctx.shadowBlur=3*scale;ctx.shadowOffsetY=2*scale;
      drawTopping(ctx, p, index, a, angle, pitch);

      if (p.type==='Cherries') {
        ball(0,-6,11,a.cherryColour||'#8f1223');
        ctx.beginPath();ctx.moveTo(0,-13);ctx.quadraticCurveTo(0,-24,9,-27);
        ctx.strokeStyle='#51491e';ctx.lineWidth=1.8;ctx.stroke();
      } else if (p.type==='Candles') {
        ctx.fillStyle=a.candleColour||'#fff0cf';
        ctx.fillRect(-4,-5-vertical*35,8,6+vertical*35);
        ctx.fillStyle='#43262f';ctx.fillRect(-1,-10-vertical*35,2,7);
      } else if (p.type === 'Pearls') {
        ball(
          0,
          0,
          4.6,
          a.pearlColour || '#fff2db'
        );
      }
      ctx.restore();
    });
    if (tier===+(state.tiers==='Two') && state.message) {
      ctx.save();ctx.translate(300,y);ctx.scale(1,Math.max(.58,pitch));
      ctx.font='italic 24px Georgia, serif';ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.fillStyle = writingColour(state);
      ctx.fillText(state.message,0,0,r*1.36);
      ctx.restore();
    }
    return y;
  }

  function draw() {
    if (!state) return;
    points=[];layers=[];
    const two=state.tiers==='Two';
    pitch = mode === 'write' ? 1 : mode === 'decorate' ? .78 : mode === 'side' ? .23 : .47;
    if (filmShot) {
      pitch = filmShot.pitch;
    }
    vertical=Math.sqrt(1-pitch*pitch);
    centre = Math.min(450 - 222 * pitch - 5, 230 + (two ? 113 : 78) * vertical);
    scale=Math.min(canvas.width/600,canvas.height/460);
        if (filmShot) {
      scale *= filmShot.zoom;

      centre =
        230 +
        (two ? 170 : 111) *
        vertical *
        filmShot.focus;
    }
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.scale(scale,scale);ctx.translate(-300,-230);
    const plateY=centre+5, size=222;
    ctx.save();
    ctx.fillStyle='#fffaf0';ctx.shadowBlur=19*scale;ctx.shadowColor='#4813262e';
    ctx.shadowOffsetY=10*scale;
    ctx.beginPath();ctx.ellipse(300,plateY,size,size*pitch,0,0,tau);ctx.fill();
    ctx.restore();
    ctx.strokeStyle='#9b664b55';ctx.lineWidth=2;ctx.stroke();
    // Render the selected cake with its interior when revealed.
if (sliceProfile && sliceProgress > 0) {

  drawCanvasCutaway(
    ctx,
    state,
    sliceProfile,
    sliceProgress,
    {
      angle,
      centre,
      pitch,
      vertical
    },
    ball
  );

} else {

  // Standard complete cake.
  const top = layer(
    0,
    159,
    centre,
    two ? 87 : 111
  );

  if (two) {
    layer(1, 108, top, 83);
  }
}

// Accessible preview description.
canvas.setAttribute(
  'aria-label',

  state.tiers +
  ' tier ' +
  state.shape.toLowerCase() +
  ' cake, ' +
  state.finish +
  ', ' +
  state.placements.length +

  (
    state.placements.length === 1
      ? ' decoration.'
      : ' decorations.'
  ) +

  (
    sliceProfile
      ? ` Slice ${Math.round(sliceProgress * 100)} percent revealed.`
      : ''
  )
);
  }
  function cursor(e) {
    const rect=canvas.getBoundingClientRect();
    return { u:300+(e.clientX-rect.left-rect.width/2)*canvas.width/rect.width/scale,
             v:230+(e.clientY-rect.top-rect.height/2)*canvas.height/rect.height/scale };
  }
  function deposit(e, index, stroke) {
  const fail = message =>
    stroke ? message : reject(message);
    const {u,v}=cursor(e);
    const type=state.placements[index]?.type || state.topping;
    if (!radius[type]) return fail('Choose a decoration first.');
    ctx.save();ctx.resetTransform();
    const tier=[...layers].reverse().find(t=>ctx.isPointInPath(t.face,u,v));
    const isTop=tier && ctx.isPointInPath(tier.path,u,v);
    ctx.restore();
    if (!tier || isTop===(mode==='side')) return fail(mode==='side'?'Tap a visible side of the cake.':'Tap a flat top surface.');
    const {r,ring,height}=tier;
    const a=(u-300)/r, b=(v-tier.y)/r/pitch;
    let x=a*Math.cos(angle)+b*Math.sin(angle), z=b*Math.cos(angle)-a*Math.sin(angle);
    let y=1, nx=0, nz=0;
    if (isTop) {
      const margin=(radius[type]+(state.finish === 'Piping' ? .11 : .035))*106/r;
      if (ring.some(p=>Math.hypot(x-p.x,z-p.z)<margin)) return fail('Keep the rim clear.');
      if (state.message.trim() && tier===layers.at(-1) && Math.abs(x)<.7+margin/2 && Math.abs(z)<.263+margin/2) return fail('Leave room for the message.');
      if (tier!==layers.at(-1) && layers[1].ring.some(p=>Math.hypot(x-p.x*.68,z-p.z*.68)<margin+.035)) return fail('Keep the upper tier clear.');
    } else {
      if (!['Pearls','Sprinkles'].includes(type))
      return fail(
        'For side details, choose pearls or sprinkles.'
      );
      const near=edgeAt(ring,u);
      if (!near) return;
      x=near.x;z=near.z;y=1-(v-near.v)/height;
      if (y<.19 || y>(glazes[state.finish] ? .4 : .74)) return fail('Place details away from borders and drips.');
      const length=Math.hypot(x,z);
      nx=x/length;nz=z/length;
    }
    if(state.placements.some((p,i)=>i!==index && p.tier===tier.tier &&
      Math.hypot((x-p.x)*r,(z-p.z)*r,(y-p.y)*height)<106 * spacing(p.type, type))) return fail('Leave space between decorations.');
    const placement={tier:tier.tier, surface:isTop?'top':'side', y, nx, nz};
    if (index === undefined) {
      place(x, z, placement, stroke);
    } else {
      move(index, x, z, placement);
    }
  }
  // Continuous sprinkle painting

const paint = sprinkleBrush(
  canvas,

  (event, stroke) => {
    if (
      (
        mode === 'decorate' ||
        mode === 'side'
      ) &&
      state.topping === 'Sprinkles'
    ) {
      return deposit(
        event,
        undefined,
        stroke
      );
    }
  },

  reject
);

canvas.addEventListener(
  'pointerdown',
  event => {
    if (!event.isPrimary) return;

    const { u, v } = cursor(event);

    const point = points.find(
      item =>
        Math.hypot(
          item.x - u,
          item.z - v
        ) < 15
    );

    if (
      !point &&
      state.topping === 'Sprinkles' &&
      (
        mode === 'decorate' ||
        mode === 'side'
      )
    ) {
      return paint(event);
    }

    canvas.setPointerCapture(
      event.pointerId
    );

    start = {
      x: event.clientX,
      y: event.clientY,
      angle,
      index: point?.index
    };
  }
);
  canvas.addEventListener('pointermove',e=>{
    if (!start || !e.isPrimary || mode!=='rotate') return;
    angle=start.angle+(e.clientX-start.x)/90;
    if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw();});
  });
  canvas.addEventListener('pointerup',e=>{
    if (!start || !e.isPrimary) return;
    const p=start;start=null;
    if (mode!=='decorate' && mode!=='side') return;
    if (p.index!==undefined && Math.hypot(e.clientX-p.x,e.clientY-p.y)<3) return;
    deposit(e,p.index);
  });
  canvas.addEventListener('pointercancel',()=>{start=null;});
    // ==========================================
  // RESPONSIVE CANVAS
  // ==========================================

  function resize() {
    const pixelRatio = Math.min(
      2,
      window.devicePixelRatio || 1
    );

    canvas.width = Math.max(
      1,
      host.clientWidth * pixelRatio
    );

    canvas.height = Math.max(
      1,
      host.clientHeight * pixelRatio
    );

    draw();
  }

  new ResizeObserver(resize).observe(host);

  resize();

  // ==========================================
  // PUBLIC CAKE RENDERER CONTROLS
  // ==========================================

  return {
  resize,

  film(shot) {
    if (shot && !filmShot) {
      savedAngle = angle;
    }

    filmShot = shot;

    angle = shot
      ? shot.angle
      : savedAngle;

    draw();
  },

    // The software renderer supports rotation.
    sliceZoom: false,

    // ========================================
    // BEGIN SLICE REVEAL
    // ========================================

    beginSlice(profile) {
      if (sliceProfile) {
  return false;
}

      // Remember the current studio view.
      sliceView = {
        mode,
        angle
      };

      sliceProfile = profile;
      sliceProgress = 0;

      mode = 'rotate';

      host.dataset.mode = mode;

      draw();

      return true;
    },

    // ========================================
    // ANIMATE SLICE SEPARATION
    // ========================================

    setSlice(value) {
      sliceProgress = Math.max(
        0,
        Math.min(1, value)
      );

      draw();
    },

    // ========================================
    // RETURN THE CAKE TO THE STUDIO
    // ========================================

    endSlice({ keepView = false } = {}) {
      if (!sliceView) return;

      mode = sliceView.mode;

      // Preserve the user's rotation when closing.
      if (!keepView) {
        angle = sliceView.angle;
      }

      host.dataset.mode = mode;

      sliceView = null;
      sliceProfile = null;
      sliceProgress = 0;

      draw();
    },

    // ========================================
    // UPDATE CAKE DESIGN
    // ========================================

    update(next) {
      state = next;
      draw();
    },

    // ========================================
    // CHANGE VIEWING MODE
    // ========================================

    view(next) {
      mode = next;

      host.dataset.mode = mode;

      if (mode === 'write') {
        angle = 0;
      }

      draw();
    },

    // ========================================
    // CAPTURE FOR PDF EXPORT
    // ========================================

    capture() {
      return canvas.toDataURL('image/png');
    }

  };
}
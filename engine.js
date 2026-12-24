/* Dream Room engine: a small dependency-free WebGL room renderer */
(function () {
  'use strict';
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // part: [shape, x, y, z, width, height, depth, colour]  (y = bottom; 'b' box, 'c' cylinder)
  // colour 'A' = the item's accent colour, 'G' = gold, 'L' = glowing shade
  const WOOD = '#6b4a32', DARK = '#1d1b19', LINEN = '#e9e3d8';
  const CATALOG = {
    sofa: { name: 'Sofa', accent: '#cfc6b6', parts: [['b',0,.12,0,2.2,.3,.95,'A'],['b',0,.42,-.36,2.2,.5,.23,'A'],['b',-1,.42,.08,.2,.24,.79,'A'],['b',1,.42,.08,.2,.24,.79,'A'],['b',-.45,.42,.1,.88,.14,.72,'A'],['b',.45,.42,.1,.88,.14,.72,'A'],['b',-.62,.56,-.17,.42,.34,.14,'G'],['b',0,0,0,2.1,.12,.85,DARK]] },
    armchair: { name: 'Armchair', accent: '#8a6f4d', parts: [['b',0,.16,0,.9,.28,.85,'A'],['b',0,.44,-.33,.9,.52,.2,'A'],['b',-.38,.44,.08,.15,.22,.68,'A'],['b',.38,.44,.08,.15,.22,.68,'A'],['c',-.36,0,-.32,.06,.16,.06,'G'],['c',.36,0,-.32,.06,.16,.06,'G'],['c',-.36,0,.32,.06,.16,.06,'G'],['c',.36,0,.32,.06,.16,.06,'G']] },
    coffee: { name: 'Coffee table', accent: '#e6e1d8', parts: [['c',0,.36,0,1,.07,1,'A'],['c',0,.03,0,.18,.33,.18,'G'],['c',0,0,0,.6,.04,.6,'G']] },
    bed: { name: 'Bed', accent: '#a4896a', parts: [['b',0,.08,0,1.9,.26,2.2,DARK],['b',0,.34,.04,1.8,.22,2.08,LINEN],['b',0,.56,.42,1.84,.07,1.34,'A'],['b',-.45,.56,-.72,.68,.17,.42,LINEN],['b',.45,.56,-.72,.68,.17,.42,LINEN],['b',0,0,-1.14,2.15,1.25,.14,'A'],['b',0,.63,.85,1.85,.05,.35,'G']] },
    nightstand: { name: 'Nightstand', accent: WOOD, parts: [['b',0,.1,0,.55,.42,.45,'A'],['b',0,.36,.235,.2,.025,.02,'G'],['b',0,0,0,.45,.1,.35,DARK],['c',0,.52,0,.14,.22,.14,'G'],['c',0,.72,0,.32,.22,.32,'L']], light: .82 },
    wardrobe: { name: 'Wardrobe', accent: '#4a3628', parts: [['b',0,0,0,1.6,2.25,.6,'A'],['b',0,.05,.305,.015,2.15,.01,DARK],['b',-.09,.95,.32,.025,.45,.03,'G'],['b',.09,.95,.32,.025,.45,.03,'G']] },
    lamp: { name: 'Floor lamp', accent: '#f1dfbd', parts: [['c',0,0,0,.36,.04,.36,'G'],['c',0,.04,0,.035,1.5,.035,'G'],['c',0,1.45,0,.46,.34,.46,'L']], light: 1.55 },
    plant: { name: 'Plant', accent: '#4f6b45', parts: [['c',0,0,0,.42,.42,.42,'#b9a58a'],['c',0,.42,0,.05,.55,.05,WOOD],['b',0,.8,0,.45,.3,.45,'A'],['b',.16,1.02,.06,.36,.3,.34,'A'],['b',-.13,1.16,-.08,.32,.3,.32,'A']] },
    rug: { name: 'Rug', accent: '#b9a88c', flat: true, parts: [['b',0,0,0,2.8,.015,2,'A'],['b',0,.016,0,2.5,.002,1.7,LINEN],['b',0,.019,0,2.4,.002,1.6,'A']] },
    desk: { name: 'Desk', accent: WOOD, parts: [['b',0,.72,0,1.5,.06,.7,'A'],['b',-.68,0,0,.05,.72,.6,'G'],['b',.68,0,0,.05,.72,.6,'G'],['b',0,.78,-.2,.7,.4,.03,DARK],['b',0,.78,.1,.45,.015,.16,DARK]] },
    chair: { name: 'Chair', accent: '#2c2a28', parts: [['b',0,.44,0,.5,.08,.5,'A'],['b',0,.52,-.22,.5,.5,.06,'A'],['c',-.2,0,-.2,.04,.44,.04,'G'],['c',.2,0,-.2,.04,.44,.04,'G'],['c',-.2,0,.2,.04,.44,.04,'G'],['c',.2,0,.2,.04,.44,.04,'G']] },
    shelf: { name: 'Bookshelf', accent: '#3d2c20', parts: [['b',-.6,0,0,.05,2,.36,'A'],['b',.6,0,0,.05,2,.36,'A'],['b',0,0,0,1.2,.08,.36,'A'],['b',0,.65,0,1.2,.05,.36,'A'],['b',0,1.3,0,1.2,.05,.36,'A'],['b',0,1.95,0,1.2,.05,.36,'A'],['b',-.28,.7,0,.45,.34,.24,'G'],['b',.25,1.35,0,.4,.4,.24,LINEN],['c',.3,.7,0,.2,.4,.2,DARK]] },
    art: { name: 'Wall art', accent: '#2e3a45', wall: true, parts: [['b',0,1.25,0,1.3,.95,.05,'G'],['b',0,1.29,.028,1.22,.87,.01,'A'],['b',-.18,1.5,.038,.45,.45,.005,LINEN]] }
  };

  const I = (type, x, z, r, colour) => ({ type, x, z, r: r || 0, colour: colour || CATALOG[type].accent });
  const ROOMS = {
    living: () => [I('rug',0,0), I('sofa',0,-1.45), I('coffee',0,.05), I('armchair',-1.85,.15,Math.PI/2), I('lamp',1.75,-1.7), I('plant',-2.45,-1.95), I('art',0,-2.45)],
    bedroom: () => [I('rug',0,.45), I('bed',0,-1.25), I('nightstand',-1.4,-2.1), I('nightstand',1.4,-2.1), I('wardrobe',-2.65,.3,Math.PI/2), I('plant',2.45,-1.9), I('armchair',2.1,1,-2.2), I('art',0,-2.45)],
    study: () => [I('rug',0,0), I('desk',0,-1.7), I('chair',0,-.95,Math.PI), I('shelf',-2.75,-.6,Math.PI/2), I('armchair',1.8,.7,-2.3), I('lamp',2.4,.1), I('plant',2.4,-1.9)]
  };
  const STYLES = {
    'modern-luxury': { wall:'#3b3835', floor:'marble', floorColor:'#d8d3ca', accent:'#2b2927' },
    minimalist: { wall:'#e8e5df', floor:'concrete', floorColor:'#b7b3ac', accent:'#d9d4ca' },
    contemporary: { wall:'#8b8178', floor:'wood', floorColor:'#8a6444', accent:'#a4896a' },
    scandinavian: { wall:'#eee9df', floor:'wood', floorColor:'#c8a67c', accent:'#cfc6b6' },
    modern: { wall:'#d4d0c8', floor:'concrete', floorColor:'#8d8a85', accent:'#3a3836' },
    japandi: { wall:'#d9cfbd', floor:'wood', floorColor:'#b08d62', accent:'#8b8570' },
    industrial: { wall:'#8d5a45', floor:'concrete', floorColor:'#76726d', accent:'#5a3f2e' },
    bohemian: { wall:'#d8a676', floor:'carpet', floorColor:'#a9785a', accent:'#9b4f3b' },
    'art-deco': { wall:'#173d36', floor:'marble', floorColor:'#d5cbb8', accent:'#1f5a4c' },
    mediterranean: { wall:'#efe3cf', floor:'wood', floorColor:'#b26b47', accent:'#2f5f7a' },
    'modern-classic': { wall:'#b9b2a6', floor:'wood', floorColor:'#6d4a33', accent:'#43495a' }
  };

  function box() {
    const v = [];
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(n => {
      const u = n[0] ? [0,1,0] : [1,0,0], w = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]];
      [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(([a,b]) => {
        const p = [0,1,2].map(i => (n[i] + u[i]*a + w[i]*b) / 2);
        v.push(p[0], p[1] + .5, p[2], ...n);
      });
    });
    return v;
  }
  function cylinder(s = 28) {
    const v = [];
    for (let i = 0; i < s; i++) {
      const a = i / s * 6.28318, b = (i + 1) / s * 6.28318;
      const A = [Math.cos(a)/2, Math.sin(a)/2], B = [Math.cos(b)/2, Math.sin(b)/2];
      const side = (p, y) => v.push(p[0], y, p[1], p[0]*2, 0, p[1]*2);
      side(A,0); side(B,0); side(B,1); side(A,0); side(B,1); side(A,1);
      [[1,1],[0,-1]].forEach(([y,n]) => [[0,0],A,B].forEach(p => v.push(p[0], y, p[1], 0, n, 0)));
    }
    return v;
  }

  const VS = `attribute vec3 p,n; uniform mat4 vp; uniform vec3 pos,size; uniform float rot; varying vec3 W,N,Q;
  vec3 turn(vec3 v){float c=cos(rot),s=sin(rot);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
  void main(){Q=p; W=pos+turn(p*size); N=turn(n/size); gl_Position=vp*vec4(W,1.);}`;
  const FS = `precision mediump float; varying vec3 W,N,Q; uniform vec3 col,warm,eye; uniform float bright,mode,glow; uniform vec4 L0,L1,L2,L3;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 point(vec4 l,vec3 n){vec3 d=l.xyz-W;float r=length(d);return warm*l.w*max(dot(n,d/r),0.)/(1.+.35*r*r);}
  void main(){
    if(mode>4.5){float a=1.-smoothstep(.15,.5,length(Q.xz));gl_FragColor=vec4(0.,0.,0.,a*.45);return;}
    vec3 n=normalize(N),c=col;
    if(mode>.5&&mode<1.5){float row=floor(W.x/.22);float g=noise(vec2(W.x*38.,W.z*2.5+row*7.));c*=.82+.22*h(vec2(row,floor(W.z/1.4+row*.37)))+.1*g;if(fract(W.x/.22)<.025)c*=.65;}
    else if(mode<2.5&&mode>1.5){float v=abs(noise(W.xz*1.7+noise(W.xz*4.)*1.4)-.5);c=mix(c*.68,c,smoothstep(0.,.07,v));if(fract(W.x/1.2)<.006||fract(W.z/1.2)<.006)c*=.8;}
    else if(mode<3.5&&mode>2.5){c*=.88+.16*noise(W.xz*3.)+.06*noise(W.xz*30.);}
    else if(mode>3.5){c*=.85+.3*noise(W.xz*55.);}
    vec3 light=vec3(.34)+vec3(.3)*max(dot(n,normalize(vec3(.35,.8,.55))),0.);
    light+=point(L0,n)+point(L1,n)+point(L2,n)+point(L3,n);
    vec3 o=c*light*bright;
    if(mode>1.5&&mode<2.5)o+=.16*pow(max(dot(reflect(normalize(W-eye),n),normalize(vec3(-.3,.6,-.6))),0.),12.);
    o=mix(o,col*warm*1.25,glow);
    gl_FragColor=vec4(o,1.);
  }`;

  function perspective(f, a, n, z) { const t = 1/Math.tan(f/2); return [t/a,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0]; }
  const sub = (a,b) => a.map((v,i) => v-b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v/l); };
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function mul(a,b) { const o = new Array(16); for (let c=0;c<4;c++) for (let r=0;r<4;r++) o[c*4+r] = [0,1,2,3].reduce((s,k) => s + a[k*4+r]*b[c*4+k], 0); return o; }

  class Room {
    constructor(canvas) {
      const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
      if (!gl) throw new Error('WebGL unavailable');
      this.canvas = canvas; this.gl = gl;
      this.W = 6.4; this.D = 5.2; this.H = 2.9;
      this.state = { room: 'bedroom', items: ROOMS.bedroom(), wall: '#8b8178', floor: 'wood', floorColor: '#8a6444', bright: 1, warmth: .6, lamps: true };
      this.cam = { yaw: .55, pitch: .55, dist: 9, mode: 'orbit' };
      this.selected = -1;
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, src]) => {
        const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(prog, s);
      });
      gl.linkProgram(prog); gl.useProgram(prog);
      this.u = {};
      ['vp','pos','size','rot','col','warm','eye','bright','mode','glow','L0','L1','L2','L3'].forEach(n => this.u[n] = gl.getUniformLocation(prog, n));
      this.attr = ['p','n'].map(n => { const a = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(a); return a; });
      this.mesh = {};
      [['b', box()], ['c', cylinder()]].forEach(([k, v]) => {
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        this.mesh[k] = { buf, n: v.length / 6 };
      });
      gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      new ResizeObserver(() => this.render()).observe(canvas);
    }

    applyStyle(key) {
      const s = STYLES[key]; if (!s) return;
      Object.assign(this.state, { wall: s.wall, floor: s.floor, floorColor: s.floorColor });
      this.state.items.forEach(i => { if (['sofa','armchair','bed','chair'].includes(i.type)) i.colour = s.accent; });
      this.render();
    }

    basis() {
      const c = this.cam, asp = (this.canvas.clientWidth || 1) / (this.canvas.clientHeight || 1);
      let eye, target, fov = .75;
      if (c.mode === 'walk') {
        eye = [0, 1.55, this.D/2 - .25]; fov = 1.15;
        target = [eye[0] - Math.sin(c.yaw), eye[1] - Math.tan(c.pitch - .5) , eye[2] - Math.cos(c.yaw)];
      } else {
        const pitch = c.mode === 'top' ? 1.5 : c.pitch, yaw = c.mode === 'top' ? 0 : c.yaw;
        const d = c.dist * Math.max(1, 1.25 / asp);
        target = [0, .7, 0];
        eye = [Math.sin(yaw)*Math.cos(pitch)*d, .7 + Math.sin(pitch)*d, Math.cos(yaw)*Math.cos(pitch)*d];
      }
      const f = norm(sub(target, eye)), r = norm(cross(f, [0,1,0])), u = cross(r, f);
      return { eye, f, r, u, fov, asp };
    }

    draw(shape, pos, size, rot, colour, mode = 0, glow = 0) {
      const gl = this.gl, m = this.mesh[shape];
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
      this.attr.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, i*12));
      gl.uniform3fv(this.u.pos, pos); gl.uniform3fv(this.u.size, size); gl.uniform1f(this.u.rot, rot);
      gl.uniform3fv(this.u.col, hex(colour)); gl.uniform1f(this.u.mode, mode); gl.uniform1f(this.u.glow, glow);
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }

    render() {
      const gl = this.gl, c = this.canvas, s = this.state, ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(c.clientWidth * ratio), h = Math.round(c.clientHeight * ratio);
      if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(.047, .047, .047, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const b = this.basis(), e = b.eye;
      const view = [b.r[0],b.u[0],-b.f[0],0, b.r[1],b.u[1],-b.f[1],0, b.r[2],b.u[2],-b.f[2],0, -dot(b.r,e),-dot(b.u,e),dot(b.f,e),1];
      gl.uniformMatrix4fv(this.u.vp, false, new Float32Array(mul(perspective(b.fov, b.asp, .1, 80), view)));
      const t = s.warmth;
      gl.uniform3f(this.u.warm, 1, .97 - .17*t, .95 - .4*t); gl.uniform1f(this.u.bright, s.bright); gl.uniform3fv(this.u.eye, e);
      const lights = [[0, this.H - .3, 0, s.lamps ? .9 : .25]];
      s.items.forEach(i => { const d = CATALOG[i.type]; if (d.light && s.lamps && lights.length < 4) lights.push([i.x, d.light, i.z, .7]); });
      for (let i = 0; i < 4; i++) gl.uniform4fv(this.u['L'+i], lights[i] || [0,9,0,0]);

      const { W, D, H } = this, top = this.cam.mode === 'top';
      const floorMode = { wood: 1, marble: 2, concrete: 3, carpet: 4 }[s.floor];
      this.draw('b', [0,-.12,0], [W,.12,D], 0, s.floorColor, floorMode);
      // a wall is hidden while the camera is outside it, so the room stays visible
      const walls = [[e[2] >= -D/2, [0,0,-D/2-.06], [W+.24,H,.12]], [e[2] <= D/2, [0,0,D/2+.06], [W+.24,H,.12]],
                     [e[0] >= -W/2, [-W/2-.06,0,0], [.12,H,D]], [e[0] <= W/2, [W/2+.06,0,0], [.12,H,D]]];
      walls.forEach(([show, pos, size], n) => { if (show) {
        this.draw('b', pos, size, 0, s.wall);
        const skirt = n < 2 ? [W,.09,.02] : [.02,.09,D];
        this.draw('b', [n < 2 ? 0 : pos[0] + (n === 2 ? .07 : -.07), 0, n < 2 ? pos[2] + (n ? -.07 : .07) : 0], skirt, 0, '#C9A45C');
      }});
      if (this.cam.mode === 'walk') this.draw('b', [0,H,0], [W,.1,D], 0, '#f2eee6');

      gl.enable(gl.BLEND); gl.depthMask(false);
      s.items.forEach(i => { const d = CATALOG[i.type]; if (!d.flat && !d.wall) { const [bw,,bd] = this.bounds(i.type); this.draw('b', [i.x,.006,i.z], [bw*1.5,.001,bd*1.5], i.r, '#000000', 5); } });
      gl.disable(gl.BLEND); gl.depthMask(true);

      s.items.forEach((i, n) => {
        const d = CATALOG[i.type];
        if (d.wall && !top && !walls[this.wallOf(i)][0]) return;
        const cs = Math.cos(i.r), sn = Math.sin(i.r);
        d.parts.forEach(([shape, x, y, z, pw, ph, pd, col]) => {
          const colour = col === 'A' ? i.colour : col === 'G' ? '#C9A45C' : col === 'L' ? '#f6e6c4' : col;
          this.draw(shape, [i.x + cs*x + sn*z, y, i.z - sn*x + cs*z], [pw,ph,pd], i.r, colour, 0, col === 'L' && s.lamps ? .9 : 0);
        });
        if (n === this.selected) {
          const [bw,,bd] = this.bounds(i.type), hw = bw/2 + .08, hd = bd/2 + .08;
          [[0,hd,hw*2,.03],[0,-hd,hw*2,.03],[hw,0,.03,hd*2],[-hw,0,.03,hd*2]].forEach(([x,z,a,bz]) =>
            this.draw('b', [i.x + cs*x + sn*z, .03, i.z - sn*x + cs*z], [a,.02,bz], i.r, '#ffd57a', 0, 1));
        }
      });
    }

    wallOf(i) { return Math.abs(i.x)/this.W > Math.abs(i.z)/this.D ? (i.x < 0 ? 2 : 3) : (i.z < 0 ? 0 : 1); }

    bounds(type) {
      let x = 0, y = 0, z = 0;
      CATALOG[type].parts.forEach(p => { x = Math.max(x, Math.abs(p[1]) + p[4]/2); y = Math.max(y, p[2] + p[5]); z = Math.max(z, Math.abs(p[3]) + p[6]/2); });
      return [x*2, y, z*2];
    }

    ray(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect(), b = this.basis(), t = Math.tan(b.fov/2);
      const x = ((clientX - r.left)/r.width*2 - 1) * t * b.asp, y = (1 - (clientY - r.top)/r.height*2) * t;
      return { o: b.eye, d: norm([0,1,2].map(i => b.f[i] + b.r[i]*x + b.u[i]*y)) };
    }

    pick(clientX, clientY) {
      const { o, d } = this.ray(clientX, clientY);
      let best = -1, near = Infinity;
      this.state.items.forEach((i, n) => {
        const [w, h, depth] = this.bounds(i.type), cs = Math.cos(i.r), sn = Math.sin(i.r);
        const local = (x, z) => [cs*x - sn*z, sn*x + cs*z];
        const [ox, oz] = local(o[0]-i.x, o[2]-i.z), [dx, dz] = local(d[0], d[2]);
        let lo = 0, hi = Infinity;
        [[ox,dx,-w/2,w/2],[o[1],d[1],0,h],[oz,dz,-depth/2,depth/2]].forEach(([p,v,min,max]) => {
          const a = (min-p)/(v || 1e-6), c = (max-p)/(v || 1e-6);
          lo = Math.max(lo, Math.min(a,c)); hi = Math.min(hi, Math.max(a,c));
        });
        // rugs are picked only when nothing standing on them is hit
        const score = lo + (CATALOG[i.type].flat ? 100 : 0);
        if (lo <= hi && score < near) { near = score; best = n; }
      });
      return best;
    }

    floorPoint(clientX, clientY) {
      const { o, d } = this.ray(clientX, clientY);
      if (d[1] > -.02) return null;
      const t = -o[1]/d[1];
      return [o[0] + d[0]*t, o[2] + d[2]*t];
    }

    move(i, x, z) {
      const [w,,d] = this.bounds(i.type), turned = Math.abs(Math.sin(i.r)) > .7;
      const hw = (turned ? d : w)/2, hd = (turned ? w : d)/2, clamp = (v, m) => Math.max(-m, Math.min(m, v));
      i.x = clamp(x, this.W/2 - hw); i.z = clamp(z, this.D/2 - hd);
      if (CATALOG[i.type].wall) {
        const side = this.wallOf({ x, z });
        if (side === 0) { i.z = -this.D/2 + .03; i.r = 0; } else if (side === 1) { i.z = this.D/2 - .03; i.r = Math.PI; }
        else if (side === 2) { i.x = -this.W/2 + .03; i.r = Math.PI/2; } else { i.x = this.W/2 - .03; i.r = -Math.PI/2; }
      }
    }
  }

  window.DreamRoom = { Room, CATALOG, ROOMS, STYLES, item: I };
})();

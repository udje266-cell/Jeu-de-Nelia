/* La créature, l'œuf et le jardin en 3D, entièrement modélisés ici avec three.js.
   createWorld() renvoie de quoi piloter la scène depuis index.html. Lève une erreur si WebGL manque. */
function createWorld(calm){
  const T=THREE,PI=Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
  const col=h=>new T.Color(h),rnd=(a,b)=>a+Math.random()*(b-a);
  const canvas=document.createElement('canvas');
  const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio||1,2));
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.5,80);
  const amb=new T.HemisphereLight('#ffffff','#ffc9a8',1.9);scene.add(amb);
  const sun=new T.DirectionalLight('#fff4e2',2.3);sun.position.set(-5,9,8);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-4,near:1,far:26});sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  const rim=new T.DirectionalLight('#ffd9f0',1.1);rim.position.set(5,4,-6);scene.add(sun,rim);

  /* ---------- Fabrique de formes ---------- */
  const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.62,...o});
  const soft=()=>new T.MeshPhysicalMaterial({vertexColors:true,roughness:.7,sheen:.7,sheenRoughness:.5,sheenColor:col('#ffd2bd')});
  // déforme une sphère unité ; paint(p,u) donne la couleur de chaque point
  function blob(shape,paint,w=48,h=36){
    const g=new T.SphereGeometry(1,w,h),p=g.attributes.position,u=new T.Vector3(),q=new T.Vector3(),c=[];
    for(let i=0;i<p.count;i++){u.fromBufferAttribute(p,i);shape(u,q);p.setXYZ(i,q.x,q.y,q.z);if(paint){const k=paint(q,u);c.push(k.r,k.g,k.b)}}
    if(paint)g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.computeVertexNormals();
    // recoud la couture de la sphère
    const n=g.attributes.normal;for(let j=0;j<=h;j++){const a=j*(w+1),b=a+w,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
    return g;
  }
  const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o};
  const ball=(m,sx,sy,sz,x,y,z)=>{const o=mesh(BALL,m,x,y,z);o.scale.set(sx,sy,sz);return o};
  const BALL=new T.SphereGeometry(1,28,20);
  const CORAL=col('#ff8058'),DEEP=col('#ea5f3e'),CREAM=col('#ffe6d4'),PINK=col('#ff5468'),INNER=col('#ffc3aa');
  const M={ink:new T.MeshStandardMaterial({color:'#26121c',roughness:.18}),shine:new T.MeshBasicMaterial({color:'#fff'}),limb:mat('#fb7550'),foot:mat('#df5636'),mouth:mat('#8d2434'),tongue:mat('#ff7d8b'),
    stem:mat('#2f9a55'),leaf:mat('#4fc26d',{side:T.DoubleSide}),bud:mat('#ffcb2e'),petal:mat('#ffd23f'),white:mat('#ffffff'),core:mat('#ec6c4c')};

  // corps en poire : même silhouette que le dessin
  const bodyShape=(u,q)=>{const t=(u.y+1)/2,n=Math.abs(u.y),fat=n>.999?1:Math.pow(1-Math.pow(n,2.6),1/2.6)/Math.sqrt(1-n*n),k=(1-.24*smooth(.25,.95,t))*fat;return q.set(u.x*k,u.y*1.14+1.14,u.z*k*.9)};
  const front=(a,h)=>{const uy=h/1.14-1,r=Math.sqrt(1-uy*uy);return bodyShape(new T.Vector3(Math.sin(a)*r,uy,Math.cos(a)*r),new T.Vector3())};
  const cheekL=front(-.72,1.2),cheekR=front(.72,1.2);
  const bodyGeo=blob(bodyShape,(p,u)=>{
    const c=CORAL.clone().lerp(DEEP,.55*smooth(1.1,0,p.y)+.25*smooth(.2,-1,u.z));
    if(u.z>0){const e=Math.hypot(p.x/.64,(p.y-.55)/.62);c.lerp(CREAM,1-smooth(.93,1.02,e))}
    const k=Math.min(p.distanceTo(cheekL),p.distanceTo(cheekR));return c.lerp(PINK,.75*(1-smooth(.07,.2,k)));
  },128,96);
  const earGeo=blob((u,q)=>{const t=(u.y+1)/2,w=.36*(1-.5*t*t);return q.set(u.x*w,t*1.15,u.z*.15-.1*t*t+(u.z>0?-.09*(1-Math.min(1,Math.abs(u.x)*1.6))*smooth(0,.4,t):0))},
    (p,u)=>CORAL.clone().lerp(INNER,u.z>0?1-smooth(.5,.68,Math.hypot(u.x*1.05,(u.y+.15)*.72)):0),40,40);
  const leafGeo=blob((u,q)=>{const t=(u.x+1)/2;return q.set(t*.8,u.y*.035+.28*Math.sin(t*PI*.8)*t,u.z*.23*(1-.35*t)-.04)},null,28,18);

  const pivot=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
  function flower(parent,x,y,z,s,m=M.petal){
    const g=pivot(parent,x,y,z);g.scale.setScalar(s);
    for(let i=0;i<5;i++){const a=i/5*PI*2+PI/2,o=ball(m,.2,.25,.08,Math.cos(a)*.27,Math.sin(a)*.27,0);o.rotation.z=a-PI/2;o.rotation.x=0;g.add(o)}
    g.add(ball(M.core,.17,.17,.12,0,0,.05));return g;
  }

  /* ---------- Créature ---------- */
  function makeCreature(s){
    const g=new T.Group(),c={g,s,ears:[],arms:[],faces:{}};
    const e=[0,1.32,1.2,1.1,1.04,1][s],ear=[0,.5,.68,.86,1,1.08][s];
    const b=c.body=new T.Group();g.add(b);
    b.add(mesh(bodyGeo,soft()));
    for(const k of[-1,1]){
      const E=pivot(b,k*.4,1.86,-.05);E.rotation.z=-k*.36;E.scale.setScalar(ear);E.add(mesh(earGeo,soft()));c.ears.push(E);
      const A=pivot(b,k*.84,1.12,.16);A.add(ball(M.limb,.155,.33,.17,0,-.26,.02));c.arms.push(A);
      g.add(ball(M.foot,.3,.17,.38,k*.42,.13,.36));
    }
    // visages : un groupe par humeur
    const at=(a,h,out=.0)=>{const G=new T.Group(),p=front(a,h);G.position.copy(p);G.rotation.set(-.12,a*.92,0,'YXZ');G.translateZ(out);b.add(G);return G};
    const arc=(r,t,flip,len=PI)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,10,24,len),M.ink);o.rotation.z=(flip?PI:0)+(PI-len)/2;return o};
    for(const mood of['open','happy','sleep']){
      const parts=[];
      for(const a of[-.4,.4]){
        const G=at(a,1.47,.0);
        if(mood==='open'){G.add(ball(M.ink,.125*e,.165*e,.06,0,0,.01));const h=ball(M.shine,.046*e,.052*e,.02,-.04*e,.065*e,.062),i=ball(M.shine,.022*e,.022*e,.012,.045*e,-.065*e,.06);h.castShadow=i.castShadow=false;G.add(h,i)}
        else{const o=arc(.12*e,.027,mood==='sleep',mood==='sleep'?PI*.75:PI);o.position.set(0,mood==='sleep'?.06:-.05,.025);G.add(o)}
        parts.push(G);
      }
      const m=at(0,1.24,.0);
      if(mood==='happy'){const lip=new T.Mesh(new T.SphereGeometry(1,24,12,0,PI*2,PI/2,PI/2),M.mouth);lip.scale.set(.15,.17,.05);lip.position.set(0,.05,.005);const top=new T.Mesh(new T.CapsuleGeometry(.016,.27,4,8),M.ink);top.rotation.z=PI/2;top.position.set(0,.05,.03);m.add(lip,top,ball(M.tongue,.08,.05,.03,0,-.07,.03))}
      else{const o=arc(mood==='sleep'?.05:.095,.022,true,PI*.8);o.position.set(0,.07,.02);m.add(o)}
      parts.push(m);c.faces[mood]=parts;
    }
    // queue
    if(s>=3){
      const t=c.tail=pivot(b,.45,.42,-.55),r=s>3?.17:.13;
      const curve=new T.CatmullRomCurve3([[0,0,0],[.5,-.12,.0],[.92,.12,.08],[1.0,.6,.12],[.72,.85,.14],[.52,.62,.16]].map(p=>new T.Vector3(...p)));
      const end=curve.getPoint(1);t.add(mesh(new T.TubeGeometry(curve,48,r,16),M.limb),ball(M.limb,r,r,r,end.x,end.y,end.z));
      if(s>3){const l=mesh(leafGeo,M.leaf,.95,.72,.14);l.scale.setScalar(.6);l.rotation.z=1.0;t.add(l)}
    }
    // plante sur la tête
    const P=c.top=pivot(b,0,2.24,0),H=[0,.22,.42,.5,.55,.62][s];
    P.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,-.06,0],[-.03,H*.5,0],[.02,H,0]].map(p=>new T.Vector3(...p))),12,.045,10),M.stem));
    const lf=(y,z,k,r=.1)=>{const o=mesh(leafGeo,M.leaf,0,y,0);o.scale.setScalar(z);o.rotation.set(0,k<0?PI:0,0);const h=pivot(P,0,y,0);o.position.y=0;h.rotation.x=.95;h.add(o);o.rotation.z=r;c.leaves.push(o)};
    c.leaves=[];
    if(s===1)lf(H-.03,.95,1,.25);
    if(s===2){lf(H-.04,.9,1,.2);lf(H-.04,.8,-1,.2)}
    if(s>=3){lf(.2,.8,1,.05);lf(.2,.8,-1,.05)}
    if(s===3)P.add(mesh(blob((u,q)=>{const t=(u.y+1)/2,w=.2*(1-.75*t*t);return q.set(u.x*w,t*.5,u.z*w)},null,24,20),M.bud,.02,H-.03,0));
    if(s>=4)c.bloom=flower(P,.02,H+.16,.02,s>4?1.05:.88);
    if(s===5)for(let i=0;i<9;i++){const a=(i-4)*.42,q=front(a,1.99),f=flower(b,q.x*1.04,q.y,q.z*1.06,.5,i%2?M.petal:M.white);f.rotation.set(-.35,a,0,'YXZ')}
    g.scale.setScalar([1,.74,.82,.9,.96,1.02][s]);
    c.height=(s===1?2.75:s===2?3.0:s===3?3.35:s===4?3.45:3.65)*g.scale.x;
    face(c,'open');return c;
  }
  const face=(c,m)=>{if(c.mood===m)return;c.mood=m;for(const k in c.faces)c.faces[k].forEach(o=>o.visible=k===m)};

  /* ---------- Accessoires, décorations, nourriture ---------- */
  const m1=(c,o)=>mat(c,o),cyl=(m,a,b,h,x,y,z,seg=28)=>mesh(new T.CylinderGeometry(a,b,h,seg),m,x,y,z),cone=(m,q,h,x,y,z)=>mesh(new T.ConeGeometry(q,h,32),m,x,y,z),box=(m,a,b,c,x,y,z)=>mesh(new T.BoxGeometry(a,b,c),m,x,y,z);
  const ring=(m,q,t,x,y,z,len=PI*2)=>mesh(new T.TorusGeometry(q,t,12,36,len),m,x,y,z);
  const hatAt=g=>{g.position.set(0,2.17,-.02);g.rotation.x=-.05;return g};
  const WEAR={
    paille(){const g=new T.Group(),a=m1('#efc466'),b=ring(m1('#e2574c'),.43,.055,0,.1,0);b.rotation.x=PI/2;const d=mesh(new T.SphereGeometry(.43,28,14,0,PI*2,0,PI/2),a,0,.08,0);d.scale.y=.85;g.add(cyl(a,.86,.9,.05,0,.05,0,40),d,b);return hatAt(g)},
    fete(){const g=new T.Group();g.add(cone(m1('#4fb3f6'),.36,.85,0,.42,0),ball(m1('#ffd23f'),.12,.12,.12,0,.88,0));[[.2,.3,.21],[-.2,.42,.17],[.03,.62,.13],[-.05,.2,.3]].forEach(p=>g.add(ball(m1('#ff8fb6'),.06,.06,.05,...p)));g.rotation.z=-.1;return hatAt(g)},
    bonnet(){const g=new T.Group(),a=m1('#3f78d8',{roughness:.95}),b=m1('#ffffff',{roughness:1}),d=mesh(new T.SphereGeometry(.53,32,16,0,PI*2,0,PI/2),a,0,.02,0);d.scale.y=1.15;const e=ring(b,.51,.1,0,.03,0);e.rotation.x=PI/2;g.add(d,e,ball(b,.17,.17,.17,0,.7,0));return hatAt(g)},
    haut(){const g=new T.Group(),a=m1('#2b2433',{roughness:.4});const b=ring(m1('#e2574c'),.41,.05,0,.14,0);b.rotation.x=PI/2;g.add(cyl(a,.68,.68,.05,0,.05,0,36),cyl(a,.45,.4,.72,0,.4,0,36),b);g.rotation.z=.08;return hatAt(g)},
    couronne(){const g=new T.Group(),a=m1('#ffc928',{metalness:.45,roughness:.28});const b=ring(a,.45,.07,0,.06,0);b.rotation.x=PI/2;g.add(b,cyl(a,.47,.45,.2,0,.14,0,36));for(let i=0;i<7;i++){const t=i/7*PI*2+PI/14;g.add(cone(a,.13,.34,Math.sin(t)*.42,.38,Math.cos(t)*.42),ball(m1(i%2?'#e8425a':'#3fa7f0',{roughness:.2}),.065,.065,.065,Math.sin(t)*.42,.58,Math.cos(t)*.42))}return hatAt(g)},
    nuit(){const g=new T.Group(),a=m1('#7a86e8',{roughness:.95}),c=cone(a,.5,.95,0,.42,0);c.rotation.z=-.35;const e=ring(m1('#fff',{roughness:1}),.5,.1,0,.02,0);e.rotation.x=PI/2;g.add(c,e,ball(m1('#fff',{roughness:1}),.13,.13,.13,.2,.9,0));return hatAt(g)},
    etoile(){const g=new T.Group(),a=m1('#ffd23f',{roughness:.3,emissive:'#ffb800',emissiveIntensity:.25}),h=new T.Shape();for(let i=0;i<10;i++){const t=i/10*PI*2+PI/2,q=i%2?.5:1;h[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}
      const G=new T.ExtrudeGeometry(h,{depth:.3,bevelSize:.12,bevelThickness:.1,bevelSegments:3});const b=ring(m1('#7b4fd0'),.44,.05,0,.06,0);b.rotation.x=PI/2;g.add(b);for(const k of[-1,1]){const c=cyl(m1('#7b4fd0'),.025,.025,.5,k*.26,.3,0);c.rotation.z=-k*.25;const e=mesh(G,a,k*.34,.62,-.04);e.scale.setScalar(.2);g.add(c,e)}return hatAt(g)},
    ailes(){const g=new T.Group();for(const k of[-1,1])for(const[y,q,c]of[[1.55,.62,'#8f7bff'],[.85,.44,'#ff9dd2']]){const o=ball(m1(c,{roughness:.35}),q,q*.8,.05,k*(.72+q*.75),y,-.62);o.rotation.set(0,k*.3,k*(y>1?.5:-.35));const d=ball(m1('#fff3b0'),q*.36,q*.3,.06,k*(.78+q*.85),y+.02,-.6);d.rotation.copy(o.rotation);g.add(o,d)}return g},
    rondes(){return specs('#5a3a22',null,.03)},
    soleil(){return specs('#1d1a24',new T.MeshStandardMaterial({color:'#1d1a24',roughness:.12}),.04)},
    echarpe(){const g=new T.Group(),a=m1('#e2574c',{roughness:.95}),p=[];for(let i=0;i<40;i++){const t=i/40*PI*2,q=front(t,1.03);p.push(new T.Vector3(q.x*1.03,q.y+.03*Math.cos(t),q.z*1.04))}
      g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p,true),90,.115,12,true),a));const q=front(.42,.72),e=box(a,.24,.5,.09,q.x*1.04,q.y,q.z*1.1);e.rotation.set(-.1,.4,.1);const f=box(m1('#fff',{roughness:1}),.245,.08,.095,q.x*1.06,q.y-.2,q.z*1.12);f.rotation.copy(e.rotation);g.add(e,f);return g},
    noeud(){const g=new T.Group(),q=front(0,1.02),a=m1('#7b4fd0');for(const k of[-1,1]){const o=cone(a,.17,.32,k*.17,0,0);o.rotation.z=k*PI/2;o.scale.z=.5;g.add(o)}g.add(ball(m1('#6237b8'),.085,.1,.08,0,0,.03));g.position.set(0,q.y,q.z+.05);return g}
  };
  function specs(c,glass,t){const g=new T.Group(),a=m1(c,{roughness:.3});for(const k of[-1,1]){const p=front(k*.4,1.47),h=new T.Group();h.position.copy(p);h.rotation.set(-.12,k*.36,0,'YXZ');h.translateZ(.09);h.add(ring(a,.25,t,0,0,0));if(glass){const l=ball(glass,.25,.25,.03,0,0,0);h.add(l)}g.add(h)}const m=front(0,1.5);g.add(box(a,.2,t*1.7,t*1.5,0,m.y,m.z+.09));return g}
  const DECOR={ // [position x, z, fabrique]
    ballons:[1.45,-.7,()=>{const g=new T.Group();[[-.3,2.35,0,'#ff5f6d'],[.28,2.5,.1,'#ffd23f'],[0,2.9,-.1,'#4fb3f6']].forEach(([x,y,z,c])=>{const l=cyl(m1('#fff'),.008,.008,Math.hypot(x,y-.1),x/2,y/2,z/2,5);l.rotation.z=-Math.atan2(x,y);g.add(ball(m1(c,{roughness:.2}),.28,.34,.28,x,y,z),cone(m1(c),.05,.08,x,y-.36,z),l)});return g}],
    moulin:[3.0,-1.1,()=>{const g=new T.Group();g.add(cyl(m1('#fff1df'),.3,.46,1.5,0,.75,0),cone(m1('#7b4fd0'),.42,.45,0,1.7,0),box(m1('#8a5a3c'),.24,.42,.06,0,.21,.44));const v=new T.Group();v.position.set(0,1.35,.42);for(let i=0;i<4;i++){const a=new T.Group();a.rotation.z=i*PI/2;a.add(box(m1(['#ff5f6d','#ffd23f','#4fb3f6','#5fce86'][i]),.2,.7,.03,.06,.45,0));v.add(a)}v.add(ball(m1('#8a5a3c'),.08,.08,.08,0,0,.03));g.add(v);g.userData.sails=v;return g}],
    champignons:[-1.8,1.5,()=>{const g=new T.Group();[[0,0,1],[.34,.12,.65],[-.28,.18,.5]].forEach(([x,z,k])=>{const h=pivot(g,x,0,z);h.scale.setScalar(k);h.add(cyl(m1('#fff1df'),.1,.14,.34,0,.17,0));const c=mesh(new T.SphereGeometry(.3,24,12,0,PI*2,0,PI/2),m1('#e5483f'),0,.3,0);c.scale.y=.85;h.add(c);[[0,.55,.04],[.16,.46,.13],[-.17,.45,.12],[.02,.42,.23]].forEach(p=>h.add(ball(m1('#fff'),.05,.035,.05,...p)))});return g}],
    lanterne:[-1.45,-.75,()=>{const g=new T.Group(),a=m1('#3b3444');g.add(cyl(a,.05,.07,1.5,0,.75,0),cyl(a,.2,.2,.05,0,1.5,0),cone(a,.27,.22,0,1.95,0));const b=ball(new T.MeshStandardMaterial({color:'#ffe9a3',emissive:'#ffc04a',emissiveIntensity:.4}),.18,.2,.18,0,1.68,0);b.castShadow=false;g.userData.bulb=b.material;const l=new T.PointLight('#ffb84d',0,6,1.6);l.position.set(0,1.68,.35);g.userData.light=l;g.add(b,l);return g}],
    banc:[2.45,-.25,()=>{const g=new T.Group(),a=m1('#c98a55'),b=m1('#4a4152');[-.14,.04,.22].forEach(z=>g.add(box(a,1.1,.06,.15,0,.38,z)));[.58,.78].forEach(y=>g.add(box(a,1.1,.14,.05,0,y,-.24)));for(const x of[-.45,.45])g.add(box(b,.07,.38,.4,x,.19,.04),box(b,.07,.55,.06,x,.62,-.28));g.rotation.y=-.35;return g}],
    mare:[2.0,1.5,()=>{const g=new T.Group(),e=ring(m1('#b9b3ab'),.62,.085,0,.03,0);e.rotation.x=PI/2;const q=cyl(new T.MeshStandardMaterial({color:'#46b4e6',roughness:.12}),.6,.6,.05,0,.04,0,40);q.castShadow=false;g.add(q,e,cyl(m1('#4fc26d'),.16,.16,.02,-.2,.08,.12),cyl(m1('#4fc26d'),.12,.12,.02,.22,.08,-.16));const f=flower(g,-.2,.15,.12,.28,M.white);f.rotation.x=-1.1;
      const c=pivot(g,.22,.1,.1);c.add(ball(m1('#ffb52e'),.13,.1,.15,0,.06,0),ball(m1('#ffc64a'),.09,.09,.09,0,.19,.07),ball(m1('#ff7a2e'),.04,.025,.06,0,.18,.17));g.userData.duck=c;return g}],
    cabane:[-2.85,-.8,()=>{const g=new T.Group(),a=m1('#ffe3bd'),q=m1('#e06a4c');g.add(box(a,1.1,.85,.9,0,.42,0));const t=mesh(new T.CylinderGeometry(.02,.92,.62,4,1),q,0,1.15,0);t.rotation.y=PI/4;g.add(t,box(m1('#8a5a3c'),.28,.5,.04,.2,.25,.46),ball(m1('#ffd23f'),.025,.025,.02,.28,.27,.49),box(q,.16,.4,.16,.3,1.25,-.1));const v=new T.MeshStandardMaterial({color:'#bfe6ff',emissive:'#ffbe4a',emissiveIntensity:0});g.userData.bulb=v;g.add(box(v,.26,.26,.04,-.25,.5,.46),box(m1('#fff'),.03,.27,.05,-.25,.5,.465),box(m1('#fff'),.27,.03,.05,-.25,.5,.465));g.rotation.y=.35;return g}]
  };
  const FOOD={
    baies(){const g=new T.Group();[[0,0,0],[.17,.02,.05],[-.15,.03,.04],[.02,.17,.03]].forEach(p=>g.add(ball(m1('#e23d5b',{roughness:.3}),.12,.12,.12,...p)));const l=mesh(leafGeo,M.leaf,0,.26,0);l.scale.setScalar(.35);g.add(l);return g},
    cookie(){const g=new T.Group(),c=cyl(m1('#d89a54'),.26,.26,.09,0,0,0);c.rotation.x=PI/2;g.add(c);[[.1,.1],[-.1,.06],[.02,-.12],[-.14,-.1],[.15,-.05]].forEach(([x,y])=>g.add(ball(m1('#5b3322'),.04,.04,.03,x,y,.05)));return g},
    glace(){const g=new T.Group(),c=cone(m1('#e0a45c'),.15,.42,0,-.18,0);c.rotation.x=PI;g.add(c,ball(m1('#ffb3cf'),.19,.18,.19,0,.1,0),ball(m1('#fff3dd'),.15,.14,.15,0,.3,0),ball(m1('#e23d5b',{roughness:.25}),.055,.055,.055,0,.45,0));return g},
    gateau(){const g=new T.Group();g.add(cyl(m1('#ffd9a3'),.28,.28,.14,0,-.08,0),cyl(m1('#ff9dbb'),.285,.285,.05,0,.01,0),cyl(m1('#ffd9a3'),.28,.28,.12,0,.09,0),cyl(m1('#fff'),.29,.29,.05,0,.17,0),cyl(m1('#4fb3f6'),.02,.02,.16,0,.27,0,8),ball(new T.MeshBasicMaterial({color:'#ffb52e'}),.03,.05,.03,0,.38,0));return g}
  };
  // visiteurs : ils avancent vers +x
  const eyes=(g,x,y,z,q=.035)=>{for(const k of[-1,1])g.add(ball(M.ink,q,q*1.2,q,x,y,k*z))};
  const GUESTS={
    escargot(){const g=new T.Group(),a=m1('#f0c79a');g.add(ball(a,.36,.09,.13,0,.08,0),ball(a,.12,.17,.11,.3,.22,0),ball(m1('#b86f4c'),.24,.24,.15,-.06,.3,0));const t=ring(m1('#ffd9a3'),.13,.03,-.06,.31,.14);g.add(t);for(const k of[-1,1])g.add(cyl(a,.016,.02,.16,.36,.42,k*.05,8));eyes(g,.37,.51,.05,.04);return g},
    papillon(){const g=new T.Group();g.add(ball(m1('#4a3550'),.2,.045,.045,0,0,0));g.userData.wings=[-1,1].map(k=>{const p=pivot(g,0,0,0);p.add(ball(m1('#ff8fc4'),.16,.02,.2,.06,0,k*.2),ball(m1('#ffd23f'),.11,.022,.13,-.11,0,k*.15));p.userData.k=k;p.rotation.x=k*-.75;return p});g.userData.fly=1.7;return g},
    oiseau(){const g=new T.Group();g.add(ball(m1('#5a86c9'),.24,.22,.2,0,.28,0),ball(m1('#ff8a4a'),.16,.16,.17,.1,.24,0),ball(m1('#5a86c9'),.15,.15,.14,.14,.5,0),ball(m1('#41689f'),.18,.04,.09,-.26,.32,0));const b=cone(m1('#ffc928'),.045,.12,.32,.49,0);b.rotation.z=-PI/2;g.add(b);eyes(g,.22,.54,.09);for(const k of[-1,1])g.add(cyl(m1('#c98a55'),.014,.014,.12,0,.05,k*.06,6));g.userData.hop=1;return g},
    lapin(){const g=new T.Group(),a=m1('#f4ece6'),p=m1('#ffb3c4');g.add(ball(a,.28,.24,.2,-.06,.24,0),ball(a,.17,.17,.15,.2,.46,0),ball(m1('#fff'),.09,.09,.09,-.34,.26,0),ball(p,.025,.02,.025,.37,.46,0));for(const k of[-1,1]){const e=ball(a,.05,.2,.04,.13,.76,k*.07),f=ball(p,.03,.14,.02,.165,.76,k*.075);g.add(e,f,ball(a,.13,.06,.06,.06,.06,k*.12))}eyes(g,.31,.52,.09);g.userData.hop=1.6;return g},
    herisson(){const g=new T.Group(),a=m1('#e8c39c'),b=m1('#7a5644'),q=[];g.add(ball(a,.2,.14,.16,.2,.17,0),ball(b,.28,.24,.22,-.04,.23,0),ball(M.ink,.035,.035,.035,.41,.17,0));for(let i=0;i<34;i++){const t=i*2.4,v=.15+i/34*.85,n=new T.Vector3(Math.cos(t)*Math.sqrt(1-v*v*.8)-.35,v,Math.sin(t)*Math.sqrt(1-v*v*.8)).normalize(),o=cone(b,.035,.14,n.x*.28-.04,n.y*.25+.22,n.z*.23);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);g.add(o)}eyes(g,.32,.25,.09);return g},
    chouette(){const g=new T.Group(),a=m1('#a98467');g.add(ball(a,.23,.3,.22,0,.34,0),ball(m1('#f2e0c8'),.12,.2,.17,.12,.28,0));for(const k of[-1,1]){g.add(ball(m1('#fff'),.05,.1,.1,.18,.47,k*.09),ball(M.ink,.03,.05,.05,.225,.47,k*.085),cone(a,.05,.13,.04,.66,k*.13),ball(m1('#8d6a50'),.13,.19,.05,-.03,.32,k*.21))}const b=cone(m1('#ffc928'),.035,.08,.26,.4,0);b.rotation.z=-PI/2-.5;g.add(b);g.userData.hop=1;return g}
  };
  let worn={},bed=false;
  function dress(){
    if(!now||!now.s)return;const c=now;
    for(const o of c.wear||[])c.body.remove(o);
    const ids=[bed?'nuit':worn.head,worn.eyes,worn.neck,worn.back].filter(k=>WEAR[k]);
    c.wear=ids.map(k=>{const o=WEAR[k]();c.body.add(o);return o});
    c.top.visible=!bed&&!worn.head;
  }

  /* ---------- Œuf en deux moitiés, pour pouvoir éclore ---------- */
  const eggAt=(a,t)=>{const y=Math.cos(t),r=Math.sin(t),k=1-.2*smooth(-.2,1,y);return new T.Vector3(Math.sin(a)*r*.92*k,y*1.2+1.16,Math.cos(a)*r*.92*k)};
  const zig=a=>{const n=(a/(PI*2)*11%1+1)%1;return 1.42+.13*(Math.abs(n*2-1)*2-1)};
  function makeEgg(){
    const g=new T.Group(),e={g,s:0,height:2.36*.86,crack:0};g.scale.setScalar(.86);
    const spots=[[-.5,1.15,.2],[.35,.85,.15],[.55,1.75,.24],[-.35,2.05,.16],[0,1.45,.09],[1.7,1.2,.25],[2.6,1.8,.2],[-1.6,1.6,.26],[-2.4,1,.18],[3.1,1.1,.2],[-.95,1.65,.12]].map(([a,t,r])=>[eggAt(a,t),r]);
    const A=col('#ffe0c8'),B=col('#f7b493'),S=col('#ff8058');
    // taches et dégradé calculés pixel par pixel sur la surface
    const N=384,cv=document.createElement('canvas');cv.width=cv.height=N;const cx=cv.getContext('2d'),im=cx.createImageData(N,N),v0=new T.Color();
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=eggAt((i+.5)/N*PI*2,(j+.5)/N*PI);v0.copy(A).lerp(B,.8*smooth(1.2,0,v.y));for(const[q,r]of spots){const d=v.distanceTo(q);if(d<r*1.1)v0.lerp(S,1-smooth(r*.95,r*1.03,d))}
      const h=v0.getHex(),o=(j*N+i)*4;im.data[o]=h>>16;im.data[o+1]=h>>8&255;im.data[o+2]=h&255;im.data[o+3]=255}
    cx.putImageData(im,0,0);const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
    const half=up=>{
      const W=132,H=44,p=[],c=[],ix=[];
      for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){const a=i/W*PI*2,cut=zig(a),t=up?j/H*cut:cut+j/H*(PI-cut),v=eggAt(a,t);p.push(v.x,v.y,v.z);
        c.push(a/(PI*2),t/PI)}
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,b=a+W+1;ix.push(a,b,a+1,b,b+1,a+1)}
      const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('uv',new T.Float32BufferAttribute(c,2));G.setIndex(ix);
      // normales de l'œuf entier, pour que le joint reste invisible
      const n=[];for(let i=0;i<p.length;i+=3){const y=(p[i+1]-1.16)/1.2,v=new T.Vector3(p[i],y*.78+.12*(1-y*y),p[i+2]).normalize();n.push(v.x,v.y,v.z)}
      G.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      return mesh(G,new T.MeshStandardMaterial({map,roughness:.45,side:T.DoubleSide}));
    };
    e.up=pivot(g,0,0,0);e.up.add(half(true));e.low=half(false);g.add(e.low);
    const pts=[];for(let i=0;i<=88;i++){const a=(i/88-.5)*PI*1.5;pts.push(eggAt(a,zig(a)).multiply(new T.Vector3(1.006,1,1.006)))}
    e.line=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'catmullrom',0),260,.017,6),mat('#6b2f1d'));g.add(e.line);
    e.line.geometry.setDrawRange(0,0);
    return e;
  }
  function crack(e,k){const n=e.line.geometry.index.count,w=Math.round(260*clamp(k))*36;const from=Math.max(0,Math.floor((n-w)/72)*36);e.line.geometry.setDrawRange(from,w);e.line.visible=w>0}

  /* ---------- Décor ---------- */
  const HILL=9,hillY=(x,z)=>Math.sqrt(HILL*HILL-x*x-z*z)-HILL;
  const decor=new T.Group();scene.add(decor);
  const ground=mesh(new T.SphereGeometry(HILL,96,64),mat('#8fd16a',{roughness:.95}),0,-HILL,0);ground.castShadow=false;decor.add(ground);
  const disc=new T.Mesh(new T.CircleGeometry(1.15,48),new T.MeshBasicMaterial({color:'#0a2430',transparent:true,opacity:.16}));disc.rotation.x=-PI/2;disc.position.y=.005;scene.add(disc);
  // tout le jardin tient dans un seul objet, pour rester fluide sur téléphone
  function batch(items){
    const p=[],n=[],c=[],v=new T.Vector3(),N=new T.Matrix3();
    for(const[g,k,m]of items){const q=g.index?g.toNonIndexed():g,C=col(k);N.getNormalMatrix(m);
      for(let i=0;i<q.attributes.position.count;i++){v.fromBufferAttribute(q.attributes.position,i).applyMatrix4(m);p.push(v.x,v.y,v.z);v.fromBufferAttribute(q.attributes.normal,i).applyMatrix3(N).normalize();n.push(v.x,v.y,v.z);c.push(C.r,C.g,C.b)}}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('color',new T.Float32BufferAttribute(c,3));
    return mesh(G,new T.MeshStandardMaterial({vertexColors:true,roughness:.75}));
  }
  const LOW=new T.SphereGeometry(1,18,13),TINY=new T.SphereGeometry(1,9,7),CYL=new T.CylinderGeometry(.7,1,1,10);
  const place=(x,y,z,sx,sy=sx,sz=sx,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,rz)),new T.Vector3(sx,sy,sz));
  const TREES=[[-2.35,-1.6,1],[2.45,-1.7,1.05],[-1.75,-3.1,.95],[1.8,-3.2,.95],[-3.3,-2.7,1.1],[3.35,-2.6,1.1],[-2.7,-4,1],[2.7,-4.1,1]];
  const BEDS=[[-1.55,.9],[1.6,.8],[-2.05,.2],[2.1,.1],[-1.15,1.6],[1.2,1.65],[-2.85,1.25],[2.85,1.25],[-2.6,.8],[2.65,.7],[-1.6,-.5],[1.75,-.6],[-.75,2.05],[.8,2.1],[-2.5,-.4],[2.6,-.5],[-1.5,2.2],[1.55,2.2]];
  let garden=null,gKey='';
  const LEAVES={printemps:['#ff9fc0','#ff8bb2','#ffc1d6','#ffadc9'],ete:['#46b670','#3aa563','#5fce86','#52c27a'],automne:['#e8832e','#d9632a','#f4ab3a','#e0732b'],hiver:['#6fa58c','#5f957e','#86b8a1','#78ab95']};
  let season='ete';
  function setGarden(fl,tr){
    const key=[fl,tr,season].join();if(gKey===key)return;gKey=key;
    if(garden){decor.remove(garden);garden.geometry.dispose();garden.material.dispose()}
    const it=[];
    TREES.slice(0,tr).forEach(([x,z,s],i)=>{const y=hillY(x,z);it.push([CYL,'#8a5a3c',place(x,y+.4*s,z,.13*s,.95*s,.13*s)]);
      [[-.36,1.12,.05,.44,'#46b670'],[.36,1.08,0,.44,'#3aa563'],[0,1.55,0,.5,'#5fce86'],[0,1.1,.28,.4,'#52c27a']].forEach(([a,b,c,r],n)=>it.push([LOW,LEAVES[season][n],place(x+a*s,y+b*s,z+c*s,r*s)]));
      if(season==='hiver')[[-.36,1.4,.05,.34],[.36,1.36,0,.34],[0,1.86,0,.4]].forEach(([a,b,c,q])=>it.push([LOW,'#ffffff',place(x+a*s,y+b*s,z+c*s,q*s,q*.45*s,q*s)]));
      else [[-.42,1.25,.42],[.2,1.72,.44],[.45,1.05,.42],[-.05,1.12,.68]].forEach(([a,b,c])=>it.push([TINY,'#ff6f4e',place(x+a*s,y+b*s,z+c*s,.075*s)]))});
    BEDS.slice(0,fl).forEach(([x,z],i)=>{const y=hillY(x,z),k=['#ffd23f','#ffffff','#ff9dbb'][i%3];it.push([CYL,'#2f9a55',place(x,y+.17,z,.025,.4,.025)]);
      for(let j=0;j<5;j++){const a=j/5*PI*2+PI/2;it.push([TINY,k,place(x+Math.cos(a)*.1,y+.42+Math.sin(a)*.1,z,.075,.1,.04,a-PI/2)])}
      it.push([TINY,'#ec6c4c',place(x,y+.42,z+.03,.065,.065,.045)])});
    // touffes d'herbe
    [[-.9,1.2],[1,1.15],[-2.2,1.1],[2.3,1.05],[-1.3,-.2],[1.35,0],[.2,2.3],[-3,0],[3,.1]].forEach(([x,z])=>[-.35,0,.35].forEach(r=>it.push([CYL,season==='hiver'?'#9fc0a8':season==='automne'?'#b39a45':'#5fae4a',place(x+r*.13,hillY(x,z)+.07,z,.02,.2,.02,-r)])));
    garden=batch(it);decor.add(garden);
  }
  const CLOUD=new T.MeshStandardMaterial({color:'#fff',roughness:1,emissive:'#fff',emissiveIntensity:.25});
  // décorations achetées
  const owned={};
  function setDecor(ids){
    for(const k in owned)if(!ids.includes(k)){decor.remove(owned[k]);delete owned[k]}
    for(const k of ids)if(DECOR[k]&&!owned[k]){const[x,z,f]=DECOR[k],g=f();g.position.set(x,hillY(x,z),z);decor.add(g);owned[k]=g}
    sky();
  }
  // paquet surprise
  const gift=new T.Group(),giftLid=new T.Group();{const a=m1('#7b4fd0'),b=m1('#ffd23f');gift.add(box(a,.56,.44,.56,0,.22,0),box(b,.13,.445,.57,0,.22,0),box(b,.57,.445,.13,0,.22,0));giftLid.add(box(m1('#8f66e0'),.64,.13,.64,0,0,0),box(b,.14,.135,.65,0,0,0),box(b,.65,.135,.14,0,0,0));for(const k of[-1,1]){const o=ring(b,.12,.04,k*.13,.14,0);o.rotation.z=k*.5;o.scale.y=.7;giftLid.add(o)}gift.add(giftLid)}
  gift.position.set(-1.05,hillY(-1.05,1.95),1.95);gift.visible=false;decor.add(gift);
  let opening=null;
  // guirlande d'anniversaire
  const bunting=new T.Group();{const pt=k=>new T.Vector3(k*4.2,2.75+.75*k*k,-1.3),c=new T.CatmullRomCurve3([-1,-.5,0,.5,1].map(pt));bunting.add(mesh(new T.TubeGeometry(c,40,.018,6),m1('#fff')));const tri=new T.Shape([new T.Vector2(-.19,0),new T.Vector2(.19,0),new T.Vector2(0,-.44)]),G=new T.ShapeGeometry(tri);for(let i=0;i<17;i++){const p=pt(i/8-1),o=mesh(G,new T.MeshStandardMaterial({color:['#ff5f6d','#ffd23f','#4fb3f6','#5fce86','#ff9dd2'][i%5],side:T.DoubleSide}),p.x,p.y,p.z);bunting.add(o)}}bunting.visible=false;decor.add(bunting);
  // visiteur
  let guest=null,guestKind=null;
  function setGuest(k){if(k===guestKind)return;guestKind=k;if(guest)decor.remove(guest);guest=k?GUESTS[k]():null;if(guest){guest.scale.setScalar(1.15);guest.userData.t0=rnd(0,9);decor.add(guest);stroll()}}
  function stroll(){const u=guest.userData,q=u.t0+time*(u.fly?.35:u.hop?.17:.07),x=Math.sin(q)*2.1,dir=Math.cos(q)>0?1:-1,z=1.7;
    let y=hillY(x,z);if(u.fly)y+=u.fly+Math.sin(time*2.1)*.25;else if(u.hop)y+=Math.abs(Math.sin(time*5))*.1*u.hop;
    guest.position.set(x,y,z);const turn=dir>0?-.45:PI+.45;guest.rotation.y+=(turn-guest.rotation.y)*.08;if(u.wings)u.wings.forEach(o=>o.rotation.x=o.userData.k*-.75*Math.abs(Math.sin(time*11)))}
  // où toucher le paquet et le visiteur, en pixels
  function spots(){if(!W||!api.onspots)return;const at=(o,h)=>{if(!o||!o.visible||close)return null;const v=o.position.clone();v.y+=h;v.project(cam);return {x:(v.x+1)/2*W,y:(1-v.y)/2*H}};api.onspots(at(opening?null:gift,.3),at(guest,.3))}
  // pluie, neige, feuilles ou pétales
  let weather='beau';
  const AIR={x:5.5,y:7.5},drops=Array.from({length:150},()=>[rnd(-AIR.x,AIR.x),rnd(0,AIR.y),rnd(-4,3.2),rnd(.7,1.3),rnd(0,6)]);
  const rainO=new T.InstancedMesh(new T.CylinderGeometry(.013,.013,.42,5),new T.MeshBasicMaterial({color:'#eaf5ff',transparent:true,opacity:.8}),150);
  const flakeO=new T.InstancedMesh(TINY,new T.MeshBasicMaterial({color:'#fff'}),150),bitGeo=new T.CircleGeometry(.1,6),bitO=new T.InstancedMesh(bitGeo,new T.MeshStandardMaterial({color:'#fff',side:T.DoubleSide}),40);
  for(const o of[rainO,flakeO,bitO]){o.frustumCulled=false;o.visible=false;decor.add(o)}
  const tmp=new T.Object3D();
  function fall(dt){
    const kind=weather;
    if(kind==='pluie'){drops.forEach((d,i)=>{d[1]-=dt*11*d[3];if(d[1]<-.6)d[1]=AIR.y;tmp.position.set(d[0],d[1],d[2]);tmp.rotation.set(0,0,-.07);tmp.scale.setScalar(1);tmp.updateMatrix();rainO.setMatrixAt(i,tmp.matrix)});rainO.instanceMatrix.needsUpdate=true}
    if(kind==='neige'){drops.forEach((d,i)=>{d[1]-=dt*.85*d[3];if(d[1]<-.6)d[1]=AIR.y;tmp.position.set(d[0]+Math.sin(time*.8+d[4])*.35,d[1],d[2]);tmp.rotation.set(0,0,0);tmp.scale.setScalar(.045*d[3]);tmp.updateMatrix();flakeO.setMatrixAt(i,tmp.matrix)});flakeO.instanceMatrix.needsUpdate=true}
    if(kind==='feuilles'||kind==='petales'){for(let i=0;i<40;i++){const d=drops[i];d[1]-=dt*.75*d[3];d[0]+=dt*.55;if(d[1]<-.6)d[1]=AIR.y;if(d[0]>AIR.x)d[0]=-AIR.x;tmp.position.set(d[0]+Math.sin(time*1.4+d[4])*.4,d[1],d[2]);tmp.rotation.set(time*1.7+d[4],time+d[4],d[4]);tmp.scale.set(kind==='feuilles'?1.1:.7,kind==='feuilles'?.75:.55,1);tmp.updateMatrix();bitO.setMatrixAt(i,tmp.matrix)}bitO.instanceMatrix.needsUpdate=true}
  }
  function setWeather(se,we){
    if(season===se&&weather===we)return;season=se;weather=we;
    rainO.visible=we==='pluie';flakeO.visible=we==='neige';bitO.visible=we==='feuilles'||we==='petales';
    if(bitO.visible){for(let i=0;i<40;i++)bitO.setColorAt(i,col((we==='feuilles'?['#f0a030','#d9632a','#c94c31']:['#ffc1d6','#ffffff','#ff9fc0'])[i%3]));bitO.instanceColor.needsUpdate=true}
    fall(0);
  }
  const clouds=[[-3.6,2.3,-9,.6],[3.9,2.7,-11,.55],[7.5,2,-10,.5]].map(([x,y,z,s])=>{const g=pivot(decor,x,y,z);g.scale.setScalar(s);const m=CLOUD;
    [[0,0,0,.8],[-.8,-.15,0,.55],[.85,-.12,0,.6],[.3,.35,-.1,.6]].forEach(([a,b,c,r])=>{const o=ball(m,r,r*.85,r*.8,a,b,c);o.castShadow=o.receiveShadow=false;g.add(o)});return g});
const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:130},()=>[rnd(-12,12),rnd(.5,12),-14]).flat(),3)),new T.PointsMaterial({color:'#fff',size:.1,transparent:true,depthWrite:false}));decor.add(stars);
  // soleil, lune, lucioles
  const solar=new T.Group(),halo=new T.Mesh(new T.CircleGeometry(1.75,48),new T.MeshBasicMaterial({color:'#fff3b8',transparent:true,opacity:.35,depthWrite:false}));
  const sunBall=new T.Mesh(new T.CircleGeometry(1.2,48),new T.MeshBasicMaterial({color:'#ffd84a'}));sunBall.position.z=.05;solar.add(halo,sunBall);decor.add(solar);
  const moon=new T.Group(),moonMat=new T.MeshBasicMaterial({color:'#fdf6da'}),crater=new T.MeshBasicMaterial({color:'#e6dcb8'});
  const glow=new T.Mesh(new T.CircleGeometry(1.6,48),new T.MeshBasicMaterial({color:'#cfdcff',transparent:true,opacity:.16,depthWrite:false}));
  moon.add(glow,new T.Mesh(new T.CircleGeometry(1.05,48),moonMat));[[-.35,.3,.22],[.35,.45,.13],[.25,-.3,.28],[-.4,-.4,.12]].forEach(([x,y,q])=>{const o=new T.Mesh(new T.CircleGeometry(q,24),crater);o.position.set(x,y,.05);moon.add(o)});decor.add(moon);
  const flies=Array.from({length:12},(_,i)=>{const o=new T.Mesh(TINY,new T.MeshBasicMaterial({color:'#fff08a',transparent:true}));o.scale.setScalar(.045);o.userData={x:(i%2?1:-1)*rnd(.9,2.9),y:rnd(.3,1.9),z:rnd(-1.5,1.6),p:rnd(0,6)};decor.add(o);return o});
  // ciel du moment : day 0 à 1, warm 0 à 1 à l'aube et au crépuscule, sun et moon = avancée de leur course (0 à 1, ou null)
  let hour={day:1,warm:0,sun:.5,moon:null};
  function sky(){
    const{day,warm}=hour,a=new T.Color();
    sun.color.copy(a.set('#dfe3ff').lerp(col('#fff4e2'),day)).lerp(col('#ff9a5c'),warm*.6);sun.intensity=mix(1.55,2.3,day);
    const x=mix(-6,6,hour.sun??hour.moon??.5);sun.position.set(x,mix(6,9,day),8);
    amb.color.copy(a.set('#bcc4fa').lerp(col('#ffffff'),day)).lerp(col('#ffc4b0'),warm*.4);amb.groundColor.copy(a.set('#a394b4').lerp(col('#ffc9a8'),day));amb.intensity=mix(1.45,1.9,day);
    CLOUD.color.set('#8d9bd0').lerp(col('#fff'),day).lerp(col('#ffc9b4'),warm*.6);CLOUD.emissiveIntensity=mix(.03,.25,day);
    stars.material.opacity=1-smooth(0,.6,day);stars.visible=day<.6;flies.forEach(o=>o.visible=day<.35);
    sunBall.material.color.set('#ffd84a').lerp(col('#ff7b4a'),warm);halo.material.color.set('#fff3b8').lerp(col('#ffb08a'),warm);
    const wet=weather==='pluie'||weather==='neige';
    if(wet){sun.intensity*=.72;CLOUD.color.lerp(col('#8f9bb0'),weather==='pluie'?.5:.2);stars.visible=false;flies.forEach(o=>o.visible=false)}
    if(season==='hiver')flies.forEach(o=>o.visible=false);
    for(const k in owned){const u=owned[k].userData;if(u.bulb)u.bulb.emissiveIntensity=mix(k==='cabane'?1.1:1.6,k==='cabane'?0:.25,day);if(u.light)u.light.intensity=mix(9,0,day)}
    // l'astre est placé par rapport à l'écran, pour rester visible sur tous les formats
    for(const[o,k]of[[solar,hour.sun],[moon,hour.moon]]){o.visible=k!=null&&!wet;if(!o.visible||!now)continue;
      const e=Math.sin(PI*clamp(k)),tall=W/H<1,v=new T.Vector3(mix(-.78,.78,clamp(k)),mix(tall?-.3:-.1,tall?.84:.55,e),.5).unproject(cam).sub(cam.position).normalize();
      o.position.copy(cam.position).addScaledVector(v,30);o.quaternion.copy(cam.quaternion);o.scale.setScalar(cam.userData.span/(tall?13:8))}
  }

  /* ---------- Confettis et cœurs ---------- */
  const heart=new T.Shape();heart.moveTo(0,-.5);heart.bezierCurveTo(-1,.15,-.55,.8,0,.38);heart.bezierCurveTo(.55,.8,1,.15,0,-.5);
  const HEART=new T.ExtrudeGeometry(heart,{depth:.16,bevelSize:.06,bevelThickness:.06,bevelSegments:2});
  const zed=new T.Shape([[-.4,.5],[.4,.5],[.4,.3],[-.1,-.3],[.4,-.3],[.4,-.5],[-.4,-.5],[-.4,-.3],[.1,.3],[-.4,.3]].map(p=>new T.Vector2(...p)));
  const ZED=new T.ExtrudeGeometry(zed,{depth:.12,bevelEnabled:false});
  const bits=[];let zz=1,snores=0;
  function burst(kind,n,y=1.4){
    if(calm())return;
    for(let i=0;i<n;i++){const h=kind==='heart',o=new T.Mesh(h?HEART:TINY,mat(h?'#ff5468':['#ffd23f','#ff8058','#fff','#5fce86','#7cc6f2'][i%5]));
      const s=h?rnd(.18,.28):rnd(.05,.1);o.scale.set(s,h?s:s*.5,s);o.position.set(rnd(-.8,.8),y+rnd(-.2,.4),.8);
      bits.push({o,s,t:0,d:h?rnd(1,1.5):rnd(1.1,1.8),v:h?[rnd(-.35,.35),rnd(1,1.7),.2]:[rnd(-2.6,2.6),rnd(2.6,5),rnd(-.5,1.6)],g:h?0:-6,w:h?0:rnd(-6,6)});scene.add(o)}
  }

  function snore(){const o=new T.Mesh(ZED,mat('#ffffff',{emissive:'#ffffff',emissiveIntensity:.5})),s=rnd(.16,.26);o.position.set(.55,now.height*.72,.7);bits.push({o,s,t:0,d:2.4,v:[rnd(.2,.4),rnd(.45,.65),0],g:0,w:rnd(-.25,.1)});scene.add(o)}

  /* ---------- Animation ---------- */
  let now=null,stage=-1,mood='open',action=null,nextIdle=3,blink=2,time=0,yaw=0,drag=0,dragging=false,look=[0,0],lk=[0,0],show=null,night=false;
  const set=s=>{if(stage===s)return;stage=s;if(now)scene.remove(now.g);now=s?makeCreature(s):makeEgg();dress();scene.add(now.g);frame()};
  const act=(n,d)=>{action={n,t:0,d:d||{jump:.95,spin:1.05,wave:1.9,look:2.4,pet:1.3,stretch:1.6,wobble:1.1,eat:2.5,head:.42}[n]}};
  // coussin
  const cushion=new T.Group();cushion.add(ball(mat('#8f9bf0',{roughness:.95}),1.28,.24,1.02,0,.16,.05));for(const k of[-1,1])cushion.add(ball(mat('#ffd23f'),.1,.1,.1,k*1.24,.16,.05));cushion.visible=false;scene.add(cushion);
  // repas
  let meal=null;
  function serve(id){if(meal)scene.remove(meal);meal=FOOD[id]();meal.position.set(0,.5,4);scene.add(meal);act('eat')}
  // jeu de balle : elle part vers la créature, revient vers toi, et il faut la toucher à temps
  let game=null;
  const ballO=new T.Group();{const g=new T.Mesh(new T.SphereGeometry(.3,28,20),mat('#ffffff',{roughness:.35}));g.castShadow=true;ballO.add(g);[['#e2574c',0],['#4fb3f6',PI/3],['#ffd23f',PI*2/3]].forEach(([c,a])=>{const o=new T.Mesh(new T.SphereGeometry(.303,10,20,0,PI/3.1),mat(c,{roughness:.35}));o.rotation.y=a*2;ballO.add(o)})}ballO.visible=false;scene.add(ballO);
  const me=()=>new T.Vector3(game.x,.95,4.4),her=()=>new T.Vector3(0,now.height*.6,1.05);
  function play(dt){
    const q=game;q.t+=dt/q.d;ballO.rotation.x+=dt*(q.to?-7:7);ballO.rotation.z+=dt*2;
    if(q.over){q.v-=9*dt;ballO.position.y+=q.v*dt;ballO.position.x+=dt*1.6*(q.x<0?-1:1);if(ballO.position.y<.1&&q.v<0){ballO.position.y=.1;q.v*=-.5}if((q.over-=dt)<=0){ballO.visible=false;game=null}return}
    const k=Math.min(1,q.t),a=q.to?me():her(),b=q.to?her():me();ballO.position.lerpVectors(a,b,k);ballO.position.y+=Math.sin(k*PI)*(q.to?.9:1.15);
    ballO.scale.setScalar(!q.to&&q.t>.55?1.12+.06*Math.sin(time*18):1);
    if(q.to&&q.t>=1){q.to=false;q.t=0;q.x=rnd(-.9,.9);act('head');q.cb('retour',q.n)}
    else if(!q.to&&q.t>1.32){q.over=1.2;q.v=1.5;q.cb('fin',q.n)}
  }
  function pose(dt){
    const c=now,g=c.g,base=c.s?[0,.74,.82,.9,.96,1.02][c.s]:.86;
    let y=0,sq=0,ry=yaw+drag,rz=0,rx=0,armL=0,armR=0,earK=0,topK=0,tailK=1;
    const slow=mood==='sleep'?.55:1,br=Math.sin(time*2.3*slow);
    sq+=br*(mood==='sleep'?.028:.014);
    if(!action&&!show&&!game&&(nextIdle-=dt)<0&&mood!=='sleep'){nextIdle=rnd(3.5,7);const l=c.s?mood==='happy'?['jump','spin','wave']:['wave','look','stretch','look','jump']:['wobble'];act(l[Math.floor(Math.random()*l.length)])}
    if(c.s&&mood==='happy'&&!action){const b=Math.abs(Math.sin(time*4.2));y+=b*.13;sq+=(b-.5)*.05;rz+=Math.sin(time*4.2)*.05;armL=armR=.5+.3*Math.sin(time*8.4)}
    if(action){
      const a=action;a.t+=dt;const k=clamp(a.t/a.d),env=Math.sin(k*PI);
      if(a.n==='jump'||a.n==='spin'){
        const up=clamp((k-.18)/.56),air=k>.18&&k<.74;
        if(k<=.18)sq-=.17*Math.sin(k/.18*PI/2);else if(air){y+=Math.sin(up*PI)*(a.n==='spin'?1.15:.85);sq+=.08*Math.cos(up*PI)*(up<.5?1:-1)*(up<.5?1:0)+.03;if(a.n==='spin')ry+=smooth(0,1,up)*PI*2;armL=armR=2.1*Math.sin(up*PI)}
        else sq-=.15*Math.sin((k-.74)/.26*PI)*(1-(k-.74)/.26*.4);
        earK=-Math.cos(up*PI)*.35*(air?1:0);topK=earK;
      }
      if(a.n==='wave'){armR=2.5*smooth(0,.18,k)*smooth(1,.82,k)+(k>.15&&k<.85?.35*Math.sin(a.t*13):0);rz-=.06*env}
      if(a.n==='look'){ry+=Math.sin(k*PI*2)*.5;rx+=.04*env}
      if(a.n==='stretch'){sq+=.09*env;armL=armR=2.6*env;earK=-.15*env}
      if(a.n==='pet'){rz+=Math.sin(a.t*19)*.09*(1-k);sq-=.05*env;earK=.3*env;tailK=3}
      if(a.n==='head'){y+=Math.sin(k*PI)*.42;rx+=.22*env;earK=-.3*env}
      if(a.n==='eat'&&meal){const near=smooth(0,.2,k),bites=k<.24?0:k<.44?1:k<.64?2:3,p=new T.Vector3(0,1.22*base,1.12*base);meal.position.lerpVectors(new T.Vector3(0,.5,4),p,near);meal.scale.setScalar(Math.max(.001,1.15-bites*.36));
        if(bites!==a.b&&bites){for(let i=0;i<5;i++){const o=new T.Mesh(TINY,mat('#e8b27a'));o.position.copy(p);bits.push({o,s:.035,t:0,d:.7,v:[rnd(-1,1),rnd(.6,1.6),rnd(.2,1)],g:-6,w:0});scene.add(o)}}a.b=bites;
        armL=armR=.9*near*(1-smooth(.85,1,k));sq+=.02*Math.sin(a.t*16)*near;if(k>.75){scene.remove(meal);meal=null}}
      if(a.n==='wobble'){rz+=Math.sin(a.t*17)*.15*(1-k);y+=.04*Math.abs(Math.sin(a.t*17))*(1-k)}
      if(k>=1){if(a.n==='eat'){if(meal){scene.remove(meal);meal=null}burst('heart',4,c.height*.75)}action=null}
    }
    if(show){({y,sq,ry,rz}=evolve(dt,{y,sq,ry,rz}));if(now!==c)return}
    lk[0]+=(look[0]-lk[0])*Math.min(1,dt*5);lk[1]+=(look[1]-lk[1])*Math.min(1,dt*5);
    const lying=bed&&c.s&&!show&&!close;cushion.visible=!!lying;if(lying){y+=.3;cushion.scale.setScalar(base)}
    if(c.s){const w=c.faces.happy[2];w.scale.y=action?.n==='eat'?.35+.65*Math.abs(Math.sin(action.t*9)):1}
    g.position.y=y;g.rotation.set(rx+(c.s?lk[1]*.1:0),ry+(c.s?lk[0]*.35:0),rz);
    const S=base*(show?show.scale??1:1);g.scale.set(S*(1-sq*.55),S*(1+sq),S*(1-sq*.55));
    if(!c.s){crack(c,show?1:c.crack);return}
    c.arms.forEach((o,i)=>{const k=i?1:-1;o.rotation.z=k*(.3+(i?armR:armL));o.rotation.x=-.12});
    c.ears.forEach((o,i)=>{const k=i?1:-1,tw=Math.pow(Math.max(0,Math.sin(time*.9+i*2.1)),40)*.25*Math.sin(time*30);o.rotation.z=-k*(.36+earK+(mood==='sleep'?.3:0))+tw+br*.012*k;o.rotation.x=-.06+earK*.3});
    c.top.rotation.z=Math.sin(time*1.5)*.09-rz*1.4;c.top.rotation.x=topK*.6;
    if(c.tail){c.tail.rotation.y=Math.sin(time*2.4*tailK*slow)*.2;c.tail.rotation.z=Math.sin(time*1.7)*.05}
    if((blink-=dt)<0)blink=Math.random()<.2?.32:rnd(2,5);
    const lid=blink<.14?Math.max(.08,Math.abs(blink/.07-1)):1;c.faces.open.slice(0,2).forEach(o=>o.scale.y=lid);
    face(c,action&&['pet','spin','jump','stretch','eat','head'].includes(action.n)||show?.happy?'happy':mood);
  }
  // éclosion ou passage à l'étape suivante
  function evolve(dt,p){
    const w=show;w.t+=dt;
    if(w.phase===0){
      const k=clamp(w.t/1.7);p.rz+=Math.sin(w.t*(14+16*k))*.17*k;p.y+=.09*k*Math.abs(Math.sin(w.t*16));
      if(w.from)w.scale=1+.12*k*Math.sin(w.t*24);
      if(k>=1){w.phase=1;w.t=0;
        if(!w.from){const e=now;w.shell=e;now=null;stage=-1;set(w.to);scene.add(e.g);e.line.visible=false;e.g.rotation.set(0,0,0);e.g.position.y=0;e.g.scale.setScalar(.86)}
        else set(w.to);
        w.happy=true;burst('confetti',34,1.6)}
    }
    if(w.phase===1){
      const k=clamp(w.t/.9),b=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);w.scale=Math.max(.05,b);
      p.y+=Math.sin(k*PI)*.7;p.ry+=(1-smooth(0,1,k))*-PI*(w.from?2:0);
      if(w.shell){const e=w.shell,q=w.t;e.up.position.set(q*1.9,q*3.6-q*q*3.4,-q*1.2);e.up.rotation.set(-q*1.5,0,-q*2.6);e.low.position.y=-smooth(.15,.8,q)*.35;const s=.86*(1-smooth(.75,1.25,q));e.g.scale.setScalar(Math.max(.001,s))}
      if(w.t>1.3){if(w.shell)scene.remove(w.shell.g);show=null;act('wave');w.done?.()}
    }
    return p;
  }

  /* ---------- Cadrage et rendu ---------- */
  let W=0,H=0,close=false;
  function view(s,aspect,near){ // place la caméra pour l'étape s
    const h=now.height;
    let span,foot;
    if(near){span=Math.max(h*1.42,3.3);foot=.17;if(aspect<1)span/=aspect}
    else if(aspect<1){span=[5.6,5.6,6,6.4,6.7,7][s]*1.12;foot=.24}
    else{span=[4.9,5.1,5.7,6.6,7.1,7.9][s];foot=.13}
    const d=span/2/Math.tan(14*PI/180),cy=span*(.5-foot);cam.aspect=aspect;cam.position.set(0,cy+(near?.5:1.1),d);cam.lookAt(0,cy,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.userData.span=span;
  }
  function frame(){if(!now||!W)return;view(stage,W/H,close);sky();api.onframe?.()}
  const px=y=>(1-(new T.Vector3(0,y,0).project(cam).y+1)/2)*H;
  const draw=()=>{if(W)R.render(scene,cam)};
  let last=0;
  function tick(t){
    requestAnimationFrame(tick);
    const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(document.hidden||!now||!canvas.offsetParent||calm())return;
    time+=dt;yaw+=(0-yaw)*Math.min(1,dt*2);if(!dragging)drag*=Math.exp(-dt*3);
    pose(dt);
    clouds.forEach((c,i)=>{c.position.x+=dt*.09*(1+i*.3);if(c.position.x>8)c.position.x=-8});
    for(let i=bits.length;i--;){const b=bits[i];b.t+=dt;b.v[1]+=b.g*dt;b.o.position.x+=b.v[0]*dt;b.o.position.y+=b.v[1]*dt;b.o.position.z+=b.v[2]*dt;b.o.rotation.z+=b.w*dt;b.o.scale.setScalar(b.s*(1-smooth(.65,1,b.t/b.d)));if(b.t>b.d){scene.remove(b.o);b.o.material.dispose();bits.splice(i,1)}}
    flies.forEach(o=>{if(!o.visible)return;const u=o.userData,q=time+u.p;o.position.set(u.x+Math.sin(q*.6)*.35,u.y+Math.sin(q*.9)*.25,u.z+Math.cos(q*.5)*.3);o.material.opacity=.25+.75*Math.pow(Math.sin(q*1.3),2)});
    if(guest)stroll();if(owned.moulin)owned.moulin.userData.sails.rotation.z-=dt*.8;
    if(gift.visible&&!opening){const k=time%2.6;giftLid.position.y=.5+(k<.5?Math.abs(Math.sin(k*PI*4))*.07:0);gift.rotation.z=k<.5?Math.sin(k*PI*8)*.05:0}
    if(opening){const q=opening.t+=dt;giftLid.position.set(q*.9,.5+q*3.2-q*q*3,-q*.4);giftLid.rotation.z=-q*3;gift.scale.setScalar(Math.max(.001,1-smooth(.8,1.2,q)));if(q>1.2){gift.visible=false;gift.scale.setScalar(1);giftLid.position.set(0,.5,0);giftLid.rotation.z=0;const d=opening.done;opening=null;d()}}
    spots();
    fall(dt);if(game)play(dt);if(owned.mare){const d=owned.mare.userData.duck;d.position.x=Math.cos(time*.35)*.3;d.position.z=Math.sin(time*.35)*.3;d.rotation.y=-time*.35}
    if(mood==='sleep'&&!action&&!show&&(zz-=dt)<0){zz=1.5;snore();if((snores=(snores+1)%3)===1)api.onsnore?.()}
    draw();
  }
  const still=()=>{if(calm()&&now){pose(0);draw();spots()}};
  const sizes=new ResizeObserver(()=>{const p=canvas.parentElement;if(!p||!p.clientWidth||!p.clientHeight)return;W=p.clientWidth;H=p.clientHeight;R.setSize(W,H,false);frame();pose(0);draw()});
  const api={canvas,
    attach(el,near=false){sizes.disconnect();close=near;decor.visible=!near;disc.visible=near;el.prepend(canvas);sizes.observe(el);still()},
    stage(s){if(!show){set(s);still()}},
    mood(m){mood=m;still()},
    crack(k){if(now&&!now.s)now.crack=k;still()},
    garden(f,t){setGarden(f,t);still()},
    ground(g){ground.material.color.set(g);still()},
    hour(h){hour=h;sky();still()},
    season(se,we){setWeather(se,we);sky();still()},
    wear(o){const k=JSON.stringify(o);if(k===api._w)return;api._w=k;worn=o;dress();still()},
    bed(b){if(bed===b)return;bed=b;dress();still()},
    decor(ids){setDecor(ids);still()},
    gift(on){if(opening)return;gift.visible=on;giftLid.position.y=.5;still()},
    openGift(done){if(opening)return;if(calm()){gift.visible=false;still();return done()}opening={t:0,done};burst('confetti',26,1)},
    party(on){bunting.visible=on;still()},
    guest(k){setGuest(k);still()},
    eat(id){if(calm()||show||!now.s)return;serve(id)},
    ball(cb){if(calm()||show||game||!now.s)return;game={to:true,t:0,d:1,n:0,x:0,cb};ballO.visible=true},
    hit(){const q=game;if(!q||q.over||q.to||q.t<.5)return false;q.n++;q.to=true;q.t=0;q.d=Math.max(.58,1-.03*q.n);q.cb('touche',q.n);return true},
    stopBall(){if(game){game=null;ballO.visible=false}},
    get playing(){return !!game&&!game.over},
    itemThumbs(){ // une petite image de chaque article
      const keep=[decor.visible,disc.visible,cushion.visible,R.getPixelRatio()],out={},real=hour;if(now)now.g.visible=false;hour={day:1,warm:0,sun:.3,moon:null};sky();sun.intensity=2.3;decor.visible=disc.visible=cushion.visible=false;R.setPixelRatio(1);R.setSize(200,200,false);
      const all={...WEAR,...FOOD,...GUESTS};for(const k in DECOR)all[k]=DECOR[k][2];const v=new T.PerspectiveCamera(26,1,.1,50);
      for(const k in all){const o=all[k]();scene.add(o);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),q=b.getSize(new T.Vector3()).length()/2;v.position.set(c.x+q*.9,c.y+q*1.1,c.z+q*4.4);v.lookAt(c);R.render(scene,v);out[k]=canvas.toDataURL('image/png');scene.remove(o)}
      [decor.visible,disc.visible,cushion.visible]=keep;R.setPixelRatio(keep[3]);if(now)now.g.visible=true;hour=real;if(W){R.setSize(W,H,false);frame()}sky();draw();return out},
    act(n){if(calm()||show||action?.n==='eat'||game)return;if(!now.s)n='wobble';act(n);if(n==='pet')burst('heart',5,now.height*.75);if(n==='jump'||n==='spin')burst('confetti',10,now.height*.7)},
    evolve(from,to,done){if(calm()){set(to);still();done();return}show=null;set(from);action=null;show={from,to,t:0,phase:0,done}},
    rest(){if(show?.shell)scene.remove(show.shell.g);show=null},
    drag(dx,on){dragging=on;if(on)drag+=dx*.012},
    look(x,y){look=[clamp(x,-1),clamp(y,-1)]},
    box(){return now&&W?{top:px(now.height),foot:px(0),h:H}:null},
    thumbs(n){ // un portrait fixe par étape
      const keep=[now,stage,decor.visible,disc.visible,R.getPixelRatio()],out=[];if(now)scene.remove(now.g);
      const real=hour;hour={day:1,warm:0,sun:.3,moon:null};sky();cushion.visible=false;decor.visible=false;disc.visible=true;R.setPixelRatio(1);R.setSize(300,300,false);
      for(let s=0;s<n;s++){now=s?makeCreature(s):makeEgg();now.g.rotation.y=s?-.18:0;if(s)now.arms.forEach((o,i)=>o.rotation.z=(i?1:-1)*.3);scene.add(now.g);view(s,1,true);R.render(scene,cam);out.push(canvas.toDataURL('image/png'));scene.remove(now.g)}
      [now,stage,decor.visible,disc.visible]=keep;R.setPixelRatio(keep[4]);if(now)scene.add(now.g);hour=real;if(W){R.setSize(W,H,false);frame()}sky();return out;
    }};
  requestAnimationFrame(tick);
  return api;
}

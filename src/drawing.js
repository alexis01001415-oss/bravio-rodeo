import * as THREE from 'three'

// La retícula está sobre el piso del escenario. Comparte punto de fuga y unidad
// de medida con el equipo, incluso al girar a mano o mirar desde arriba.
export function draftingFloor() {
  const intensity = { value: 0 }
  const material = new THREE.ShaderMaterial({
    uniforms: { intensity },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 floorXZ;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        floorXZ=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec2 floorXZ;
      uniform float intensity;
      float hairline(float x){
        float px=max(fwidth(x),.0001);
        return 1.-smoothstep(.15,1.15,abs(x)/px);
      }
      float graph(vec2 uv){
        vec2 px=max(fwidth(uv),vec2(.0001));
        vec2 f=abs(fract(uv-.5)-.5)/px;
        return (1.-smoothstep(.08,.92,min(f.x,f.y)))*(1.-smoothstep(.25,.9,max(px.x,px.y)));
      }
      void main(){
        vec2 q=floorXZ;
        float r=length(q);
        float base=graph(q*4.)*.18 + graph(q)*.17;
        float ring=hairline(r-1.125)*.53+hairline(r-3.895)*.42;
        float fall=(1.-smoothstep(3.5,8.,r))*smoothstep(.15,.68,r);
        gl_FragColor=vec4(.43,.77,.92, intensity*fall*(base+ring));
      }`,
  })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), material)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.012
  ground.renderOrder = -1
  return { ground, intensity }
}

// Un frente de luz en coordenadas de la máquina recorre el volumen. El dibujo
// fino se atenúa en la distancia antes de que se produzca aliasing.
export function blue(material, level, radius) {
  const mat = material.clone()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.reveal = level
    shader.uniforms.radius = radius
    shader.vertexShader =
      'varying vec3 vDraft;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vDraft=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      'uniform float reveal, radius; varying vec3 vDraft;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
      #include <dithering_fragment>
      if(radius < 6.){
        float cut=radius-length(vDraft.xz);
        if(cut < 0.) discard;
      }
      float margin=vDraft.y + .116*vDraft.x - .055*vDraft.z - reveal;
      if(margin>-.10){
        vec3 n=normalize(vNormal);
        float grazing=1.-clamp(abs(dot(n,normalize(vViewPosition))),0.,1.);
        float edge=min(.68,length(fwidth(n))*1.82);
        vec3 pitch=vDraft*vec3(5.,8.,5.);
        vec3 pixel=max(vec3(.0001),fwidth(pitch));
        vec3 lines=abs(fract(pitch-.5)-.5)/pixel;
        vec3 hatch=(1.-smoothstep(vec3(.06),vec3(.87),lines))*(1.-smoothstep(vec3(.16),vec3(.58),pixel));
        float draft=max(hatch.x,max(hatch.y,hatch.z));
        float keyLight=max(0.,dot(n,vec3(.45,.7,.34)));
        float bright=.014+pow(grazing,2.2)+edge+.14*draft+.12*keyLight;
        vec3 blueprint=mix(vec3(.012,.054,.115),vec3(.7,.918,1.),clamp(bright,0.,1.));
        float lip=radius<6. ? 1.-smoothstep(.01,.064,radius-length(vDraft.xz)) : 0.;
        float stroke=1.-smoothstep(.002,.016,abs(margin));
        float glow=1.-smoothstep(.005,.10,abs(margin));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,blueprint,smoothstep(-.025,.02,margin))
          + (stroke*.66+glow*.21+lip*.8)*vec3(.68,.9,1.);
      }`,
      )
  }
  return mat
}

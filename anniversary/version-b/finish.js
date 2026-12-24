import * as T from './vendor/three.module.min.js';
import { shader } from './common.js';

// Reuse the scene's mip levels for soft edges and light diffusion.
// Low draws straight to the canvas. No separate blur passes.
export function finish(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    shader(
      `
    varying vec2 v;
    void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      `
    varying vec2 v;
    uniform sampler2D frame,depth;
    uniform vec2 planes;
    uniform mat4 eyeToWorld;
    uniform float level;
    void main(){
      vec2 p=abs(v-.5);
      float border=smoothstep(.345,.57,length(p*vec2(.92,.79)));
      float nearEdge=1.-smoothstep(.0,.17,v.y);
      float z=texture2D(depth,v).x;
      float distance=planes.x*planes.y/mix(planes.y,planes.x,z);
      float softness=max(1.-smoothstep(1.88,3.18,distance),max(nearEdge,border));
      // Opaque terrain writes a low alpha tag. Focus the cherry and the
      // three memory flowers separately from the moving field around them.
      softness*=smoothstep(3.,8.,story);
      softness=max(softness,(1.-smoothstep(3.,6.,story))*(1.-smoothstep(.62,1.18,distance))*1.45);
softness=max(softness,(1.-smoothstep(4.,7.,story))*(1.-smoothstep(.8,1.16,distance))*1.33);
      float growth=smoothstep(6.,8.7,story)*(1.-smoothstep(13.4,15.2,story));
      softness=max(softness,growth*(1.-smoothstep(1.87,3.58,distance))*1.49);
      float keepsakes=smoothstep(39.,41.,story)*(1.-smoothstep(47.1,52.6,story));
      softness*=1.-.87*keepsakes*smoothstep(2.6,3.65,distance)*(1.-smoothstep(15.5,19.5,distance));
      float meadow=1.-smoothstep(.32,.995,textureLod(frame,v,1.).a);
      float nearPlant=1.-smoothstep(2.2,7.,distance);
      float blurField=meadow*(1.08+.85*nearPlant);
      softness=max(softness,(1.-smoothstep(3.,8.,story))*smoothstep(1.46,3.28,distance)*1.84);
      // Reconstruct the visible meadow surface. Bend just the fine
      // pigment at a passing crest, keeping the distant sky stable.
      vec2 sampleAt=v;
      if(magic.y>.001&&meadow>.01&&distance<35.){
        vec3 eye=vec3((v-.5)*vec2(aspect,1.)*.828427,-1.)*distance;
        vec3 world=(eyeToWorld*vec4(eye,1.)).xyz;
        vec3 wave=waves(world);
        vec2 gradient=vec2(dot(wave.xy,vec2(cos(yaw),-sin(yaw))),wave.z*.47);
        sampleAt+=meadow*.0026*gradient/vec2(aspect,1.);
      }
      vec3 c=textureLod(frame,sampleAt,.57+max(softness*2.56,blurField)*level).rgb;
      vec3 blur=textureLod(frame,v,2.2*level).rgb;
      vec3 haze=textureLod(frame,v,4.4*level).rgb;
      c=mix(c,blur,.218+softness*.19+.17*meadow);
      c+=max(vec3(0.),haze-.37)*vec3(.39,.357,.347)*(1.-c);
      c+=max(vec3(0.),blur-.59)*.14*(1.-c);
      // Give shadow shapes a common ink color and roll off the highlights.
      c=mix(c,c*c*(3.-2.*c),.145);
      c=c*vec3(.975,.976,.97)+mix(vec3(.04,.042,.059),vec3(.014,.019,.043),night);
      c*=1.-.18*border;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      gl_FragColor=vec4(c+(grain-.5)*.022,1.);
    }`,
      {
        uniforms: {
          frame: { value: target.texture },
          depth: { value: target.depthTexture },
          planes: { value: new T.Vector2() },
          eyeToWorld: { value: new T.Matrix4() },
          level: { value: 1 },
        },
        depthTest: false,
        depthWrite: false,
      },
    ),
  );
  pass.frustumCulled = false;
  let enabled;
  const size = new T.Vector2();
  return {
    resize(preset) {
      enabled = preset !== 'Low';
      renderer.getDrawingBufferSize(size);
      pass.material.uniforms.level.value = T.MathUtils.clamp(size.y / 1370, 0.69, 1.2);
      target.setSize(enabled ? size.x : 1, enabled ? size.y : 1);
    },
    render(scene, camera) {
      if (!enabled) return renderer.render(scene, camera);
      pass.material.uniforms.eyeToWorld.value.copy(camera.matrixWorld);
      pass.material.uniforms.planes.value.set(camera.near, camera.far);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(pass, camera);
    },
  };
}

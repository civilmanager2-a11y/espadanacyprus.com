/* Draws drifting smoke on <canvas data-smoke>. Generated in the browser, so no video is downloaded. */
(function () {
  var FRAG = 'precision mediump float;uniform vec2 r;uniform float t;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float b(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}' +
    'void main(){vec2 p=gl_FragCoord.xy/r.y*1.7;float s=t*.09;vec2 q=vec2(b(p+vec2(s,-s*1.4)),b(p+vec2(5.2-s,1.3-s)));' +
    'float d=smoothstep(.32,.95,b(p+2.2*q+vec2(0.,-s*2.)));float y=gl_FragCoord.y/r.y;d*=mix(1.15,.55,y);' +
    'gl_FragColor=vec4(mix(vec3(.035,.03,.03),vec3(.74,.71,.69),d*.8),1.);}';
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('canvas[data-smoke]').forEach(function (c) {
    var g = c.getContext('webgl', { antialias: false });
    if (!g) return; // the CSS background stays
    function sh(type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; }
    var p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return;
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    var a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    var R = g.getUniformLocation(p, 'r'), T = g.getUniformLocation(p, 't'), seen = false, id = 0, last = 0;
    function draw(ms) {
      g.viewport(0, 0, c.width, c.height); g.uniform2f(R, c.width, c.height); g.uniform1f(T, 20 + ms / 1000); g.drawArrays(g.TRIANGLES, 0, 3);
    }
    function size() { c.width = Math.max(1, c.clientWidth / 2 | 0); c.height = Math.max(1, c.clientHeight / 2 | 0); draw(last); }
    function loop(ms) { id = requestAnimationFrame(loop); if (ms - last > 33) { last = ms; draw(ms); } }
    function run() { cancelAnimationFrame(id); if (seen && !still.matches) id = requestAnimationFrame(loop); }
    new ResizeObserver(size).observe(c);
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }).observe(c);
    if (still.addEventListener) still.addEventListener('change', run);
  });
})();

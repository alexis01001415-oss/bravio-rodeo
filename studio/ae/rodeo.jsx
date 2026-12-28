/* Bravío. Mezcla de cámara, partículas de polvo y reflejos animados.
   Ejecutar desde una sesión vacía, con pase.mp4 junto a este archivo. */
(function () {
    if (!app.project) app.newProject();
    if (app.project.numItems > 0 || app.project.file) throw Error("Abre un proyecto vacío antes de ejecutar el script.");
    var base = typeof here !== "undefined" ? here : File($.fileName).parent.fsName;
    var src = app.project.importFile(new ImportOptions(File(base + "/pase.mp4")));
    var comp = app.project.items.addComp("RODEO", 1600, 900, 1, 6, 24);
    var camera = comp.layers.add(src);
    camera.name = "Cámara orbital";
    function key(prop, frame, value) { prop.setValueAtTime(frame/24, value); }
    function ease(prop,n) {
        var es = [];
        for (var j=0; j<n; ++j) es.push(new KeyframeEase(0,45));
        for (var i=1; i<=prop.numKeys; i++) prop.setTemporalEaseAtKey(i,es,es);
    }
    var zoom=camera.transform.scale;
    key(zoom,0,[119,119]); key(zoom,26,[100,100]); key(zoom,63,[105,105]);
    key(zoom,86,[100,100]); key(zoom,117,[106,106]); key(zoom,143,[100,100]); ease(zoom,3);
    var dustSeed=226;
    function rand(){ dustSeed = (dustSeed*16807)%2147483647; return dustSeed/2147483647; }
    function shape(layer, x,y,rad,opacity, color){
        var vec=layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
        var el=vec.addProperty("ADBE Vector Shape - Ellipse");
        el.property("ADBE Vector Ellipse Size").setValue([rad,rad]);
        el.property("ADBE Vector Ellipse Position").setValue([x,y]);
        var fill=vec.addProperty("ADBE Vector Graphic - Fill");
        fill.property("ADBE Vector Fill Color").setValue(color);
        fill.property("ADBE Vector Fill Opacity").setValue(opacity);
    }
    for(var j=0;j<3;j++){
        var layer=comp.layers.addShape();
        layer.name=["Arena lejana", "Polvo dorado", "Destellos cercanos"][j];
        layer.blendingMode=BlendingMode.ADD;
        for(var i=0;i<[125,47,18][j];i++){
            var x=(rand()-.5)*1900, y=(rand()-.5)*1200;
            var rad=(1+rand()*2)*[.92,1.3,2.8][j];
            shape(layer,x,y,rad,(25+55*rand())*[.7,.85,.6][j],[1,.61,.29]);
        }
        var pos=layer.transform.position, op=layer.transform.opacity;
        key(pos,0,[800,490]); key(pos,86,[800-j*65,450-20*j]); key(pos,143,[880+65*j,400-32*j]);
        key(op,0,55); key(op,37,86); key(op,84,30); key(op,130,76); key(op,143,47);
        ease(pos,1); ease(op,1);
        var blur=layer.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
        blur.property(1).setValue([.65,1.75,5.2][j]);
    }
    // Acento concéntrico que sale del borde inflable en el cenit.
    for (j=0;j<2;j++) {
        var ring=comp.layers.addShape();
        ring.name="Onda " + (j+1);
        var group=ring.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
        group.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([690,690]);
        var line=group.addProperty("ADBE Vector Graphic - Stroke");
        line.property("ADBE Vector Stroke Color").setValue([1,.81,.52]);
        line.property("ADBE Vector Stroke Width").setValue(j?1.6:2.7);
        var start=77+j*3, sc=ring.transform.scale;
        key(sc,start,[104,104]); key(sc,start+15,[149,149]);
        key(ring.transform.opacity,start,0); key(ring.transform.opacity,start+4,66); key(ring.transform.opacity,start+15,0);
    }
    var points=[0,26,61,86,121];
    for(i=0;i<points.length;i++){
        comp.markerProperty.setValueAtTime(points[i]/24,new MarkerValue(["Mirada", "Montura", "Ascenso", "Colchón", "Regreso"][i]));
    }
    var queue=app.project.renderQueue.items.add(comp), module=queue.outputModule(1);
    for(i=0;i<module.templates.length;i++) if (/TIFF/i.test(module.templates[i])) {
        module.applyTemplate(module.templates[i]); break;
    }
    module.file=File(base+"/../../tmp/ae/finish/master-[####].tif");
    app.project.save(File(base+"/Bravio-rodeo.aep"));
})();

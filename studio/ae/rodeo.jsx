/* Bravío. Llegada al patio a pie, cámara de teléfono.
   Ejecutar desde una sesión vacía, con pase.mp4 junto a este archivo. */
(function () {
    if (!app.project) app.newProject();
    if (app.project.numItems > 0 || app.project.file) throw Error("Abre un proyecto vacío antes de ejecutar el script.");
    var base = typeof here !== "undefined" ? here : File($.fileName).parent.fsName;
    var src = app.project.importFile(new ImportOptions(File(base + "/pase.mp4")));
    var comp = app.project.items.addComp("RODEO", 1920, 1080, 1, 6, 24);
    var camera = comp.layers.add(src);
    camera.name = "Cámara en mano";
    function key(prop, frame, value) { prop.setValueAtTime(frame/24, value); }
    function ease(prop,n) {
        var es = [];
        for (var j=0; j<n; ++j) es.push(new KeyframeEase(0,45));
        for (var i=1; i<=prop.numKeys; i++) prop.setTemporalEaseAtKey(i,es,es);
    }
    var zoom=camera.transform.scale;
    key(zoom,0,[100.6,100.6]); key(zoom,39,[101.3,101.3]);
    key(zoom,98,[100.7,100.7]); key(zoom,143,[101,101]); ease(zoom,3);
    var points=[0,39,98,143];
    var labels=["Llegada", "Entrada al patio", "Junto al inflable", "Último giro"];
    for(var i=0;i<points.length;i++) {
        comp.markerProperty.setValueAtTime(points[i]/24,new MarkerValue(labels[i]));
    }
    var queue=app.project.renderQueue.items.add(comp), module=queue.outputModule(1);
    for(i=0;i<module.templates.length;i++) if (/TIFF/i.test(module.templates[i])) {
        module.applyTemplate(module.templates[i]); break;
    }
    module.file=File(base+"/../../tmp/ae/finish/master-[####].tif");
    app.project.save(File(base+"/Bravio-rodeo.aep"));
})();
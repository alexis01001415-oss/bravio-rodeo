/*
 * BRAVÍO / Tres animaciones de forma para Lottie.
 * Composiciones independientes. Las claves originales quedan en las capas
 * y una copia numérica en sus comentarios para el exportador sin plugins.
 */
(function(){
    if (!app.project) app.newProject();
    if (app.project.numItems || app.project.file) throw Error("Abre un proyecto vacío.");
    var folder=typeof here !== "undefined" ? here : File($.fileName).parent.fsName;
    var f=File(folder+"/trazos.json"); f.open("r");
    var art=eval("("+f.read()+")"); f.close();
    var rate=30, end=90;
    function color(hex){
        var rgb=[];
        for(var i=1;i<7;i+=2) rgb.push(parseInt(hex.substring(i,i+2),16)/255);
        return rgb;
    }
    function figure(comp,id,name,anchor){
        var layer=comp.layers.addShape();
        layer.name=name; layer.transform.anchorPoint.setValue(anchor);
        var a=art[id];
        for(var i=a.length-1;i>=0;i--){
            var item=a[i], p=new Shape();
            p.vertices=item.v; p.inTangents=item.i; p.outTangents=item.o; p.closed=item.c;
            var g=layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            g.name="Trazo "+(1+i);
            var group=g.property("ADBE Vectors Group");
            group.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(p);
            if(item.ink) {
                var fill=group.addProperty("ADBE Vector Graphic - Fill");
                fill.property("ADBE Vector Fill Color").setValue(color(item.ink));
            }
            if(item.edge){
                var stroke=group.addProperty("ADBE Vector Graphic - Stroke");
                stroke.property("ADBE Vector Stroke Color").setValue(color(item.edge));
                stroke.property("ADBE Vector Stroke Width").setValue(item.w);
                stroke.property("ADBE Vector Stroke Line Cap").setValue(2);
                stroke.property("ADBE Vector Stroke Line Join").setValue(2);
            }
        }
        return layer;
    }
    function keys(prop,track,dims){
        for(var j=0;j<track.length;j++) prop.setValueAtTime(track[j][0]/rate,track[j][1]);
        var es=[];
        for(var j=0;j<dims;j++) es.push(new KeyframeEase(0,43));
        for(j=1;j<=prop.numKeys;j++) {
            prop.setTemporalEaseAtKey(j,es,es);
            if(prop.isSpatial) prop.setSpatialTangentsAtKey(j,[0,0,0],[0,0,0]);
        }
    }
    function list(v){ return typeof v==='number' ? '['+v+']' : '['+v.join(',')+']'; }
    function timeline(prop) {
        if(!prop.numKeys) return list(prop.value);
        var points=[];
        for(var i=1;i<=prop.numKeys;i++){
            var frame=Math.round(rate*prop.keyTime(i));
            points.push('['+frame+','+list(prop.keyValue(i))+','+prop.keyInTemporalEase(i)[0].influence+','+prop.keyOutTemporalEase(i)[0].influence+']');
        }
        return '['+points.join(',')+']';
    }
    function exportLayer(c,l,id){
        var t=l.transform;
        l.comment='BRAVIO_MOTION_BEGIN'+
        '["'+c.name+'","'+l.name+'","'+id+'",'+l.index+','+timeline(t.anchorPoint)+','+timeline(t.position)+','+timeline(t.rotation)+','+timeline(t.scale)+','+timeline(t.opacity)+']'+
        'BRAVIO_MOTION_END';
    }
    function badge(name,ry,py,sy,glints){
        var c=app.project.items.addComp(name,320,320,1,end/rate,rate);
        c.bgColor=[.92,.87,.77];
        var layer=figure(c,name,name,[160,160]);
        var t=layer.transform;
        keys(t.rotation,ry,1);
        keys(t.position,py,1);
        keys(t.scale,sy,3);
        for (var i=0;i<glints.length;i++){
            var r=glints[i], x=r[0], y=r[1], start=r[2], h=r[3];
            var l=figure(c,i%2 ? "destello" : "estrella", "Chispa "+(i+1),[0,0]);
            var o=l.transform;
            o.position.setValue([x,y]);
            keys(o.scale, [[start,[0,0]],[start+8,[h*1.12,h*1.12]],[start+18,[h*.81,h*.81]],[start+31,[0,0]]],3);
            keys(o.rotation, [[start,-50],[start+15,8],[start+31,78]],1);
        }
        for(i=1;i<=c.numLayers;i++) exportLayer(c,c.layer(i),i===c.numLayers?name:((c.numLayers-i-1)%2?"destello":"estrella"));
    }
    badge("sombrero",
        [[0,-9],[13,-6],[25,9],[39,-13],[48,-5],[67,-7],[90,-9]],
        [[0,[160,173]],[13,[160,183]],[28,[160,132]],[40,[160,179]],[51,[160,167]],[70,[160,171]],[90,[160,173]]],
        [[0,[98,98]],[12,[102,90]],[23,[94,103]],[40,[101,94]],[48,[98,98]],[90,[98,98]]],
        [[52,94,3,96],[251,62,19,64],[216,261,38,66],[64,254,51,78],[127,46,47,51]]);
    badge("bota",
        [[0,9],[12,16],[27,-16],[34,1],[43,-3],[61,12],[90,9]],
        [[0,[157,158]],[13,[151,149]],[27,[151,134]],[34,[160,171]],[45,[160,161]],[65,[157,153]],[90,[157,158]]],
        [[0,[96,96]],[27,[94,98]],[34,[104,90]],[43,[95,98]],[58,[96,96]],[90,[96,96]]],
        [[95,107,5,92],[117,53,16,53],[43,205,28,66],[65,261,34,85],[259,249,45,102]]);
    badge("herradura",
        [[0,-13],[18,12],[34,-5],[60,20],[76,-7],[90,-13]],
        [[0,[160,160]],[18,[160,150]],[34,[160,158]],[59,[160,146]],[73,[160,157]],[90,[160,160]]],
        [[0,[98,98]],[26,[98,98]],[40,[8,98]],[55,[98,98]],[67,[101,100]],[90,[98,98]]],
        [[158,132,2,117],[45,60,9,83],[263,214,23,97],[67,211,36,101],[160,114,55,133]]);
    app.project.save(File(folder+"/Bravio-lottie.aep"));
})();

"""Trazos originales de Bravío, convertidos a curvas Bézier para capas de forma en After Effects."""
from pathlib import Path
from math import cos, sin, pi
import json
from svgpathtools import parse_path, CubicBezier, QuadraticBezier

K,R,C='#201c18','#dc3825','#f5ebd4'
def pos(z): return [round(z.real,3),round(z.imag,3)]
def outline(geo,ink,edge=None,w=0):
    for path in parse_path(geo).continuous_subpaths():
        vertices=[pos(path.start)]
        ins=[[0,0]]
        outs=[]
        for seg in path:
            vertices.append(pos(seg.end))
            a=b=0
            if isinstance(seg,CubicBezier):
                a=seg.control1-seg.start
                b=seg.control2-seg.end
            if isinstance(seg,QuadraticBezier):
                a=(seg.control-seg.start)*2/3
                b=(seg.control-seg.end)*2/3
            ins.append(pos(b)); outs.append(pos(a))
        if path.isclosed():
            ins[0]=ins.pop();vertices.pop()
        else: outs.append([0,0])
        pieces.append(dict(v=vertices,i=ins,o=outs,c=path.isclosed(),ink=ink,edge=edge,w=w))
def draw(d,fill=C,w=5,stroke=K):outline(d,fill,stroke,w)
def pen(d,w=2,col=K):outline(d,None,col,w)
def solid(d,fill=K):outline(d,fill)
def star(x,y,r,ink=K,n=5,step=.447,rotation=0):
    a=lambda t: pi*t/n-pi/2+rotation
    p=[(x+cos(a(i))*r*(step if i%2 else 1), y+sin(a(i))*r*(step if i%2 else 1)) for i in range(n*2)]
    solid('M'+'L'.join(f'{x} {y}' for x,y in p)+'Z',ink)
def disk(x,y,r,c=K):
    solid(f'M{x} {y-r}c{r*1.333} 0 {r*1.333} {2*r} 0 {2*r}c{-r*1.333} 0 {-r*1.333} {-2*r} 0 {-2*r}z',c)
icons={}
pieces=[]
# Sombrero de copa alta, badana y concho en forma de estrella.
draw('M27 149C43 144 75 163 110 162L204 150C236 151 272 122 291 134C305 141 296 172 274 191C236 224 193 237 115 230C71 227 44 216 32 197C18 174 16 156 27 149Z')
solid('M25 155Q24 171 38 186Q87 215 169 197L222 161L284 139C289 143 294 162 270 182C223 220 159 230 88 218Q35 208 25 155Z')
pen('M77 207Q130 221 174 207M90 213Q127 225 152 216M270 171L282 156',1.6,C)
draw('M91 181C92 146 90 94 100 79C112 61 124 79 141 79C151 79 175 56 193 65C210 72 218 103 233 163C202 186 162 192 91 181Z')
solid('M103 84Q95 127 109 164L94 168Q92 92 103 84ZM112 78C145 92 162 71 185 68C158 96 149 101 112 78ZM197 73C207 91 217 121 220 144L231 160Q215 85 197 73Z')
pen('M109 89C122 117 116 124 106 137M113 103L113 126M117 104L117 115M179 86Q193 83 202 101M187 90L204 111M191 100L206 118M194 109L208 124',1.8)
draw('M93 145C135 157 186 153 226 134L234 162C190 184 140 188 91 175Z',R,4)
pen('M102 152Q150 166 221 143M102 170Q155 183 224 157',1.6,C)
draw('M35 185C42 205 65 205 83 197C116 185 128 171 155 166C184 160 213 168 235 170C262 174 283 162 292 140C300 153 287 183 265 196C232 220 206 227 167 231C103 238 57 219 35 185Z',C,5)
solid('M58 203C98 220 123 184 155 183C193 181 224 206 267 185C222 215 199 225 153 226C116 228 76 221 58 203Z')
pen('M120 199Q146 184 173 190M89 213Q133 198 160 194M109 214Q135 201 167 198M124 215L165 202M144 217L173 207M169 217L184 212',1.8,C)
pen('M69 205C94 212 126 176 158 174C195 170 224 192 263 176',2)
disk(149,165,16);disk(149,165,12,C);star(149,165,10,K)
icons['sombrero']=pieces
pieces=[]
# Bota con pespuntes y espuela.
draw('M149 63C173 50 191 49 204 65Q221 46 250 54L233 162C227 192 251 214 239 242L185 253Q177 225 147 235C99 253 56 248 45 230C39 222 48 213 69 211C107 208 138 179 143 163Z',R,6)
solid('M154 61Q190 48 205 66Q224 45 246 56L244 67Q219 61 205 83Q184 59 154 71Z')
pen('M158 75Q179 68 202 93Q223 65 239 72',3,C)
draw('M161 43Q173 38 176 46L173 82L161 80Z',C,4)
draw('M227 42Q240 39 242 47L236 81L222 80Z',C,4)
solid('M191 94Q203 115 195 135Q200 127 211 125Q193 151 189 166C187 144 183 133 170 117Q184 120 187 128Q184 112 191 94Z',C)
pen('M162 92Q152 131 180 146Q170 146 165 159M227 94Q228 131 201 152Q214 148 216 162M169 104L178 109M217 105L209 115',2.6,C)
pen('M153 148L149 159M157 148L153 159M161 148L157 160M227 120L223 142M222 128L218 144',2,K)
draw('M141 161Q173 172 181 190Q201 169 232 166L239 224L195 241Q171 221 137 234Q62 259 44 228Q36 212 78 209Q120 199 141 161Z',C,5)
solid('M141 166Q147 183 180 196L231 168Q227 198 238 222L204 229Q177 204 139 219Q73 243 47 229Q82 211 111 207Z')
pen('M142 180Q118 214 94 218M153 185Q133 210 115 216M162 191Q150 205 137 211M211 187L194 202M219 185L201 205M224 188L209 207',2.5,C)
draw('M135 173L144 159L190 181L233 164L235 179L191 199Z',R,3.5)
disk(189,190,14,K);disk(189,190,10,C);star(189,190,8)
draw('M44 226C53 245 103 236 139 223Q171 211 193 232L241 221L240 241L227 265L187 264L184 243Q171 227 147 236Q75 266 44 243Z',K,4)
pen('M49 237Q69 252 138 230M190 240L236 231M192 249L229 242M193 255L221 250',1.7,C)
pen('M226 219L264 202',8);star(268,200,23,K,9,.55,.02);disk(268,200,8,C);disk(268,200,4,R)
icons['bota']=pieces
pieces=[]
# Herradura con seis clavos.
draw('M77 61L127 71C111 91 87 162 110 200C130 235 187 235 210 200C233 163 210 93 193 71L243 61C276 123 280 199 235 244C193 283 120 283 83 244C39 202 44 126 77 61Z',C,6)
solid('M84 80Q44 198 112 241Q168 278 219 230C184 276 119 270 88 234Q37 178 84 80ZM204 85C241 139 229 200 193 219Q248 206 228 128L216 91Z')
draw('M70 79L77 53L128 65L123 91Z',R,5)
draw('M197 91L192 65L244 53L250 79Z',R,5)
pen('M77 72L82 60M84 73L89 62M91 74L96 64M237 60L242 73M231 62L235 74M224 64L228 75',2.5,C)
pen('M86 94Q57 186 102 222M234 94Q261 180 217 222M98 100Q81 150 91 182M223 101Q237 153 229 181',3)
for side in [-1,1]:
    for x,y in [(81,115),(77,156),(86,195),(108,225)]:
        x=160+(x-160)*side;disk(x,y,9,K);disk(x,y,5,C);disk(x,y,3,R)
    for i in range(4):
        x=160+side*(18+i*6)
        pen(f'M{x} {234-i}l{side*10} {16-i}',1.6)
star(160,243,18,R)
icons['herradura']=pieces
pieces=[]
star(0,0,18,K,4,.31); star(0,0,10,C,4,.28)
icons['destello']=pieces
pieces=[]
star(0,0,18,R,5,.45)
icons['estrella']=pieces
Path(__file__).with_name('trazos.json').write_text(json.dumps(icons,separators=(',',':')),encoding='utf-8')

import icons as O
from icons2 import I as I2, C, CLOUD
I=dict(I2)
def wv(y,x0,n,w=6,h=2.2): return f'M{x0} {y}'+''.join(f' q{w/2} {-h} {w} 0' for _ in range(n))
W2=lambda y=47:f'<path d="{wv(y,12,7,5.8,2.2)}M15 {y+6}{"".join(" q2.9 -2 5.8 0" for _ in range(6))}" stroke-width="1.9"/>'
I['beijing']=I2['beijing'].split('<path d="M32 6.5')[0]
# Rivernorth: Great Wall over hills, river below
I['hebei']=('<path d="M8 40L18 33L27 36L36 26M44 26L56 31"/><path d="M8 34L18 27L27 30L36 20M44 20L56 25"/>'
  '<path d="M12 31.6V28.6M16 28.8V25.8M21 28.2V25.4M25 29.4V26.6M30 26.7V23.7M48 22V19M52 23.6V20.6" stroke-width="2"/>'
  '<path d="M36 34V17H44V34M35 17V13.5H37.5V17M39 17V13.5H41V17M42.5 17V13.5H45V17M38.5 34V29Q40 27 41.5 29V34"/>'+W2())
# Riversouth: bronze ding over the Yellow River
I['henan']=('<path d="M17 21H47M20 21Q20 38 32 38Q44 38 44 21M23 21V13H28V21M36 21V13H41V21M23 35L20 42M41 35L44 42M32 38V42M23 27H41"/>'
  '<path d="M26 31q1.5 -1.4 3 0t3 0t3 0t3 0" stroke-width="1.7"/>'+W2())
# Riverwest: porcelain vase over a river
I['jiangxi']='<g transform="translate(8 0.5) scale(.75)" stroke-width="3">'+O.I['jiangxi']+'</g>'+W2()
# Mountwest: mountains behind an old city gate (Pingyao)
I['shanxi']=('<path d="M8 30L17 19L24 25L33 12L42 22L48 17L56 28"/><path d="M30 15.5L33 12L36 16" stroke-width="2"/>'
  '<g transform="translate(9.6 15.5) scale(.7)" stroke-width="3.2">'+O.I['shanxi']+'</g>')
# Mounteast: Mount Tai, its stairway and the sunrise
I['shandong']=('<path d="M8 51L28 17L37 30L41 25L56 51"/><path d="M28 20L31 25L26 30L32 35L25 41L31 46L28 51" stroke-width="1.8"/>'
  '<path d="M41 22A6 6 0 0 1 53 22M47 13V11M40.5 16L39 14.5M53.5 16L55 14.5M38 22H56"/>')
# Lakenorth: a crane over the lake (Yellow Crane Tower)
I['hubei']=('<path d="M22 28Q30 24 37 27Q42 25 45 20L50 21L45 22.5Q43 29 37 30Q29 33 22 28ZM29 27L20 12L33 25M33 26L43 11L36 26M24 29L13 33M25 30L15 37"/>'
  '<circle cx="46" cy="20.3" r="1" fill="#fff" stroke="none"/>'
  f'<ellipse cx="32" cy="45" rx="20" ry="6.5"/><path d="{wv(45,22,3,6.5,1.8)}" stroke-width="1.7"/>')
# Lakesouth: Zhangjiajie stone pillars over the lake
I['hunan']=('<path d="M14 40V22Q17 18 20 22V40M24 40V13Q28 9 32 13V40M36 40V19Q39 15 42 19V40M46 40V25Q49 21 52 25V40"/>'
  '<path d="M27 16V14M15 25L19 23M37 22L41 20" stroke-width="1.6"/>'
  f'<path d="M8 40H56"/><path d="{wv(46,13,6,6.4,2)}M18 52{"".join(" q3.2 -2 6.4 0" for _ in range(4))}" stroke-width="1.9"/>')
# Broadeast: dim sum steamer on a wide horizon
I['guangdong']='<g transform="translate(0 -2)">'+O.I['guangdong']+'</g><path d="M7 50H57" stroke-width="2"/>'
# Broadwest: karst hills and a raft on the Li River
I['guangxi']=O.I['guangxi']
# Seasouth: coconut palm by the sea
I['hainan']=O.I['hainan']
# Cloudsouth: a cloud above a peacock feather
I['yunnan']='<g transform="translate(1 1) scale(.6)" stroke-width="3.6">'+CLOUD+'</g>'+'<g transform="translate(4 0)">'+O.I['yunnan']+'</g>'
# Gorgewest: cliffs on either side of the Big Wild Goose Pagoda
I['shaanxi']=('<path d="M8 52V22L12 17L15 24L17 34L20 52ZM56 52V20L52 16L49 24L47 34L44 52Z" fill="#fff"/>'
  '<g transform="translate(11.2 18.2) scale(.65)" stroke-width="3.4">'+O.I['shaanxi']+'</g>')
# Western Treasure: a treasure chest under snow peaks
chest=I2['tibet'].split('<g fill="#fff"')[0]
I['tibet']=('<path d="M7 34L17 19L24 26L32 13L40 24L47 18L57 32"/><path d="M28.5 18.5L32 13L35.5 18.5L32 20Z" fill="#fff"/>'
  f'<rect x="19" y="25" width="26" height="24" fill="{C}" stroke="none"/>'
  '<g transform="translate(6.4 10) scale(.8)" stroke-width="2.9">'+chest+'</g><path d="M10 52H54"/>')
# Black Dragon River: dragon in white outline on cobalt, no dark fill (Jing, Dec 13)
import re as _re
_d=I2['heilongjiang'].replace('#10223F', C)
_sp=_re.search(r'<path d="M17 37[^>]*/>', _d).group(0)
_d=_d.replace(_sp,'')
_i=_d.index('<path d="M10 47C')
I['heilongjiang']=_d[:_i]+_sp+_d[_i:]
# Four Rivers: a panda over four rivers. The four ribbons read as Medusa's hair (Jing, Dec 14)
I['sichuan']=('<g transform="translate(9.6 -2.6) scale(.7)" stroke-width="3">'+O.I['sichuan']+'</g>'
  +'<path d="'+wv(39.5,14,6,6,1.9)+wv(44.5,14,6,6,1.9)+wv(49.5,14,6,6,1.9)+wv(54.5,14,6,6,1.9)+'" stroke-width="1.9"/>')

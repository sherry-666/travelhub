# v2: each icon follows the literal English (fantasy) name. 64x64 box, white lines on cobalt.
C='#1F4FA8'; INK='#10223F'
def wv(y,x0,n,w=6,h=2.2): return f'M{x0} {y}'+''.join(f' q{w/2} {-h} {w} 0' for _ in range(n))
def band(d,outer=9,inner=4.6,fill=C):  # hollow ribbon (river / dragon body)
    return f'<path d="{d}" stroke-width="{outer}"/><path d="{d}" stroke="{fill}" stroke-width="{inner}"/>'
ARROW={'N':'M32 6.5L27.5 12H36.5Z','S':'M32 57.5L27.5 52H36.5Z','E':'M57.5 32L52 27.5V36.5Z','W':'M6.5 32L12 27.5V36.5Z'}
def arrow(k): return f'<path d="{ARROW[k]}" fill="#fff" stroke="none"/>'
# shared motifs (kept inside x 13..51, y 13..51)
MOUNT='<path d="M13 48L25 27L31 35L38 22L51 48Z"/><path d="M34.5 28L38 22L41.5 28L38 30Z" fill="#fff"/>'
RIVER=('<path d="M14 15C26 22 16 34 26 41C31 45 29 49 31 52M38 15C48 22 38 34 48 41C52 44 51 49 52 52"/>'
  '<path d="M26 20q2.5 -1.6 5 0M24 28q2.5 -1.6 5 0M27 35q2.5 -1.6 5 0M33 43q2.5 -1.6 5 0" stroke-width="1.8"/>'
  '<path d="M12 50L18 46L22 50" stroke-width="1.8"/><circle cx="50" cy="26" r="1.3" fill="#fff" stroke="none"/>')
LAKE=f'<ellipse cx="32" cy="34" rx="18" ry="11"/><path d="{wv(31,22,3,6.5,2)}M26 38q3 -2 6 0q3 -2 6 0" stroke-width="1.8"/><path d="M13 30V20M17 29V17M21 26V21" stroke-width="1.8"/>'
SEA=f'<path d="M13 22H51{wv(31,13,6,6.4,3)[0:0]}"/><path d="{wv(30,13,5,7.6,3.2)}M13 38{"".join(" q3.8 -3.2 7.6 0" for _ in range(5))}M13 46{"".join(" q3.8 -3.2 7.6 0" for _ in range(5))}"/>'
CLOUD='<path d="M16 40H46Q51 40 51 35Q51 30 46 30Q46 22 38 22Q33 22 31 26Q28 23 24 24Q19 26 20 31Q14 31 14 36Q14 40 18 40"/><path d="M24 33Q24 29 28 29Q31 29 31 32Q31 34 29 34" stroke-width="1.8"/><path d="M38 33Q38 29.5 41 29.5Q43.5 29.5 43.5 32" stroke-width="1.8"/>'
BROAD='<path d="M13 30H49M32 30L14 50M32 30L26 50M32 30L38 50M32 30L50 50M20 38H44M15 45H49" stroke-width="2"/><path d="M24 30A8 8 0 0 1 40 30"/><path d="M32 16V19M21 20L23 22M43 20L41 22" stroke-width="1.8"/>'
GORGE=('<path d="M16 51V21L20 16L23 23L25 33L28 51ZM50 51V18L46 14L42 22L40 33L36 51Z" fill="#fff"/>'
  '<path d="M20 23L21.5 30M46.5 22L45 31" stroke="'+C+'" stroke-width="1.6"/><path d="M29 45q1.5 -1.2 3 0q1.5 -1.2 3 0M30 38q1 -1 2 0q1 -1 2 0" stroke-width="1.6"/>')
I={}
I['beijing']='<path d="M15 44L13 22L23 32L32 17L41 32L51 22L49 44Z"/><path d="M14 49H50"/><g fill="#fff" stroke="none"><circle cx="32" cy="37" r="2.6"/><circle cx="22.5" cy="38.5" r="1.8"/><circle cx="41.5" cy="38.5" r="1.8"/></g>'+arrow('N')
I['tianjin']=('<path d="M15 26Q15 21 20 21Q21 16 27 17Q31 13 36 17Q42 16 42 21Q47 21 47 26Z"/><path d="M32 26V31M28 29L32 33L36 29"/>'
    +f'<path d="{wv(40,12,7,6,2)}M12 50{"".join(" q3 -2 6 0" for _ in range(7))}"/>'
    +'<g fill="#fff" stroke="none"><ellipse cx="17" cy="45" rx="3.4" ry="1.8"/><ellipse cx="27" cy="45" rx="3.4" ry="1.8"/><ellipse cx="37" cy="45" rx="3.4" ry="1.8"/><ellipse cx="47" cy="45" rx="3.4" ry="1.8"/><path d="M50 11l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z"/><path d="M13 13l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/></g>')
I['shanghai']=('<path d="M32 9V15M30.6 21V27M33.4 21V27M28 39L23 44M36 39L41 44M32 41V44"/><circle cx="32" cy="18" r="3"/><circle cx="32" cy="33.5" r="6.5"/>'
    +f'<path d="M13 44H51"/><path d="{wv(50,12,5,8,3)}M16 56.5{"".join(" q4 -2.6 8 0" for _ in range(4))}" stroke-width="2"/>')
LANT=lambda x:(f'<path d="M{x} 12V16M{x-4} 16H{x+4}M{x-4} 38H{x+4}M{x} 38V44M{x-2} 44L{x-3} 51M{x+2} 44L{x+3} 51M{x} 44V51"/>'
    f'<ellipse cx="{x}" cy="27" rx="9" ry="11"/><path d="M{x} 16Q{x-5} 27 {x} 38Q{x+5} 27 {x} 16M{x-9} 27H{x+9}" stroke-width="1.6"/>')
I['chongqing']=LANT(21)+LANT(43)
I['hebei']=RIVER+arrow('N')
I['shanxi']=MOUNT+arrow('W')
I['inner-mongolia']=('<path d="M10 40Q22 34 32 38Q42 33 54 39"/><path d="M33 37V30Q38 25 43 30V36M33 30H43"/><circle cx="18" cy="20" r="4"/>'
    +'<path d="M14 48L15 44L16 48M20 51L21 46L22 51M27 47L28 43L29 47M38 50L39 45L40 50M45 46L46 42L47 46M50 51L51 47L52 51"/>')
I['liaoning']=('<path d="M14 33Q22 27 29 32Q35 22 50 17Q43 28 40 34Q35 42 25 40L17 45L19 38Q15 37 14 33Z"/><path d="M29 32Q32 34 36 31" stroke-width="1.7"/><circle cx="20" cy="33" r="1.1" fill="#fff" stroke="none"/>'
    +'<path d="M10 52L20 47L27 50L36 45L44 49L54 46" stroke-width="1.8"/><path d="M14 14Q16 12 18 14Q20 12 22 14" stroke-width="1.6"/>')
PINE=lambda x,y,s:f'<path d="M{x} {y}L{x-6*s} {y+9*s}H{x-3*s}L{x-8*s} {y+17*s}H{x-4*s}L{x-10*s} {y+26*s}H{x+10*s}L{x+4*s} {y+17*s}H{x+8*s}L{x+3*s} {y+9*s}H{x+6*s}Z M{x} {y+26*s}V{y+30*s}"/>'
I['jilin']=PINE(32,13,1)+PINE(17,26,0.7)+PINE(47,26,0.7)+'<g fill="#fff" stroke="none"><path d="M49 11l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z"/><path d="M15 14l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z"/></g><path d="M12 50H52"/>'
I['heilongjiang']=(f'<path d="{wv(53,11,7,6,2.4)}" stroke-width="1.9"/>'
    +band('M10 47C16 33 24 49 31 38C37 28 27 20 36 15',11,6,INK)
    +'<path d="M36 15C40 12 44 12 47 14L53 14L55 18L50 20L52 24L46 23C43 25 39 23 37 21Z" fill="#fff"/>'
    +'<path d="M42 12L38 6M46 13L45 7M54 17Q57 19 56 23M51 22Q53 26 51 29" stroke-width="2"/>'
    +'<circle cx="46" cy="16.5" r="1.3" fill="'+C+'" stroke="none"/><path d="M50 18.5H54" stroke="'+C+'" stroke-width="1.4"/>'
    +'<path d="M17 37L17 31L21 35M24 43L26 38L28 42M30 32L34 29L34 34M31 24L35 22L34 27" stroke-width="2"/>'
    +'<path d="M10 47L5 51M10 47L8 53M21 46L19 51M23 46L25 51M33 37L35 41" stroke-width="2"/>')
I['jiangsu']=(f'<path d="{wv(44,12,7,5.8,2.4)}M12 51{"".join(" q2.9 -2.2 5.8 0" for _ in range(7))}"/>'
    +'<path d="M32 40V22M32 30Q22 30 20 20Q30 19 32 30M32 25Q40 23 44 13Q34 13 32 25"/><path d="M38 10l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#fff" stroke="none"/>')
I['zhejiang']=band('M44 12C18 14 50 26 26 30C10 34 46 40 30 46C24 48 20 50 18 53',10,5.4)
I['anhui']=('<path d="M32 11L49 17V30Q49 44 32 53Q15 44 15 30V17Z"/><path d="M32 46V22M32 28Q25 26 23 21Q30 21 32 28M32 35Q39 33 41 28Q34 28 32 35M32 42Q25 40 23 35Q30 35 32 42"/>')
I['fujian']=('<circle cx="32" cy="26" r="13"/><rect x="27.5" y="21.5" width="9" height="9"/><path d="M32 13.5V17M32 35V38.5M19.5 26H23M41 26H44.5" stroke-width="1.6"/>'
    +'<path d="M20 42H44V47H20ZM15 47H49V52H15Z"/>')
I['jiangxi']=RIVER+arrow('W')
I['shandong']=MOUNT+arrow('E')
I['henan']=RIVER+arrow('S')
I['hubei']=LAKE+arrow('N')
I['hunan']=LAKE+arrow('S')
I['guangdong']=BROAD+arrow('E')
I['guangxi']=BROAD+arrow('W')
I['hainan']=SEA+arrow('S')
I['sichuan']=''.join(band(d,6,2.6) for d in ['M14 13Q22 22 18 30Q16 38 28 50','M26 13Q30 22 27 30Q26 40 30 50','M38 13Q34 22 37 30Q38 40 34 50','M50 13Q42 22 46 30Q48 38 36 50'])+'<path d="M24 52H40"/>'
I['guizhou']=('<path d="M22 14H42L49 23L32 41L15 23Z"/><path d="M15 23H49M27 14L24 23L32 41M37 14L40 23L32 41" stroke-width="1.7"/>'
    +'<path d="M10 51Q20 43 30 49Q41 42 54 50"/><path d="M46 10l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#fff" stroke="none"/>')
I['yunnan']=CLOUD+arrow('S')
I['tibet']=('<path d="M16 30Q16 18 32 18Q48 18 48 30Z"/><path d="M16 30H48V48H16Z"/><path d="M16 36H48M24 30V48M40 30V48"/><rect x="29" y="31" width="6" height="7" rx="1.5"/>'
    +'<g fill="#fff" stroke="none"><path d="M52 12l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z"/><path d="M46 8l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z"/></g><path d="M12 52H52"/>'+arrow('W'))
I['shaanxi']=GORGE+arrow('W')
I['gansu']=('<path d="M22 20Q22 14 28 14H36Q42 14 42 20V40H22Z"/><path d="M18 40H46M32 40V45M32 14V10M28 10H36M26 22H38" stroke-width="2"/><circle cx="32" cy="47" r="2.4"/>'
    +'<path d="M13 22C13 26 9 27 9 30.5A4 4 0 0 0 17 30.5C17 27 13 26 13 22Z" fill="#fff" stroke="none"/><path d="M51 28C51 31 48 32 48 34.5A3 3 0 0 0 54 34.5C54 32 51 31 51 28Z" fill="#fff" stroke="none"/>')
I['qinghai']=(f'<path d="{wv(32,12,5,8,3.2)}M12 40{"".join(" q4 -3.2 8 0" for _ in range(5))}M12 48{"".join(" q4 -3.2 8 0" for _ in range(5))}"/>'
    +'<path d="M16 22H48" stroke-width="1.8"/><path d="M32 10L35.5 16L32 20L28.5 16Z" fill="#fff"/><path d="M22 15l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="#fff" stroke="none"/>')
I['ningxia']=('<circle cx="32" cy="26" r="8"/><path d="M32 12V8M32 44V40M18 26H14M50 26H46M22 16L19 13M42 16L45 13M22 36L19 39M42 36L45 39"/>'
    +'<path d="M12 46H52M18 51H46" stroke-width="2"/><path d="M14 46Q12 42 9 42" stroke-width="1.6"/>')
I['xinjiang']=('<path d="M10 50Q24 38 34 42Q44 38 54 48"/><path d="M34 42V12"/><path d="M34 13H51L47 19.5L51 26H34Z"/><path d="M42 16.8l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#fff" stroke="none"/>'
    +'<path d="M14 52L18 50M22 49L26 47" stroke-width="1.6"/>')
I['taiwan']=('<path d="M12 16H20V23H27V30H34V37H40"/><path d="M12 16V44"/><path d="M40 37Q46 37 50 31M40 37Q38 45 46 50"/>'
    +f'<path d="M14 44Q26 54 46 52" /><path d="M30 46q2 -1.6 4 0q2 -1.6 4 0M24 42q2 -1.6 4 0" stroke-width="1.6"/><circle cx="48" cy="16" r="4"/>')
I['hong-kong']=('<path d="M12 40Q15 46 21 46H43Q49 46 52 40ZM26 40V16M40 40V22M26 16Q16 24 18 37H26M40 22Q49 28 47 37H40M33 40V30H37L33 27"/>'
    +'<path d="M14 14Q18 12 16 9M19 18Q24 14 21 10M45 13Q49 10 47 7M50 17Q55 14 52 10" stroke-width="1.7"/>'
    +f'<path d="{wv(52,10,6,7.4,2.4)}" stroke-width="1.9"/>')
I['macau']=('<path d="M11 18Q32 9 53 18M15 22Q32 15 49 22M19 22V44M45 22V44M27 22V30M37 22V30M17 30H47M27 30V44M37 30V44"/>'
    +f'<path d="M10 44Q32 50 54 44"/><path d="{wv(51,13,5,7.6,2.4)}" stroke-width="1.9"/>')

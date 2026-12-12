import json, sys
out_dir = sys.argv[1]
creators = [
 ("lena-on-the-line","Lena on the Line","en","LL","#1F4FA8","Solo traveler doing a first long trip through China by high-speed train."),
 ("two-backpacks-east","Two Backpacks East","en","TB","#3F74C0","A couple filming slow city guides with lots of metro and street food."),
 ("mei-and-sam","Mei and Sam Abroad","en","MS","#24539F","Food-first travel videos, usually one neighbourhood at a time."),
 ("pablo-viaja-lento","Pablo Viaja Lento","es","PV","#2C5DB5","Rutas largas en tren con consejos prácticos para viajeros hispanohablantes."),
 ("ana-y-leo","Ana y Leo por Asia","es","AL","#5C88CC","Viajes en familia por Asia con dos niños pequeños."),
 ("camille-en-route","Camille en Route","fr","CR","#1A4596","Carnets de voyage en train, au rythme lent, dans le sud-ouest de la Chine."),
 ("carnets-de-jules","Les Carnets de Jules","fr","CJ","#4A79C4","Balades urbaines et excursions d'une journée, filmées à pied."),
]
trips = [
 ("lena-classics","lena-on-the-line",{"en":"First-timer classics","es":"Clásicos para la primera vez","fr":"Les classiques d'un premier voyage"},True,"#1F4FA8"),
 ("pablo-tren","pablo-viaja-lento",{"en":"Classic China by train","es":"China clásica en tren","fr":"La Chine classique en train"},True,"#C08A2E"),
 ("camille-sud-ouest","camille-en-route",{"en":"The Southwest by train","es":"El suroeste en tren","fr":"Le Sud-Ouest en train"},True,"#6FA0E0"),
 ("tbe-east-west","two-backpacks-east",{"en":"Shanghai to the mountain city","es":"De Shanghái a la ciudad montaña","fr":"De Shanghai à la ville-montagne"},False,"#3F74C0"),
]
def t(s):
    m, ss = s.split(":"); return int(m)*60+int(ss)
# id, creator, lang, title, duration, hoursAgo, trip, [(poi, ts, note, leg)]
V = [
("lena-beijing-3-days","lena-on-the-line","en","Beijing in 3 days: the first-timer route","31:40",200,"lena-classics",[
 ("tiananmen-square","01:10","Passport check at the entrance took about 20 minutes","Walk north through the Meridian Gate"),
 ("forbidden-city","03:20","Booked the timed ticket three days ahead","Exit north and cross the road, 5 min"),
 ("jingshan-park","09:45","The view back over the palace roofs","Taxi, about 15 min"),
 ("nanluoguxiang","12:30","Skipped the main lane for the side hutongs","Walk, about 15 min"),
 ("houhai","15:05","Sunset walk around the lake","Metro, next morning"),
 ("temple-of-heaven","18:40","Morning tai chi and singing groups","Tour bus from Dongzhimen, about 1.5 h"),
 ("mutianyu","23:10","Cable car up, toboggan down","")]),
("lena-xian-2-days","lena-on-the-line","en","Xi'an in 2 days: warriors, walls and night food","26:15",96,"lena-classics",[
 ("terracotta-army","01:30","Pit 1 first, before the tour groups","Bus 306 back to the station, about 1 h"),
 ("xian-city-wall","08:20","Rented bikes at the South Gate","Walk inside the wall, 15 min"),
 ("bell-tower","13:05","Lit up after dark","Walk, 5 min"),
 ("muslim-quarter","15:40","Roujiamo, persimmon cakes and lamb skewers","Walk, 5 min"),
 ("great-mosque-xian","19:30","Quiet courtyards just off the food street","Metro line 2, about 20 min"),
 ("giant-wild-goose-pagoda","22:10","Fountain show at 9 pm","")]),
("lena-chengdu-48-hours","lena-on-the-line","en","48 hours in Chengdu: pandas, teahouses and fire hotpot","24:18",5,"lena-classics",[
 ("panda-base","01:42","Arrived at opening, when the pandas are most active","Metro and walk, about 40 min"),
 ("wenshu-monastery","06:10","Vegetarian lunch at the monastery","Walk, about 20 min"),
 ("peoples-park-chengdu","09:35","Tea by the lake and an ear-cleaning stall","Walk, about 15 min"),
 ("kuanzhai-alley","12:48","Restored Qing-era lanes, busy after 4 pm","Taxi, about 15 min"),
 ("jinli","16:20","Street snacks at dusk","Walk, about 20 min"),
 ("yulin","20:05","Local hotpot spot, mild broth on the side","")]),
("tbe-shanghai-by-metro","two-backpacks-east","en","Shanghai by metro: 3 days, 9 neighborhoods","34:50",600,"tbe-east-west",[
 ("peoples-square","00:55","Started at the metro hub","Walk east, 10 min"),
 ("nanjing-road","03:10","Busy even on a weekday morning","Walk to the river, 15 min"),
 ("the-bund","06:40","Came back again after dark","Walk, 15 min"),
 ("yu-garden","10:20","Xiaolongbao queue at the bazaar","Metro line 10, then walk"),
 ("tianzifang","14:00","Lost in the lanes for an hour","Taxi, about 15 min"),
 ("french-concession","17:35","Coffee on Wukang Road","Metro line 2"),
 ("jingan-temple","22:05","Gold roofs between the malls","Metro line 2 under the river"),
 ("oriental-pearl-tower","25:40","Glass floor on the lower deck","Walk, 10 min"),
 ("shanghai-tower","29:15","Sunset from the top deck","")]),
("tbe-zhujiajiao","two-backpacks-east","en","Zhujiajiao water town, then the Bund at night","16:20",580,"tbe-east-west",[
 ("zhujiajiao","01:00","Metro line 17 to the end of the line","Metro back into the city, about 1 h"),
 ("the-bund","10:30","Night lights from the promenade","")]),
("tbe-chongqing-unreal","two-backpacks-east","en","Chongqing is unreal: monorails, stairs and hotpot","28:30",420,"tbe-east-west",[
 ("liziba","01:20","Watched the train go through the building","Walk uphill, about 20 min"),
 ("eling-park","05:45","View over both rivers","Metro, about 20 min"),
 ("jiefangbei","10:10","Lunch in the side streets","Walk, 10 min"),
 ("hongyadong","14:30","Took the lifts down eleven floors","Walk, 15 min"),
 ("yangtze-cableway","19:00","Forty-minute queue at sunset","Taxi up the hill, about 25 min"),
 ("nanshan-viewpoint","23:40","The night panorama","")]),
("mei-sam-xian-food","mei-and-sam","en","What we ate in Xi'an's Muslim Quarter","18:05",30,None,[
 ("bell-tower","00:40","Met our food guide here","Walk, 5 min"),
 ("muslim-quarter","02:15","Biangbiang noodles and cold rice noodles","Walk, 3 min"),
 ("great-mosque-xian","11:30","A calm break between snacks","Walk, about 15 min"),
 ("xian-city-wall","14:20","Walked off dinner on the wall","")]),
("mei-sam-museum-huashan","mei-and-sam","en","Shaanxi History Museum, the Wild Goose Pagoda and Mount Hua","21:40",300,None,[
 ("shaanxi-history-museum","01:05","Booked the free tickets a week ahead","Walk, 10 min"),
 ("giant-wild-goose-pagoda","07:50","Evening fountain show","High-speed train and bus next morning, about 2 h"),
 ("huashan","11:30","North Peak cable car, West Peak on foot","")]),
("pablo-pekin-3-dias","pablo-viaja-lento","es","Pekín en 3 días: la ruta que sí funciona","29:10",150,"pablo-tren",[
 ("forbidden-city","01:00","Entered by the Meridian Gate at opening","Walk north, 5 min"),
 ("jingshan-park","07:30","Best view of the palace","Taxi, 15 min"),
 ("lama-temple","10:15","Incense and the sandalwood Buddha","Walk, 20 min"),
 ("nanluoguxiang","13:40","Hutong lunch","Metro and bus, about 1 h"),
 ("summer-palace","16:20","Boat across Kunming Lake","Private car next morning, 1.5 h"),
 ("mutianyu","21:00","Walked to tower 23","Car back to the centre, 1.5 h"),
 ("wangfujing","26:30","Dinner on the shopping street","")]),
("pablo-xian-tren-bala","pablo-viaja-lento","es","Xi'an en tren bala: guerreros y muralla en bici","22:30",60,"pablo-tren",[
 ("terracotta-army","02:10","Took bus 306 from the station","Bus back into the city, about 1 h"),
 ("xian-city-wall","10:40","Full loop by bike in two hours","Walk, 10 min"),
 ("muslim-quarter","17:20","Dinner and night market","")]),
("pablo-shanghai-48-horas","pablo-viaja-lento","es","Shanghái en 48 horas","25:00",8,"pablo-tren",[
 ("the-bund","01:20","Arrived by metro at sunrise","Walk, 15 min"),
 ("yu-garden","05:40","Garden first, bazaar after","Metro line 10"),
 ("nanjing-road","10:15","Neon at night","Metro line 2"),
 ("french-concession","14:30","Bike share between the cafés","Metro under the river"),
 ("shanghai-tower","20:00","Skyline at blue hour","")]),
("ana-leo-chengdu-3-dias","ana-y-leo","es","Chengdu con pandas y hotpot: guía de 3 días","27:45",720,None,[
 ("panda-base","01:30","The kids saw the red pandas too","Metro, about 50 min"),
 ("peoples-park-chengdu","08:10","Tea and sunflower seeds","Metro line 1"),
 ("wuhou-shrine","12:40","Three Kingdoms history for the kids","Walk next door"),
 ("jinli","16:05","Lanterns and snacks","Taxi, about 20 min"),
 ("du-fu-cottage","19:50","A quiet morning in the gardens","Metro, about 25 min"),
 ("taikoo-li","23:30","The climbing panda on IFS","")]),
("ana-leo-leshan","ana-y-leo","es","Excursión al Buda de Leshan desde Chengdu","16:30",700,None,[
 ("leshan-buddha","02:00","Walked down the cliff stairway","High-speed train back to Chengdu, about 1 h"),
 ("jinli","13:10","Dinner back in Chengdu","")]),
("ana-leo-pekin-ninos","ana-y-leo","es","Pekín con niños: muralla, palacio y patos","21:00",18,None,[
 ("temple-of-heaven","01:15","Played hacky sack with locals","Metro, about 25 min"),
 ("forbidden-city","05:30","Pram-friendly route on the east side","Walk, 15 min"),
 ("wangfujing","11:40","Peking duck lunch","Private car, 1.5 h"),
 ("mutianyu","15:10","The toboggan was the highlight","")]),
("camille-chongqing-nuit","camille-en-route","fr","Chongqing la nuit : téléphérique, Hongyadong et escaliers","23:20",50,"camille-sud-ouest",[
 ("jiefangbei","00:50","Started at the Liberation Monument","Walk, 10 min"),
 ("yangtze-cableway","04:30","Crossed the river at dusk","Taxi up the hill"),
 ("nanshan-viewpoint","09:15","Panorama from the south bank","Taxi back across the bridge"),
 ("chaotianmen","15:00","Where the two rivers meet","Walk, 10 min"),
 ("hongyadong","18:40","The famous night view","")]),
("camille-chengdu-douceur","camille-en-route","fr","Chengdu en douceur : thé, pandas et opéra","20:10",2,"camille-sud-ouest",[
 ("panda-base","01:10","First bus of the morning","Metro, about 40 min"),
 ("wenshu-monastery","07:25","Lunch at the monastery","Walk, 20 min"),
 ("peoples-park-chengdu","11:00","Afternoon tea at the lake","Walk, 15 min"),
 ("kuanzhai-alley","15:30","Sichuan opera and face-changing","")]),
("jules-shanghai-concession-bund","carnets-de-jules","fr","Shanghai : de la concession française au Bund","19:55",130,None,[
 ("french-concession","01:00","Wukang Mansion at 9 am","Walk, about 30 min"),
 ("tianzifang","06:20","Lanes and small shops","Metro line 9"),
 ("yu-garden","11:10","Garden and teahouse","Walk, 15 min"),
 ("the-bund","15:45","Promenade at sunset","")]),
("jules-ciqikou-wulong","carnets-de-jules","fr","Wulong et Ciqikou depuis Chongqing","24:40",250,None,[
 ("ciqikou","01:30","Morning in the old town","Train and shuttle bus, about 3 h"),
 ("wulong-karst","09:10","Walked under the three bridges","")]),
]
pois = {p["id"]: p for p in json.load(open(f"{out_dir}/pois.json"))}
videos, stops = [], []
for (vid, cr, lang, title, dur, hrs, trip, ss) in V:
    cities = []
    for (poi, *_ ) in ss:
        c = pois[poi]["cityId"]
        if c not in cities: cities.append(c)
    videos.append({"id": vid, "youtubeVideoId": None, "creatorId": cr, "language": lang, "title": title,
      "durationSec": t(dur), "publishedAt": None, "publishedHoursAgo": hrs, "cityIds": cities,
      "tripId": trip, "status": "published", "sample": True})
    for k, (poi, ts, note, leg) in enumerate(ss):
        stops.append({"videoId": vid, "poiId": poi, "seq": k + 1, "startSec": t(ts),
          "note": {"en": note}, "legToNext": {"en": leg} if leg else None,
          "source": "manual", "confidence": 1.0, "reviewStatus": "approved"})
json.dump([{"id": i, "name": n, "language": l, "initials": ini, "tint": tint, "youtubeChannelId": None,
            "bio": b, "sample": True} for (i, n, l, ini, tint, b) in creators],
          open(f"{out_dir}/creators.json", "w"), ensure_ascii=False, indent=1)
json.dump([{"id": i, "creatorId": c, "name": n, "inProgress": ip, "color": col} for (i, c, n, ip, col) in trips],
          open(f"{out_dir}/trips.json", "w"), ensure_ascii=False, indent=1)
json.dump(videos, open(f"{out_dir}/videos.json", "w"), ensure_ascii=False, indent=1)
json.dump(stops, open(f"{out_dir}/video_stops.json", "w"), ensure_ascii=False, indent=1)
print(len(videos), "videos", len(stops), "stops")
# sanity: stop times increasing and within duration
for v in videos:
    vs = [s for s in stops if s["videoId"] == v["id"]]
    assert all(a["startSec"] < b["startSec"] for a, b in zip(vs, vs[1:])), v["id"]
    assert vs[-1]["startSec"] < v["durationSec"], v["id"]

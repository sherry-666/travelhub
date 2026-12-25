import { LOCALES, type I18nText, type Locale } from './types';

export const isLocale = (x: string): x is Locale => (LOCALES as readonly string[]).includes(x);

/** Pick a language from localized text, falling back to English. */
export function tr(text: I18nText | null | undefined, locale: Locale): string {
  if (!text) return '';
  return text[locale] ?? text.en;
}
/** True when the text exists only in English for this locale (shown with a small tag). */
export const isFallback = (text: I18nText | null | undefined, locale: Locale) =>
  !!text && locale !== 'en' && !text[locale];

const en = {
  notFound: { title: 'Page not found', text: 'This page doesn’t exist, or the link is out of date.', home: 'Back to the home page' },
  nav: { destinations: 'Explore', routes: 'Videos', creators: 'Creators', search: 'Search a city, sight or creator', searchLabel: 'Search' },
  langName: { en: 'English', es: 'Español', fr: 'Français', pt: 'Português', zh: '中文' },
  /** A video's spoken language, named in the site's language. */
  videoLang: { en: 'English', es: 'Spanish', fr: 'French', pt: 'Portuguese', zh: 'Chinese' },
  videoLangLabel: 'Video language: {lang}',
  home: {
    eyebrow: '{cities} cities · {creators} creators · {routes} mapped videos',
    title: 'Find and plan your next trip with Go China',
    lede: 'Discover China through the eyes of YouTube travel creators. Pick a city, watch real videos and find the places, sights and food they featured.',
    explore: 'Explore {city}', watch: 'Watch a video',
    modeLive: 'China on YouTube', modeGuides: 'City guides',
    prevVideo: 'Previous video', nextVideo: 'Next video', pause: 'Pause slideshow', resume: 'Resume slideshow',
    liveNote: 'Travel videos posted in the last 30 days', guidesNote: '{n} cities with guides',
    legendFresh: 'Uploaded in the last 7 days', legendWeek: 'Earlier', legendTrip: 'Trip in progress',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Show all of China',
    watchRoute: 'Watch video', openGuide: 'Open city guide',
    prevCity: 'Previous city', nextCity: 'Next city',
    justUploaded: 'Just uploaded', justUploadedSub: 'The newest videos, newest first.',
    showOnMap: 'Show on map', noneThisWeek: 'No new videos in the last 30 days', recentVideos: 'Recent videos', topDest: 'Top destinations', topDestSub: 'Where the most creators have filmed.', topSights: 'Top sights', creatorsOne: '{n} creator', creatorsN: '{n} creators', videosIn: 'Videos in {city}', allDestinations: 'All destinations', exploreChina: 'Explore China',
    viewAllVideos: 'View all videos', viewRoute: 'Explore places', exploreShort: 'Explore', moreCities: '{n} more cities', goToVideo: 'Go to video {n} of {total}', recentVideosRow: 'Recent videos, swipe for more', allVideosTitle: 'All videos', allVideosSub: 'Every travel video with its places mapped, newest first.',
    liveSub: 'Discover where creators have been in China.', placesFeatured: '{n} places featured', placeFeatured: '1 place featured', featuredPlaces: 'Featured places', morePlaces: '{n} more places', morePlace: '1 more place',
  },
  common: {
    approxMap: 'Some places don’t have an exact spot on the map yet, so the map marks the city. Each place’s address from its sign is in the list.', approxArea: '{city}: exact spots not mapped yet', signAddress: 'Address on the sign',
    stops: '{n} places', place: '1 place', videos: '{n} videos', sights: '{n} sights', visits: '{n} visits', minutes: '{n} min', pages: 'Pages', prevPage: 'Previous page', nextPage: 'Next page',
    sample: 'Sample data', sampleNote: 'Creators and videos on this site are invented sample data until real channels are added.',
    englishOnly: 'English only', allLanguages: 'All languages', bestTime: 'Best time to go', days: 'Suggested stay',
    daysValue: '{n} days', visitTime: 'Time to allow', halfDay: 'Half day', fullDay: 'Full day',
    mapCredit: 'Map data © OpenStreetMap contributors. Land outline: Natural Earth.', ytCredit: 'Videos play in YouTube’s embedded player.', footer: 'Footer',
    straightLines: 'Pins mark places seen in the videos. They don’t show a travel route.',
    agoMin: '{n} min ago', agoH: '{n} h ago', agoD: '{n} d ago', viewAll: 'View all', tryAgain: 'Try again', inProgress: 'In progress',
  },
  tags: { food: 'Food', nature: 'Nature', culture: 'Culture', all: 'All', filter: 'Show places by topic' },
  poiTypes: { restaurant: 'Restaurant', landmark: 'Landmark', shop: 'Shop', nature: 'Nature spot', cafe: 'Café', street: 'Street', market: 'Market', park: 'Park', village: 'Village', museum: 'Museum', viewpoint: 'Viewpoint', temple: 'Temple', other: 'Place', neighborhood: 'Neighbourhood', hotel: 'Hotel', 'theme-park': 'Theme park', mountain: 'Mountain', waterfront: 'Waterfront', lake: 'Lake', transport: 'Transport', venue: 'Venue', 'food-street': 'Food street', bar: 'Bar', beach: 'Beach', show: 'Show', square: 'Square', 'great-wall': 'Great Wall', mosque: 'Mosque', palace: 'Palace', garden: 'Garden', cave: 'Cave', spa: 'Spa', zoo: 'Zoo', 'street-food': 'Street food', clinic: 'Clinic', pagoda: 'Pagoda', wall: 'City wall', 'water-town': 'Water town' } as Record<string, string>,
  city: {
    whoCame: 'Creators who visited', creatorVideos: '{n} videos', creatorPlaces: '{n} places', tripCity: 'Plan {city} on Trip.com',
    sightsTitle: 'Popular places in {city}', routesTitle: 'Videos featuring {city}', mapTitle: 'Places creators visited',
    sightGuide: 'Sight guide', inVideos: 'In {n} videos', noVideos: 'No videos in this language yet.',
  },
  video: {
    by: 'by', watchOnYt: 'Watch on YouTube', stopOf: 'Place {n} of {total}. Tap a place or a time to jump the video there.',
    prev: 'Previous place', next: 'Next place', routeTitle: 'Places in this video', play: 'Play {t}',
    watched: 'Watched so far', ahead: 'Still ahead', aiNote: 'AI found these places in the video, so there may be mistakes.',
    ytFailed: 'YouTube isn’t loading', ytFailedHint: 'It is blocked in mainland China. The rest of this page still works.',
    orderNote: 'Listed in the order they appear in the video. This isn’t a suggested travel route.', pinsNote: 'Each pin is a place seen in the video. Pins don’t show a travel route.', seenAt: 'Seen at', timesSeen: 'Seen {n} times in the video',
    samplePlayer: 'Sample video', samplePlayerNote: 'This is invented sample data, so there is no YouTube video to play. The timeline below runs on its own so you can see the map follow along.',
    playSim: 'Play', pauseSim: 'Pause', speed: 'Speed', published: 'Published {date}', partOfTrip: 'Part of the trip',
    miniPlayer: 'Mini player', backToVideo: 'Back to the video', closeMini: 'Close the mini player',
    nowWatching: 'Now watching', featuredPlace: 'Featured place', placesTab: 'Places', mapTab: 'Map', tabsLabel: 'Places and map',
    explorePlace: 'Explore place', prevClip: 'Previous clip', nextClip: 'Next clip', creatorsVisited: '{n} creators visited', playing: 'Playing',
    watchAt: 'Watch at {t}', placeOfLabel: 'Place {n} of {total}', closeInfo: 'Close',
    allApprox: 'Exact spots for these places aren’t on the map yet, so the map marks their cities.',
    areaPlaces: '{city}: {n} places without an exact spot', areaPlace: '{city}: 1 place without an exact spot',
    mapHint: 'Tap a pin to see the place. The video only jumps when you tap a time.',
    cityLinks: 'Cities in this video', discoverOne: 'Discover more of {city}', discoverMany: 'Discover these cities', chooseCity: 'Choose a city', exploreCity: 'Explore {city}',
    oneCreator: '1 creator', nCreators: '{n} creators', oneVideo: '1 video', nVideos: '{n} videos', videosOfCity: 'Videos featuring {city}', stampEarned: 'Passport stamp for {city}: you’ve been there',
  },
  creator: {
    destination: 'Destination', style: 'Travel style', view: 'View footprint', reset: 'Clear filters',
    noCreators: 'No creators match these filters.', noCities: 'No matching cities.', search: 'Search cities',
    cities: 'Cities', journeys: 'Places', allCities: 'All cities', seeStops: 'View all {n} places', fewer: 'Show fewer places',
    watch: 'Watch full video', season: 'Season {n}', singleStop: '1 place', city: '1 city', cityCount: '{n} cities',
    video: '1 video', place: '1 place', placeCount: '{n} places',
    styles: { adventure: 'Adventure', motorcycle: 'Motorcycle', solo: 'Solo travel', food: 'Street food', culture: 'Local culture',
      family: 'Family', road: 'Road trips', urban: 'City life', nature: 'Nature', couple: 'Couple', travel: 'Travel' },
    footprint: 'Footprint in China', placesVisited: '{n} places in {c} cities', trips: 'Trips', allTrips: 'All videos',
    videosTitle: 'Videos', channel: 'Channel',
    citiesVisited: 'Cities visited', mapHint: 'Tap a dot to explore a city’s places and videos.', topPlaces: 'Top places they visited', morePlaces: '+{n} more',
  },
  poi: {
    approxNote: 'The exact spot isn’t on the map yet, so the map shows {city}.',
    nearNote: 'Close, not exact: the pin marks its street or a spot nearby.',
    whoCame: 'Creators who visited', tripPlace: 'See it on Trip.com',
    about: 'About', practical: 'Before you go', hours: 'Opening hours', price: 'Tickets', getting: 'Getting there',
    toFill: 'To be added after checking the official site', inVideos: 'Videos featuring this place', jumpAt: 'Jumps to {t}',
    otherSights: 'More in {city}', coords: 'Coordinates (WGS-84)',
  },
  seo: { videoBy: 'China travel video by {creator}: {cities}.', videoPlaces: 'Places in this video: {list}.' },
  lists: {
    destinationsTitle: 'Explore', allTitle: 'All destinations', kindCity: 'Destination', destinationsSub: '{n} cities so far. More are added as new videos are mapped.',
    provNone: 'No mapped videos here yet.', provAria: 'Map of China’s provinces, each labelled with the meaning of its Chinese name',
    searchCities: 'Search a city or province', cityProvinces: 'Municipalities and special regions',
    creatorsTitle: 'Creators', creatorsSub: 'Follow their footsteps in China.',
    searchTitle: 'Search', searchNone: 'Nothing found for “{q}”.', searchHint: 'Try a city, a sight or a creator name.',
    searchCount: 'Results for “{q}”: {n}', searchClose: 'No exact match for “{q}”. These come closest:',
    searchLoading: 'Loading…', searchFailed: 'Search didn’t load. Check your connection and try again.',
    filterLang: 'Video language', filterCity: 'City',
  },
  explore: {
    provincePhotos: 'Province photos · Resized and cropped for display', tabCities: 'Featured cities',
    tabProvinces: 'Explore provinces', allChina: 'All of China', see: 'See {x}', topIn: 'Top destinations in {x}', allIn: 'All destinations in {x}', close: 'Close',
    findTitle: 'Find my trip', findSub: 'Tell us when you’re going, then pick between two kinds of trip {n} times. Slide toward the one you prefer, or leave it in the middle if you like both. We’ll match you with the places in China that fit you best.',
    start: 'Start', back: 'Back', next: 'Next', seeMatches: 'See my matches', again: 'Start over',
    qOf: 'Question {i} of {n}', seasonQ: 'When are you going?', pairQ: 'Your pick?',
    spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', notSure: 'I don’t know yet', notSureSub: 'We’ll suggest the best time to go.',
    springMonths: 'Mar–May', summerMonths: 'Jun–Aug', autumnMonths: 'Sep–Nov', winterMonths: 'Dec–Feb',
    strong: 'Much prefer', lean: 'Lean toward', both: 'Both equally',
    resultsTitle: 'Your best matches', because: 'Because you like {list}', and: 'and', bestIn: '{season} is one of its best times', bestTime: 'Best time to go', seasonPoor: '{season} isn’t its best time', citiesHere: 'Cities with videos',
    reveal: 'Reveal', revealHint: 'Tap Reveal to see where', skip: 'Skip', watchAgain: 'Watch again', watchAgainLabel: 'Watch the video of {name} again', hidden: 'Match #{i}, still hidden', clipLabel: 'Short photo clip of {name}', videoLabel: 'Short video of {name}', mute: 'Mute music', unmute: 'Turn music on',
  },
  photos: {
    photo: 'Photo:', credits: 'Photo credits', creditsTitle: 'Photo credits',
    creditsIntro: 'The city photos come from Wikimedia Commons, except two from Pexels, and are used under the free licences shown. Thank you to every photographer.',
    tilesNote: 'City photos from Wikimedia Commons and Pexels.', seeCredits: 'See photo credits',
    noPhoto: 'No free photo yet', city: 'City', author: 'Photographer', licence: 'Licence', tripsTitle: 'Photos in the trip finder clips', tripsIntro: 'Real photos shown in the short clips of the Find my trip results.', musicTitle: 'Music in the trip finder clips', musicIntro: 'Recordings played under the clips, one per trip, all free to use.', composer: 'Music by', videosTitle: 'Video clips in the trip finder', videosIntro: 'Real footage, free to use, cut to music made for Go China.', footage: 'Footage', musicMadeWith: 'music made with',
  },
};
export type Dict = typeof en;

const es: Dict = {
  notFound: { title: 'Página no encontrada', text: 'Esta página no existe o el enlace está desactualizado.', home: 'Volver al inicio' },
  nav: { destinations: 'Explorar', routes: 'Vídeos', creators: 'Creadores', search: 'Busca una ciudad, lugar o creador', searchLabel: 'Buscar' },
  langName: en.langName,
  videoLang: { en: 'Inglés', es: 'Español', fr: 'Francés', pt: 'Portugués', zh: 'Chino' },
  videoLangLabel: 'Idioma del vídeo: {lang}',
  home: {
    eyebrow: '{cities} ciudades · {creators} creadores · {routes} vídeos en el mapa',
    title: 'Encuentra y planea tu próximo viaje con Go China',
    lede: 'Descubre China con los ojos de creadores de viajes de YouTube. Elige una ciudad, mira vídeos reales y encuentra los lugares, la comida y las experiencias que muestran.',
    explore: 'Explorar {city}', watch: 'Ver un vídeo',
    modeLive: 'China en YouTube', modeGuides: 'Guías de ciudad',
    prevVideo: 'Vídeo anterior', nextVideo: 'Vídeo siguiente', pause: 'Pausar presentación', resume: 'Reanudar presentación',
    liveNote: 'Vídeos de viajes publicados en los últimos 30 días', guidesNote: '{n} ciudades con guía',
    legendFresh: 'Subido en los últimos 7 días', legendWeek: 'Antes', legendTrip: 'Viaje en curso',
    zoomIn: 'Acercar', zoomOut: 'Alejar', zoomReset: 'Ver toda China',
    watchRoute: 'Ver vídeo', openGuide: 'Abrir guía',
    prevCity: 'Ciudad anterior', nextCity: 'Ciudad siguiente',
    justUploaded: 'Recién subidos', justUploadedSub: 'Los vídeos más nuevos.',
    showOnMap: 'Ver en el mapa', noneThisWeek: 'No hay vídeos nuevos en los últimos 30 días', recentVideos: 'Vídeos recientes', topDest: 'Destinos más populares', topDestSub: 'Donde más creadores han grabado.', topSights: 'Lugares destacados', creatorsOne: '{n} creador', creatorsN: '{n} creadores', videosIn: 'Vídeos en {city}', allDestinations: 'Todos los destinos', exploreChina: 'Explora China',
    viewAllVideos: 'Ver todos los vídeos', viewRoute: 'Explorar lugares', exploreShort: 'Explorar', moreCities: '{n} ciudades más', goToVideo: 'Ir al vídeo {n} de {total}', recentVideosRow: 'Vídeos recientes, desliza para ver más', allVideosTitle: 'Todos los vídeos', allVideosSub: 'Todos los vídeos de viaje con sus lugares en el mapa, del más nuevo al más antiguo.',
    liveSub: 'Descubre dónde han estado los creadores en China.', placesFeatured: '{n} lugares destacados', placeFeatured: '1 lugar destacado', featuredPlaces: 'Lugares destacados', morePlaces: '{n} lugares más', morePlace: '1 lugar más',
  },
  common: {
    approxMap: 'Algunos lugares aún no tienen ubicación exacta en el mapa, así que se marca la ciudad. La dirección del letrero de cada lugar está en la lista.', approxArea: '{city}: ubicaciones exactas pendientes', signAddress: 'Dirección del letrero',
    stops: '{n} lugares', place: '1 lugar', videos: '{n} vídeos', sights: '{n} lugares', visits: '{n} visitas', minutes: '{n} min', pages: 'Páginas', prevPage: 'Página anterior', nextPage: 'Página siguiente',
    sample: 'Datos de ejemplo', sampleNote: 'Los creadores y vídeos de este sitio son datos de ejemplo inventados hasta que se añadan canales reales.',
    englishOnly: 'Solo en inglés', allLanguages: 'Todos los idiomas', bestTime: 'Mejor época', days: 'Estancia recomendada',
    daysValue: '{n} días', visitTime: 'Tiempo necesario', halfDay: 'Medio día', fullDay: 'Día completo',
    mapCredit: 'Datos del mapa © colaboradores de OpenStreetMap. Contorno terrestre: Natural Earth.', ytCredit: 'Los vídeos se ven en el reproductor integrado de YouTube.', footer: 'Pie de página',
    straightLines: 'Los puntos marcan lugares que aparecen en los vídeos. No muestran una ruta de viaje.',
    agoMin: 'hace {n} min', agoH: 'hace {n} h', agoD: 'hace {n} d', viewAll: 'Ver todo', tryAgain: 'Reintentar', inProgress: 'En curso',
  },
  tags: { food: 'Comida', nature: 'Naturaleza', culture: 'Cultura', all: 'Todo', filter: 'Ver lugares por tema' },
  poiTypes: { restaurant: 'Restaurante', landmark: 'Lugar emblemático', shop: 'Tienda', nature: 'Naturaleza', cafe: 'Café', street: 'Calle', market: 'Mercado', park: 'Parque', village: 'Pueblo', museum: 'Museo', viewpoint: 'Mirador', temple: 'Templo', other: 'Lugar', neighborhood: 'Barrio', hotel: 'Hotel', 'theme-park': 'Parque temático', mountain: 'Montaña', waterfront: 'Paseo junto al agua', lake: 'Lago', transport: 'Transporte', venue: 'Recinto', 'food-street': 'Calle de comida', bar: 'Bar', beach: 'Playa', show: 'Espectáculo', square: 'Plaza', 'great-wall': 'Gran Muralla', mosque: 'Mezquita', palace: 'Palacio', garden: 'Jardín', cave: 'Cueva', spa: 'Spa', zoo: 'Zoo', 'street-food': 'Comida callejera', clinic: 'Clínica', pagoda: 'Pagoda', wall: 'Muralla', 'water-town': 'Pueblo de canales' },
  city: {
    whoCame: 'Creadores que lo han visitado', creatorVideos: '{n} vídeos', creatorPlaces: '{n} lugares', tripCity: 'Planifica {city} en Trip.com',
    sightsTitle: 'Lugares populares en {city}', routesTitle: 'Vídeos sobre {city}', mapTitle: 'Lugares que visitaron los creadores',
    sightGuide: 'Guía del lugar', inVideos: 'En {n} vídeos', noVideos: 'Aún no hay vídeos en este idioma.',
  },
  video: {
    by: 'de', watchOnYt: 'Ver en YouTube', stopOf: 'Lugar {n} de {total}. Toca un lugar o un tiempo para saltar a ese momento.',
    prev: 'Lugar anterior', next: 'Lugar siguiente', routeTitle: 'Lugares de este vídeo', play: 'Ver {t}',
    watched: 'Visto', ahead: 'Por ver', aiNote: 'Una IA identificó estos lugares en el vídeo, así que puede haber errores.',
    ytFailed: 'YouTube no se carga', ytFailedHint: 'Está bloqueado en China continental. El resto de la página sigue funcionando.',
    orderNote: 'Aparecen en el orden en que salen en el vídeo. No es una ruta de viaje recomendada.', pinsNote: 'Cada punto es un lugar que aparece en el vídeo. Los puntos no muestran una ruta de viaje.', seenAt: 'Aparece en', timesSeen: 'Aparece {n} veces en el vídeo',
    samplePlayer: 'Vídeo de ejemplo', samplePlayerNote: 'Son datos de ejemplo inventados, así que no hay vídeo de YouTube. La línea de tiempo avanza sola para que veas cómo el mapa la sigue.',
    playSim: 'Reproducir', pauseSim: 'Pausa', speed: 'Velocidad', published: 'Publicado el {date}', partOfTrip: 'Parte del viaje',
    miniPlayer: 'Minirreproductor', backToVideo: 'Volver al vídeo', closeMini: 'Cerrar el minirreproductor',
    nowWatching: 'Viendo ahora', featuredPlace: 'Lugar destacado', placesTab: 'Lugares', mapTab: 'Mapa', tabsLabel: 'Lugares y mapa',
    explorePlace: 'Ver lugar', prevClip: 'Clip anterior', nextClip: 'Clip siguiente', creatorsVisited: '{n} creadores estuvieron aquí', playing: 'Reproduciendo',
    watchAt: 'Ver en {t}', placeOfLabel: 'Lugar {n} de {total}', closeInfo: 'Cerrar',
    allApprox: 'Estos lugares aún no tienen ubicación exacta en el mapa, así que se marcan sus ciudades.',
    areaPlaces: '{city}: {n} lugares sin ubicación exacta', areaPlace: '{city}: 1 lugar sin ubicación exacta',
    mapHint: 'Toca un punto para ver el lugar. El vídeo solo salta cuando tocas un tiempo.',
    cityLinks: 'Ciudades de este vídeo', discoverOne: 'Descubre más de {city}', discoverMany: 'Descubre estas ciudades', chooseCity: 'Elige una ciudad', exploreCity: 'Explora {city}',
    oneCreator: '1 creador', nCreators: '{n} creadores', oneVideo: '1 vídeo', nVideos: '{n} vídeos', videosOfCity: 'Vídeos de {city}', stampEarned: 'Sello del pasaporte de {city}: ya has estado allí',
  },
  creator: {
    destination: 'Destino', style: 'Estilo de viaje', view: 'Ver su huella', reset: 'Borrar filtros',
    noCreators: 'Ningún creador coincide con estos filtros.', noCities: 'No se encontraron ciudades.', search: 'Buscar ciudades',
    cities: 'Ciudades', journeys: 'Lugares', allCities: 'Todas las ciudades', seeStops: 'Ver los {n} lugares', fewer: 'Ver menos lugares',
    watch: 'Ver vídeo completo', season: 'Temporada {n}', singleStop: '1 lugar', city: '1 ciudad', cityCount: '{n} ciudades',
    video: '1 vídeo', place: '1 lugar', placeCount: '{n} lugares',
    styles: { adventure: 'Aventura', motorcycle: 'Moto', solo: 'En solitario', food: 'Comida callejera', culture: 'Cultura local',
      family: 'En familia', road: 'Por carretera', urban: 'Vida urbana', nature: 'Naturaleza', couple: 'En pareja', travel: 'Viajes' },
    footprint: 'Huella en China', placesVisited: '{n} lugares en {c} ciudades', trips: 'Viajes', allTrips: 'Todos los vídeos',
    videosTitle: 'Vídeos', channel: 'Canal',
    citiesVisited: 'Ciudades visitadas', mapHint: 'Toca un punto para ver los lugares y los vídeos de una ciudad.', topPlaces: 'Lugares destacados de sus vídeos', morePlaces: '+{n} más',
  },
  poi: {
    approxNote: 'El lugar exacto aún no está en el mapa, así que se muestra {city}.',
    nearNote: 'Cerca, pero no exacto: el pin marca su calle o un punto cercano.',
    whoCame: 'Creadores que lo han visitado', tripPlace: 'Ver en Trip.com',
    about: 'Sobre el lugar', practical: 'Antes de ir', hours: 'Horario', price: 'Entradas', getting: 'Cómo llegar',
    toFill: 'Se añadirá tras comprobar la web oficial', inVideos: 'Vídeos con este lugar', jumpAt: 'Salta a {t}',
    otherSights: 'Más en {city}', coords: 'Coordenadas (WGS-84)',
  },
  seo: { videoBy: 'Vídeo de viaje por China de {creator}: {cities}.', videoPlaces: 'Lugares de este vídeo: {list}.' },
  lists: {
    destinationsTitle: 'Explorar', allTitle: 'Todos los destinos', kindCity: 'Destino', destinationsSub: '{n} ciudades por ahora. Se añaden más a medida que se mapean nuevos vídeos.',
    provNone: 'Aún no hay vídeos mapeados aquí.', provAria: 'Mapa de las provincias de China, cada una con el significado de su nombre chino',
    searchCities: 'Busca una ciudad o provincia', cityProvinces: 'Municipios y regiones especiales',
    creatorsTitle: 'Creadores', creatorsSub: 'Sigue sus pasos por China.',
    searchTitle: 'Buscar', searchNone: 'No hay resultados para «{q}».', searchHint: 'Prueba con una ciudad, un lugar o un creador.',
    searchCount: 'Resultados para «{q}»: {n}', searchClose: 'No hay resultados exactos para «{q}». Esto es lo más parecido:',
    searchLoading: 'Cargando…', searchFailed: 'La búsqueda no se ha cargado. Comprueba tu conexión e inténtalo de nuevo.',
    filterLang: 'Idioma del vídeo', filterCity: 'Ciudad',
  },
  explore: {
    provincePhotos: 'Fotos de las provincias · Redimensionadas y recortadas', tabCities: 'Ciudades destacadas',
    tabProvinces: 'Explorar provincias', allChina: 'Toda China', see: 'Ver {x}', topIn: 'Destinos más populares: {x}', allIn: 'Todos los destinos: {x}', close: 'Cerrar',
    findTitle: 'Encontrar mi viaje', findSub: 'Dinos cuándo vas y elige entre dos tipos de viaje {n} veces. Desliza hacia el que prefieras, o déjalo en el centro si te gustan los dos. Te diremos qué lugares de China encajan mejor contigo.',
    start: 'Empezar', back: 'Atrás', next: 'Siguiente', seeMatches: 'Ver mis resultados', again: 'Empezar de nuevo',
    qOf: 'Pregunta {i} de {n}', seasonQ: '¿Cuándo vas a ir?', pairQ: '¿Cuál?',
    spring: 'Primavera', summer: 'Verano', autumn: 'Otoño', winter: 'Invierno', notSure: 'Aún no lo sé', notSureSub: 'Te diremos la mejor época para ir.',
    springMonths: 'mar–may', summerMonths: 'jun–ago', autumnMonths: 'sep–nov', winterMonths: 'dic–feb',
    strong: 'Prefiero mucho', lean: 'Me inclino por', both: 'Los dos por igual',
    resultsTitle: 'Tus mejores opciones', because: 'Porque te gustan {list}', and: 'y', bestIn: '{season} es una de sus mejores épocas', bestTime: 'Mejor época para ir', seasonPoor: '{season} no es su mejor época', citiesHere: 'Ciudades con vídeos',
    reveal: 'Descubrir', revealHint: 'Toca Descubrir para ver cuál es', skip: 'Saltar', watchAgain: 'Ver de nuevo', watchAgainLabel: 'Ver de nuevo el vídeo de {name}', hidden: 'Opción n.º {i}, aún oculta', clipLabel: 'Clip corto de fotos de {name}', videoLabel: 'Vídeo corto de {name}', mute: 'Silenciar música', unmute: 'Activar música',
  },
  photos: {
    photo: 'Foto:', credits: 'Créditos de las fotos', creditsTitle: 'Créditos de las fotos',
    creditsIntro: 'Las fotos de las ciudades vienen de Wikimedia Commons, salvo dos de Pexels, y se usan con las licencias libres indicadas. Gracias a cada fotógrafo.',
    tilesNote: 'Fotos de ciudades de Wikimedia Commons y Pexels.', seeCredits: 'Ver créditos de las fotos',
    noPhoto: 'Aún sin foto libre', city: 'Ciudad', author: 'Fotógrafo', licence: 'Licencia', tripsTitle: 'Fotos de los clips del buscador de viajes', tripsIntro: 'Fotos reales que aparecen en los clips cortos de los resultados de Encontrar mi viaje.', musicTitle: 'Música de los clips del buscador de viajes', musicIntro: 'Grabaciones que suenan bajo los clips, una por viaje, todas de uso libre.', composer: 'Música de', videosTitle: 'Vídeos del buscador de viajes', videosIntro: 'Imágenes reales de uso libre, montadas con música hecha para Go China.', footage: 'Imágenes', musicMadeWith: 'música hecha con',
  },
};

const fr: Dict = {
  notFound: { title: 'Page introuvable', text: 'Cette page n’existe pas, ou le lien n’est plus à jour.', home: 'Retour à l’accueil' },
  nav: { destinations: 'Explorer', routes: 'Vidéos', creators: 'Créateurs', search: 'Chercher une ville, un site ou un créateur', searchLabel: 'Rechercher' },
  langName: en.langName,
  videoLang: { en: 'Anglais', es: 'Espagnol', fr: 'Français', pt: 'Portugais', zh: 'Chinois' },
  videoLangLabel: 'Langue de la vidéo : {lang}',
  home: {
    eyebrow: '{cities} villes · {creators} créateurs · {routes} vidéos cartographiées',
    title: 'Trouvez et préparez votre prochain voyage avec Go China',
    lede: 'Découvrez la Chine à travers les vidéos de créateurs voyage sur YouTube. Choisissez une ville, regardez de vraies vidéos et trouvez les lieux, les sites et les spécialités qu’ils montrent.',
    explore: 'Explorer {city}', watch: 'Voir une vidéo',
    modeLive: 'La Chine sur YouTube', modeGuides: 'Guides de ville',
    prevVideo: 'Vidéo précédente', nextVideo: 'Vidéo suivante', pause: 'Suspendre le diaporama', resume: 'Reprendre le diaporama',
    liveNote: 'Vidéos de voyage publiées ces 30 derniers jours', guidesNote: '{n} villes avec guide',
    legendFresh: 'Publié ces 7 derniers jours', legendWeek: 'Plus ancien', legendTrip: 'Voyage en cours',
    zoomIn: 'Zoomer', zoomOut: 'Dézoomer', zoomReset: 'Voir toute la Chine',
    watchRoute: 'Voir la vidéo', openGuide: 'Ouvrir le guide',
    prevCity: 'Ville précédente', nextCity: 'Ville suivante',
    justUploaded: 'Tout juste publiées', justUploadedSub: 'Les vidéos les plus récentes.',
    showOnMap: 'Voir sur la carte', noneThisWeek: 'Aucune nouvelle vidéo ces 30 derniers jours', recentVideos: 'Vidéos récentes', topDest: 'Destinations phares', topDestSub: 'Là où le plus de créateurs ont filmé.', topSights: 'Sites incontournables', creatorsOne: '{n} créateur', creatorsN: '{n} créateurs', videosIn: 'Vidéos à {city}', allDestinations: 'Toutes les destinations', exploreChina: 'Explorer la Chine',
    viewAllVideos: 'Voir toutes les vidéos', viewRoute: 'Explorer les lieux', exploreShort: 'Explorer', moreCities: '{n} autres villes', goToVideo: 'Aller à la vidéo {n} sur {total}', recentVideosRow: 'Vidéos récentes, faites glisser pour en voir plus', allVideosTitle: 'Toutes les vidéos', allVideosSub: 'Toutes les vidéos de voyage avec leurs lieux sur la carte, des plus récentes aux plus anciennes.',
    liveSub: 'Découvrez où les créateurs sont allés en Chine.', placesFeatured: '{n} lieux présentés', placeFeatured: '1 lieu présenté', featuredPlaces: 'Lieux présentés', morePlaces: '{n} autres lieux', morePlace: '1 autre lieu',
  },
  common: {
    approxMap: 'Certains lieux n’ont pas encore d’emplacement exact sur la carte, qui indique donc la ville. L’adresse de l’enseigne de chaque lieu figure dans la liste.', approxArea: '{city} : emplacements exacts à venir', signAddress: 'Adresse sur l’enseigne',
    stops: '{n} lieux', place: '1 lieu', videos: '{n} vidéos', sights: '{n} sites', visits: '{n} visites', minutes: '{n} min', pages: 'Pages', prevPage: 'Page précédente', nextPage: 'Page suivante',
    sample: 'Données d’exemple', sampleNote: 'Les créateurs et les vidéos de ce site sont des données d’exemple inventées, en attendant l’ajout de vraies chaînes.',
    englishOnly: 'En anglais uniquement', allLanguages: 'Toutes les langues', bestTime: 'Meilleure période', days: 'Séjour conseillé',
    daysValue: '{n} jours', visitTime: 'Durée de visite', halfDay: 'Demi-journée', fullDay: 'Journée',
    mapCredit: 'Données cartographiques © contributeurs OpenStreetMap. Contour des terres : Natural Earth.', ytCredit: 'Les vidéos se lisent dans le lecteur intégré de YouTube.', footer: 'Pied de page',
    straightLines: 'Les points indiquent les lieux vus dans les vidéos. Ils ne montrent pas un itinéraire.',
    agoMin: 'il y a {n} min', agoH: 'il y a {n} h', agoD: 'il y a {n} j', viewAll: 'Tout voir', tryAgain: 'Réessayer', inProgress: 'En cours',
  },
  tags: { food: 'Cuisine', nature: 'Nature', culture: 'Culture', all: 'Tout', filter: 'Voir les lieux par thème' },
  poiTypes: { restaurant: 'Restaurant', landmark: 'Site emblématique', shop: 'Boutique', nature: 'Site naturel', cafe: 'Café', street: 'Rue', market: 'Marché', park: 'Parc', village: 'Village', museum: 'Musée', viewpoint: 'Point de vue', temple: 'Temple', other: 'Lieu', neighborhood: 'Quartier', hotel: 'Hôtel', 'theme-park': 'Parc à thème', mountain: 'Montagne', waterfront: 'Bord de l’eau', lake: 'Lac', transport: 'Transport', venue: 'Salle', 'food-street': 'Rue gourmande', bar: 'Bar', beach: 'Plage', show: 'Spectacle', square: 'Place', 'great-wall': 'Grande Muraille', mosque: 'Mosquée', palace: 'Palais', garden: 'Jardin', cave: 'Grotte', spa: 'Spa', zoo: 'Zoo', 'street-food': 'Cuisine de rue', clinic: 'Clinique', pagoda: 'Pagode', wall: 'Muraille', 'water-town': 'Ville d’eau' },
  city: {
    whoCame: 'Créateurs venus ici', creatorVideos: '{n} vidéos', creatorPlaces: '{n} lieux', tripCity: 'Préparer {city} sur Trip.com',
    sightsTitle: 'Lieux populaires à {city}', routesTitle: 'Vidéos tournées à {city}', mapTitle: 'Lieux visités par les créateurs',
    sightGuide: 'Fiche du site', inVideos: 'Dans {n} vidéos', noVideos: 'Pas encore de vidéo dans cette langue.',
  },
  video: {
    by: 'par', watchOnYt: 'Voir sur YouTube', stopOf: 'Lieu {n} sur {total}. Touchez un lieu ou un horaire pour y aller dans la vidéo.',
    prev: 'Lieu précédent', next: 'Lieu suivant', routeTitle: 'Lieux de cette vidéo', play: 'Lire {t}',
    watched: 'Déjà vu', ahead: 'À venir', aiNote: 'Une IA a identifié ces lieux dans la vidéo : il peut y avoir des erreurs.',
    ytFailed: 'YouTube ne se charge pas', ytFailedHint: 'Il est bloqué en Chine continentale. Le reste de la page fonctionne.',
    orderNote: 'Classés dans l’ordre où ils apparaissent dans la vidéo. Ce n’est pas un itinéraire conseillé.', pinsNote: 'Chaque point est un lieu vu dans la vidéo. Les points ne montrent pas un itinéraire.', seenAt: 'Vu à', timesSeen: 'Vu {n} fois dans la vidéo',
    samplePlayer: 'Vidéo d’exemple', samplePlayerNote: 'Ce sont des données d’exemple inventées : il n’y a pas de vidéo YouTube. La frise avance seule pour montrer la carte qui suit.',
    playSim: 'Lecture', pauseSim: 'Pause', speed: 'Vitesse', published: 'Publiée le {date}', partOfTrip: 'Fait partie du voyage',
    miniPlayer: 'Mini-lecteur', backToVideo: 'Revenir à la vidéo', closeMini: 'Fermer le mini-lecteur',
    nowWatching: 'En ce moment', featuredPlace: 'Lieu à la une', placesTab: 'Lieux', mapTab: 'Carte', tabsLabel: 'Lieux et carte',
    explorePlace: 'Voir le lieu', prevClip: 'Extrait précédent', nextClip: 'Extrait suivant', creatorsVisited: '{n} créateurs sont venus ici', playing: 'En lecture',
    watchAt: 'Voir à {t}', placeOfLabel: 'Lieu {n} sur {total}', closeInfo: 'Fermer',
    allApprox: 'Ces lieux n’ont pas encore d’emplacement exact sur la carte : la carte indique leurs villes.',
    areaPlaces: '{city} : {n} lieux sans emplacement exact', areaPlace: '{city} : 1 lieu sans emplacement exact',
    mapHint: 'Touchez un repère pour voir le lieu. La vidéo ne bouge que si vous touchez un minutage.',
    cityLinks: 'Villes de cette vidéo', discoverOne: 'Découvrez {city}', discoverMany: 'Découvrez ces villes', chooseCity: 'Choisir une ville', exploreCity: 'Explorer {city}',
    oneCreator: '1 créateur', nCreators: '{n} créateurs', oneVideo: '1 vidéo', nVideos: '{n} vidéos', videosOfCity: 'Vidéos à {city}', stampEarned: 'Tampon du passeport pour {city} : ville déjà visitée',
  },
  creator: {
    destination: 'Destination', style: 'Style de voyage', view: 'Voir ses lieux', reset: 'Effacer les filtres',
    noCreators: 'Aucun créateur ne correspond à ces filtres.', noCities: 'Aucune ville trouvée.', search: 'Rechercher une ville',
    cities: 'Villes', journeys: 'Lieux', allCities: 'Toutes les villes', seeStops: 'Voir les {n} lieux', fewer: 'Voir moins de lieux',
    watch: 'Voir la vidéo complète', season: 'Saison {n}', singleStop: '1 lieu', city: '1 ville', cityCount: '{n} villes',
    video: '1 vidéo', place: '1 lieu', placeCount: '{n} lieux',
    styles: { adventure: 'Aventure', motorcycle: 'Moto', solo: 'En solo', food: 'Cuisine de rue', culture: 'Culture locale',
      family: 'En famille', road: 'Sur la route', urban: 'Vie urbaine', nature: 'Nature', couple: 'En couple', travel: 'Voyage' },
    footprint: 'Empreinte en Chine', placesVisited: '{n} lieux dans {c} villes', trips: 'Voyages', allTrips: 'Toutes les vidéos',
    videosTitle: 'Vidéos', channel: 'Chaîne',
    citiesVisited: 'Villes visitées', mapHint: 'Touchez un point pour voir les lieux et vidéos de la ville.', topPlaces: 'Lieux phares de ses vidéos', morePlaces: '+{n} autres',
  },
  poi: {
    approxNote: 'L’emplacement exact n’est pas encore sur la carte, qui montre donc {city}.',
    nearNote: 'Proche mais pas exact : l’épingle marque sa rue ou un point tout proche.',
    whoCame: 'Créateurs venus ici', tripPlace: 'Voir sur Trip.com',
    about: 'À propos', practical: 'Avant d’y aller', hours: 'Horaires', price: 'Billets', getting: 'Comment y aller',
    toFill: 'À compléter après vérification sur le site officiel', inVideos: 'Vidéos montrant ce lieu', jumpAt: 'Va à {t}',
    otherSights: 'Autres sites à {city}', coords: 'Coordonnées (WGS-84)',
  },
  seo: { videoBy: 'Vidéo de voyage en Chine de {creator} : {cities}.', videoPlaces: 'Lieux de cette vidéo : {list}.' },
  lists: {
    destinationsTitle: 'Explorer', allTitle: 'Toutes les destinations', kindCity: 'Destination', destinationsSub: '{n} villes pour l’instant. D’autres s’ajoutent au fil des nouvelles vidéos.',
    provNone: 'Pas encore de vidéos cartographiées ici.', provAria: 'Carte des provinces de Chine, chacune avec le sens de son nom chinois',
    searchCities: 'Chercher une ville ou une province', cityProvinces: 'Municipalités et régions spéciales',
    creatorsTitle: 'Créateurs', creatorsSub: 'Suivez leurs pas en Chine.',
    searchTitle: 'Recherche', searchNone: 'Aucun résultat pour « {q} ».', searchHint: 'Essayez une ville, un site ou un créateur.',
    searchCount: 'Résultats pour « {q} » : {n}', searchClose: 'Aucun résultat exact pour « {q} ». Voici les plus proches :',
    searchLoading: 'Chargement…', searchFailed: 'La recherche ne s’est pas chargée. Vérifiez votre connexion et réessayez.',
    filterLang: 'Langue de la vidéo', filterCity: 'Ville',
  },
  explore: {
    provincePhotos: 'Photos des provinces · Redimensionnées et recadrées', tabCities: 'Villes à découvrir',
    tabProvinces: 'Explorer les provinces', allChina: 'Toute la Chine', see: 'Voir {x}', topIn: 'Destinations phares : {x}', allIn: 'Toutes les destinations : {x}', close: 'Fermer',
    findTitle: 'Trouver mon voyage', findSub: 'Dites-nous quand vous partez, puis choisissez entre deux types de voyage {n} fois. Glissez vers celui que vous préférez, ou laissez au milieu si vous aimez les deux. Nous vous dirons quels endroits de Chine vous correspondent le mieux.',
    start: 'Commencer', back: 'Retour', next: 'Suivant', seeMatches: 'Voir mes résultats', again: 'Recommencer',
    qOf: 'Question {i} sur {n}', seasonQ: 'Quand partez-vous ?', pairQ: 'Votre choix ?',
    spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver', notSure: 'Je ne sais pas encore', notSureSub: 'Nous vous dirons la meilleure saison pour y aller.',
    springMonths: 'mars–mai', summerMonths: 'juin–août', autumnMonths: 'sept.–nov.', winterMonths: 'déc.–févr.',
    strong: 'Je préfère nettement', lean: 'Je penche pour', both: 'Les deux autant',
    resultsTitle: 'Vos meilleurs choix', because: 'Parce que vous aimez {list}', and: 'et', bestIn: '{season} est l’une de ses meilleures saisons', bestTime: 'Meilleure saison pour y aller', seasonPoor: '{season} n’est pas sa meilleure saison', citiesHere: 'Villes avec des vidéos',
    reveal: 'Découvrir', revealHint: 'Touchez Découvrir pour voir laquelle', skip: 'Passer', watchAgain: 'Revoir', watchAgainLabel: 'Revoir la vidéo de {name}', hidden: 'Choix n° {i}, encore caché', clipLabel: 'Court clip photo de {name}', videoLabel: 'Courte vidéo de {name}', mute: 'Couper la musique', unmute: 'Remettre la musique',
  },
  photos: {
    photo: 'Photo :', credits: 'Crédits photo', creditsTitle: 'Crédits photo',
    creditsIntro: 'Les photos des villes viennent de Wikimedia Commons, sauf deux de Pexels, et sont utilisées sous les licences libres indiquées. Merci à chaque photographe.',
    tilesNote: 'Photos des villes : Wikimedia Commons et Pexels.', seeCredits: 'Voir les crédits photo',
    noPhoto: 'Pas encore de photo libre', city: 'Ville', author: 'Photographe', licence: 'Licence', tripsTitle: 'Photos des clips du chercheur de voyage', tripsIntro: 'Photos réelles montrées dans les courts clips des résultats de Trouver mon voyage.', musicTitle: 'Musique des clips du chercheur de voyage', musicIntro: 'Enregistrements joués sous les clips, un par voyage, tous libres d’utilisation.', composer: 'Musique de', videosTitle: 'Vidéos du chercheur de voyage', videosIntro: 'Images réelles libres d’utilisation, montées sur une musique créée pour Go China.', footage: 'Images', musicMadeWith: 'musique créée avec',
  },
};

const dicts: Record<Locale, Dict> = { en, es, fr };
export const getDict = (l: Locale) => dicts[l];

/** Fill {placeholders}. */
export const fmt = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

/** Video time as YouTube writes it: 05:43, 31:17 or 1:03:53. */
export const hms = (sec: number) => {
  const t = Math.max(0, Math.floor(sec)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
};
export const mmss = (sec: number) => `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

export type AgoLabels = Pick<Dict['common'], 'agoMin' | 'agoH' | 'agoD'>;
export const agoLabels = (d: Dict): AgoLabels => ({ agoMin: d.common.agoMin, agoH: d.common.agoH, agoD: d.common.agoD });
export function ago(iso: string, t: AgoLabels, now = Date.now()) {
  const m = Math.max(1, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 60) return fmt(t.agoMin, { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return fmt(t.agoH, { n: h });
  return fmt(t.agoD, { n: Math.round(h / 24) });
}

export const visitTime = (v: string, d: Dict) => (v === 'Half day' ? d.common.halfDay : v === 'Full day' ? d.common.fullDay : v);

export const dateFmt = (iso: string, l: Locale) =>
  new Date(iso).toLocaleDateString(l, { year: 'numeric', month: 'long', day: 'numeric' });

/** Locale-prefixed path. */
export const href = (l: Locale, path = '') => `/${l}${path}`;

/** "1 place" / "7 places", in the site's language. */
export const placesLabel = (d: Dict, n: number) => (n === 1 ? d.common.place : fmt(d.common.stops, { n }));

/** Shorten only unambiguous month ranges ("March to May" -> "Mar–May"). Keep free-form and translated advice intact. */
export function compactSeason(value: string) {
  const month = '(January|February|March|April|May|June|July|August|September|October|November|December)';
  const range = new RegExp(`^${month} to ${month}$`);
  const parts = value.split(', ');
  return parts.every(part => range.test(part))
    ? parts.map(part => part.replace(range, (_, a, b) => `${a.slice(0, 3)}–${b.slice(0, 3)}`)).join(' · ')
    : value;
}

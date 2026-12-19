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
  nav: { destinations: 'Explore', routes: 'Routes', creators: 'Creators', search: 'Search a city, sight or creator', searchLabel: 'Search' },
  langName: { en: 'English', es: 'Español', fr: 'Français' },
  /** A video's spoken language, named in the site's language. */
  videoLang: { en: 'English', es: 'Spanish', fr: 'French' },
  videoLangLabel: 'Video language: {lang}',
  home: {
    eyebrow: '{cities} cities · {creators} creators · {routes} mapped routes',
    title: 'Find and plan your next trip with Go China',
    lede: 'Every video here is mapped stop by stop. Pick a city, watch how real travelers did it, and see their exact route on the map.',
    explore: 'Explore {city}', watch: 'Watch a mapped route',
    modeLive: 'China on YouTube', modeGuides: 'City guides',
    prevVideo: 'Previous video', nextVideo: 'Next video', pause: 'Pause slideshow', resume: 'Resume slideshow',
    liveNote: 'Travel videos posted in the last 60 days', guidesNote: '{n} cities with guides',
    legendFresh: 'Uploaded in the last 7 days', legendWeek: 'Earlier', legendTrip: 'Trip in progress',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Show all of China',
    watchRoute: 'Watch route', openGuide: 'Open city guide',
    prevCity: 'Previous city', nextCity: 'Next city',
    justUploaded: 'Just uploaded', justUploadedSub: 'The newest mapped videos, newest first.',
    showOnMap: 'Show on map', noneThisWeek: 'No new videos in the last 2 months', recentVideos: 'Recent videos', topDest: 'Top destinations', topDestSub: 'Where the most creators have filmed.', topSights: 'Top sights', creatorsOne: '{n} creator', creatorsN: '{n} creators', videosIn: 'Videos in {city}', allDestinations: 'All destinations', exploreChina: 'Explore China',
    viewAllVideos: 'View all videos', viewRoute: 'View route', moreCities: '{n} more cities', goToVideo: 'Go to video {n} of {total}', recentVideosRow: 'Recent videos, swipe for more', allVideosTitle: 'All videos', allVideosSub: 'Every mapped travel video, newest first.',
  },
  common: {
    approxMap: 'Exact shop locations aren’t mapped yet, so the map marks the city. Each stop’s address from its sign is in the list.', approxArea: '{city}: exact spots not mapped yet', signAddress: 'Address on the sign',
    stops: '{n} stops', videos: '{n} videos', sights: '{n} sights', visits: '{n} visits', minutes: '{n} min', pages: 'Pages', prevPage: 'Previous page', nextPage: 'Next page',
    sample: 'Sample data', sampleNote: 'Creators and videos on this site are invented sample data until real channels are added.',
    englishOnly: 'English only', allLanguages: 'All languages', bestTime: 'Best time to go', days: 'Suggested stay',
    daysValue: '{n} days', visitTime: 'Time to allow', halfDay: 'Half day', fullDay: 'Full day',
    mapCredit: 'Map data © OpenStreetMap contributors. Land outline: Natural Earth.',
    straightLines: 'Lines join stops in order; they are not the exact path.',
    agoMin: '{n} min ago', agoH: '{n} h ago', agoD: '{n} d ago', viewAll: 'View all', inProgress: 'In progress',
  },
  tags: { food: 'Food', nature: 'Nature', culture: 'Culture', all: 'All', filter: 'Show places by topic' },
  city: {
    whoCame: 'Who has checked in here', creatorVideos: '{n} videos', creatorPlaces: '{n} places', tripCity: 'Plan {city} on Trip.com', inProvince: 'In {province}',
    sightsTitle: 'Sights in {city}', routesTitle: 'Routes filmed in {city}', mapTitle: 'Sights and filmed routes',
    sightGuide: 'Sight guide', inVideos: 'In {n} videos', noVideos: 'No videos in this language yet.',
  },
  video: {
    by: 'by', watchOnYt: 'Watch on YouTube', stopOf: 'Stop {n} of {total}. Tap any stop to jump the video there.',
    prev: 'Previous stop', next: 'Next stop', routeTitle: 'The route, stop by stop', play: 'Play {t}',
    watched: 'Watched so far', ahead: 'Still ahead', checked: 'Route checked by our editors against the video.',
    samplePlayer: 'Sample video', samplePlayerNote: 'This is invented sample data, so there is no YouTube video to play. The timeline below runs on its own so you can see the map follow along.',
    playSim: 'Play', pauseSim: 'Pause', speed: 'Speed', published: 'Published {date}', partOfTrip: 'Part of the trip',
    miniPlayer: 'Mini player', backToVideo: 'Back to the video', closeMini: 'Close the mini player',
  },
  creator: {
    destination: 'Destination', style: 'Travel style', view: 'View footprint', reset: 'Clear filters',
    noCreators: 'No creators match these filters.', noCities: 'No matching cities.', search: 'Search cities',
    cities: 'Cities', journeys: 'Journeys', allCities: 'All cities', seeStops: 'View all {n} stops', fewer: 'Show fewer stops',
    watch: 'Watch full video', season: 'Season {n}', singleStop: '1 stop', city: '1 city', cityCount: '{n} cities',
    video: '1 video', place: '1 place', placeCount: '{n} places',
    styles: { adventure: 'Adventure', motorcycle: 'Motorcycle', solo: 'Solo travel', food: 'Street food', culture: 'Local culture',
      family: 'Family', road: 'Road trips', urban: 'City life', nature: 'Nature', couple: 'Couple', travel: 'Travel' },
    footprint: 'Footprint in China', placesVisited: '{n} places in {c} cities', trips: 'Trips', allTrips: 'All videos',
    videosTitle: 'Videos', channel: 'Channel',
    citiesVisited: 'Cities visited', mapHint: 'Tap a dot to explore a city’s stops and videos.', topPlaces: 'Top places they visited', morePlaces: '+{n} more',
  },
  poi: {
    approxNote: 'The exact spot isn’t on the map yet, so the map shows {city}.',
    nearNote: 'Close, not exact: the pin marks the street or area named on its sign or in the video.',
    whoCame: 'Creators who came here', tripPlace: 'See it on Trip.com',
    about: 'About', practical: 'Before you go', hours: 'Opening hours', price: 'Tickets', getting: 'Getting there',
    toFill: 'To be added after checking the official site', inVideos: 'Seen in these videos', jumpAt: 'Jumps to {t}',
    otherSights: 'More in {city}', coords: 'Coordinates (WGS-84)',
  },
  lists: {
    destinationsTitle: 'Explore', allTitle: 'All destinations', kindCity: 'Destination', destinationsSub: '{n} cities so far. More are added as new videos are mapped.',
    provNone: 'No mapped videos here yet.', provAria: 'Map of China’s provinces, each labelled with the meaning of its Chinese name',
    creatorsTitle: 'Creators', creatorsSub: 'Follow their footsteps in China.',
    searchTitle: 'Search', searchNone: 'Nothing found for “{q}”.', searchHint: 'Try a city, a sight or a creator name.',
    filterLang: 'Video language', filterCity: 'City',
  },
  explore: {
    provincePhotos: 'Province photos · Resized and cropped for display', tabCities: 'Featured cities',
    tabProvinces: 'Explore provinces', close: 'Close',
    findTitle: 'Find my trip', findSub: 'Tell us when you’re going, then pick between two kinds of trip {n} times. Slide toward the one you prefer, or leave it in the middle if you like both. We’ll match you with the places in China that fit you best.',
    start: 'Start', back: 'Back', next: 'Next', seeMatches: 'See my matches', again: 'Start over',
    qOf: 'Question {i} of {n}', seasonQ: 'When are you going?', pairQ: 'Your pick?',
    spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', notSure: 'I don’t know yet', notSureSub: 'We’ll suggest the best time to go.',
    springMonths: 'Mar–May', summerMonths: 'Jun–Aug', autumnMonths: 'Sep–Nov', winterMonths: 'Dec–Feb',
    strong: 'Much prefer', lean: 'Lean toward', both: 'Both equally',
    resultsTitle: 'Your best matches', because: 'Because you like {list}', and: 'and', bestIn: '{season} is one of its best times', bestTime: 'Best time to go', seasonPoor: '{season} isn’t its best time', citiesHere: 'Cities with videos',
    reveal: 'Reveal', revealHint: 'Tap Reveal to see where', skip: 'Skip', hidden: 'Match #{i}, still hidden', clipLabel: 'Short photo clip of {name}', videoLabel: 'Short video of {name}', mute: 'Mute music', unmute: 'Turn music on',
  },
  photos: {
    photo: 'Photo:', credits: 'Photo credits', creditsTitle: 'Photo credits',
    creditsIntro: 'The city photos come from Wikimedia Commons and are used under the free licences shown. Thank you to every photographer.',
    tilesNote: 'City photos from Wikimedia Commons.', seeCredits: 'See photo credits',
    noPhoto: 'No free photo yet', city: 'City', author: 'Photographer', licence: 'Licence', tripsTitle: 'Photos in the trip finder clips', tripsIntro: 'Real photos shown in the short clips of the Find my trip results.', musicTitle: 'Music in the trip finder clips', musicIntro: 'Recordings played under the clips, one per trip, all free to use.', composer: 'Music by', videosTitle: 'Video clips in the trip finder', videosIntro: 'Real footage, free to use, cut to music made for Go China.', footage: 'Footage', musicMadeWith: 'music made with',
  },
};
export type Dict = typeof en;

const es: Dict = {
  nav: { destinations: 'Explorar', routes: 'Rutas', creators: 'Creadores', search: 'Busca una ciudad, lugar o creador', searchLabel: 'Buscar' },
  langName: en.langName,
  videoLang: { en: 'Inglés', es: 'Español', fr: 'Francés' },
  videoLangLabel: 'Idioma del vídeo: {lang}',
  home: {
    eyebrow: '{cities} ciudades · {creators} creadores · {routes} rutas en el mapa',
    title: 'Encuentra y planea tu próximo viaje con Go China',
    lede: 'Cada vídeo está mapeado parada a parada. Elige una ciudad, mira cómo lo hicieron viajeros reales y sigue su ruta exacta en el mapa.',
    explore: 'Explorar {city}', watch: 'Ver una ruta mapeada',
    modeLive: 'China en YouTube', modeGuides: 'Guías de ciudad',
    prevVideo: 'Vídeo anterior', nextVideo: 'Vídeo siguiente', pause: 'Pausar presentación', resume: 'Reanudar presentación',
    liveNote: 'Vídeos de viajes publicados en los últimos 60 días', guidesNote: '{n} ciudades con guía',
    legendFresh: 'Subido en los últimos 7 días', legendWeek: 'Antes', legendTrip: 'Viaje en curso',
    zoomIn: 'Acercar', zoomOut: 'Alejar', zoomReset: 'Ver toda China',
    watchRoute: 'Ver ruta', openGuide: 'Abrir guía',
    prevCity: 'Ciudad anterior', nextCity: 'Ciudad siguiente',
    justUploaded: 'Recién subidos', justUploadedSub: 'Los vídeos mapeados más nuevos.',
    showOnMap: 'Ver en el mapa', noneThisWeek: 'No hay vídeos nuevos en los últimos 2 meses', recentVideos: 'Vídeos recientes', topDest: 'Destinos más populares', topDestSub: 'Donde más creadores han grabado.', topSights: 'Lugares destacados', creatorsOne: '{n} creador', creatorsN: '{n} creadores', videosIn: 'Vídeos en {city}', allDestinations: 'Todos los destinos', exploreChina: 'Explora China',
    viewAllVideos: 'Ver todos los vídeos', viewRoute: 'Ver ruta', moreCities: '{n} ciudades más', goToVideo: 'Ir al vídeo {n} de {total}', recentVideosRow: 'Vídeos recientes, desliza para ver más', allVideosTitle: 'Todos los vídeos', allVideosSub: 'Todos los vídeos de viaje con su ruta, del más nuevo al más antiguo.',
  },
  common: {
    approxMap: 'Las ubicaciones exactas de los locales aún no están en el mapa, así que se marca la ciudad. La dirección del letrero de cada parada está en la lista.', approxArea: '{city}: ubicaciones exactas pendientes', signAddress: 'Dirección del letrero',
    stops: '{n} paradas', videos: '{n} vídeos', sights: '{n} lugares', visits: '{n} visitas', minutes: '{n} min', pages: 'Páginas', prevPage: 'Página anterior', nextPage: 'Página siguiente',
    sample: 'Datos de ejemplo', sampleNote: 'Los creadores y vídeos de este sitio son datos de ejemplo inventados hasta que se añadan canales reales.',
    englishOnly: 'Solo en inglés', allLanguages: 'Todos los idiomas', bestTime: 'Mejor época', days: 'Estancia recomendada',
    daysValue: '{n} días', visitTime: 'Tiempo necesario', halfDay: 'Medio día', fullDay: 'Día completo',
    mapCredit: 'Datos del mapa © colaboradores de OpenStreetMap. Contorno terrestre: Natural Earth.',
    straightLines: 'Las líneas unen las paradas en orden; no son el trayecto exacto.',
    agoMin: 'hace {n} min', agoH: 'hace {n} h', agoD: 'hace {n} d', viewAll: 'Ver todo', inProgress: 'En curso',
  },
  tags: { food: 'Comida', nature: 'Naturaleza', culture: 'Cultura', all: 'Todo', filter: 'Ver lugares por tema' },
  city: {
    whoCame: 'Quién ha estado aquí', creatorVideos: '{n} vídeos', creatorPlaces: '{n} lugares', tripCity: 'Planifica {city} en Trip.com', inProvince: 'En {province}',
    sightsTitle: 'Lugares en {city}', routesTitle: 'Rutas grabadas en {city}', mapTitle: 'Lugares y rutas grabadas',
    sightGuide: 'Guía del lugar', inVideos: 'En {n} vídeos', noVideos: 'Aún no hay vídeos en este idioma.',
  },
  video: {
    by: 'de', watchOnYt: 'Ver en YouTube', stopOf: 'Parada {n} de {total}. Toca cualquier parada para saltar a ese momento.',
    prev: 'Parada anterior', next: 'Parada siguiente', routeTitle: 'La ruta, parada a parada', play: 'Ver {t}',
    watched: 'Visto', ahead: 'Por ver', checked: 'Ruta revisada por nuestro equipo con el vídeo.',
    samplePlayer: 'Vídeo de ejemplo', samplePlayerNote: 'Son datos de ejemplo inventados, así que no hay vídeo de YouTube. La línea de tiempo avanza sola para que veas cómo el mapa la sigue.',
    playSim: 'Reproducir', pauseSim: 'Pausa', speed: 'Velocidad', published: 'Publicado el {date}', partOfTrip: 'Parte del viaje',
    miniPlayer: 'Minirreproductor', backToVideo: 'Volver al vídeo', closeMini: 'Cerrar el minirreproductor',
  },
  creator: {
    destination: 'Destino', style: 'Estilo de viaje', view: 'Ver recorrido', reset: 'Borrar filtros',
    noCreators: 'Ningún creador coincide con estos filtros.', noCities: 'No se encontraron ciudades.', search: 'Buscar ciudades',
    cities: 'Ciudades', journeys: 'Rutas', allCities: 'Todas las ciudades', seeStops: 'Ver las {n} paradas', fewer: 'Ver menos paradas',
    watch: 'Ver vídeo completo', season: 'Temporada {n}', singleStop: '1 parada', city: '1 ciudad', cityCount: '{n} ciudades',
    video: '1 vídeo', place: '1 lugar', placeCount: '{n} lugares',
    styles: { adventure: 'Aventura', motorcycle: 'Moto', solo: 'En solitario', food: 'Comida callejera', culture: 'Cultura local',
      family: 'En familia', road: 'Por carretera', urban: 'Vida urbana', nature: 'Naturaleza', couple: 'En pareja', travel: 'Viajes' },
    footprint: 'Huella en China', placesVisited: '{n} lugares en {c} ciudades', trips: 'Viajes', allTrips: 'Todos los vídeos',
    videosTitle: 'Vídeos', channel: 'Canal',
    citiesVisited: 'Ciudades visitadas', mapHint: 'Toca un punto para ver las paradas y los vídeos de una ciudad.', topPlaces: 'Lugares destacados de sus vídeos', morePlaces: '+{n} más',
  },
  poi: {
    approxNote: 'El lugar exacto aún no está en el mapa, así que se muestra {city}.',
    nearNote: 'Cerca, pero no exacto: el pin marca la calle o la zona que aparece en su letrero o en el vídeo.',
    whoCame: 'Creadores que vinieron aquí', tripPlace: 'Ver en Trip.com',
    about: 'Sobre el lugar', practical: 'Antes de ir', hours: 'Horario', price: 'Entradas', getting: 'Cómo llegar',
    toFill: 'Se añadirá tras comprobar la web oficial', inVideos: 'Aparece en estos vídeos', jumpAt: 'Salta a {t}',
    otherSights: 'Más en {city}', coords: 'Coordenadas (WGS-84)',
  },
  lists: {
    destinationsTitle: 'Explorar', allTitle: 'Todos los destinos', kindCity: 'Destino', destinationsSub: '{n} ciudades por ahora. Se añaden más a medida que se mapean nuevos vídeos.',
    provNone: 'Aún no hay vídeos mapeados aquí.', provAria: 'Mapa de las provincias de China, cada una con el significado de su nombre chino',
    creatorsTitle: 'Creadores', creatorsSub: 'Sigue sus pasos por China.',
    searchTitle: 'Buscar', searchNone: 'No hay resultados para «{q}».', searchHint: 'Prueba con una ciudad, un lugar o un creador.',
    filterLang: 'Idioma del vídeo', filterCity: 'Ciudad',
  },
  explore: {
    provincePhotos: 'Fotos de las provincias · Redimensionadas y recortadas', tabCities: 'Ciudades destacadas',
    tabProvinces: 'Explorar provincias', close: 'Cerrar',
    findTitle: 'Encontrar mi viaje', findSub: 'Dinos cuándo vas y elige entre dos tipos de viaje {n} veces. Desliza hacia el que prefieras, o déjalo en el centro si te gustan los dos. Te diremos qué lugares de China encajan mejor contigo.',
    start: 'Empezar', back: 'Atrás', next: 'Siguiente', seeMatches: 'Ver mis resultados', again: 'Empezar de nuevo',
    qOf: 'Pregunta {i} de {n}', seasonQ: '¿Cuándo vas a ir?', pairQ: '¿Cuál?',
    spring: 'Primavera', summer: 'Verano', autumn: 'Otoño', winter: 'Invierno', notSure: 'Aún no lo sé', notSureSub: 'Te diremos la mejor época para ir.',
    springMonths: 'mar–may', summerMonths: 'jun–ago', autumnMonths: 'sep–nov', winterMonths: 'dic–feb',
    strong: 'Prefiero mucho', lean: 'Me inclino por', both: 'Los dos por igual',
    resultsTitle: 'Tus mejores opciones', because: 'Porque te gustan {list}', and: 'y', bestIn: '{season} es una de sus mejores épocas', bestTime: 'Mejor época para ir', seasonPoor: '{season} no es su mejor época', citiesHere: 'Ciudades con vídeos',
    reveal: 'Descubrir', revealHint: 'Toca Descubrir para ver cuál es', skip: 'Saltar', hidden: 'Opción n.º {i}, aún oculta', clipLabel: 'Clip corto de fotos de {name}', videoLabel: 'Vídeo corto de {name}', mute: 'Silenciar música', unmute: 'Activar música',
  },
  photos: {
    photo: 'Foto:', credits: 'Créditos de las fotos', creditsTitle: 'Créditos de las fotos',
    creditsIntro: 'Las fotos de las ciudades vienen de Wikimedia Commons y se usan con las licencias libres indicadas. Gracias a cada fotógrafo.',
    tilesNote: 'Fotos de ciudades de Wikimedia Commons.', seeCredits: 'Ver créditos de las fotos',
    noPhoto: 'Aún sin foto libre', city: 'Ciudad', author: 'Fotógrafo', licence: 'Licencia', tripsTitle: 'Fotos de los clips del buscador de viajes', tripsIntro: 'Fotos reales que aparecen en los clips cortos de los resultados de Encontrar mi viaje.', musicTitle: 'Música de los clips del buscador de viajes', musicIntro: 'Grabaciones que suenan bajo los clips, una por viaje, todas de uso libre.', composer: 'Música de', videosTitle: 'Vídeos del buscador de viajes', videosIntro: 'Imágenes reales de uso libre, montadas con música hecha para Go China.', footage: 'Imágenes', musicMadeWith: 'música hecha con',
  },
};

const fr: Dict = {
  nav: { destinations: 'Explorer', routes: 'Itinéraires', creators: 'Créateurs', search: 'Chercher une ville, un site ou un créateur', searchLabel: 'Rechercher' },
  langName: en.langName,
  videoLang: { en: 'Anglais', es: 'Espagnol', fr: 'Français' },
  videoLangLabel: 'Langue de la vidéo : {lang}',
  home: {
    eyebrow: '{cities} villes · {creators} créateurs · {routes} itinéraires cartographiés',
    title: 'Trouvez et préparez votre prochain voyage avec Go China',
    lede: 'Chaque vidéo est cartographiée étape par étape. Choisissez une ville, regardez comment de vrais voyageurs l’ont visitée et suivez leur itinéraire exact sur la carte.',
    explore: 'Explorer {city}', watch: 'Voir un itinéraire',
    modeLive: 'La Chine sur YouTube', modeGuides: 'Guides de ville',
    prevVideo: 'Vidéo précédente', nextVideo: 'Vidéo suivante', pause: 'Suspendre le diaporama', resume: 'Reprendre le diaporama',
    liveNote: 'Vidéos de voyage publiées ces 60 derniers jours', guidesNote: '{n} villes avec guide',
    legendFresh: 'Publié ces 7 derniers jours', legendWeek: 'Plus ancien', legendTrip: 'Voyage en cours',
    zoomIn: 'Zoomer', zoomOut: 'Dézoomer', zoomReset: 'Voir toute la Chine',
    watchRoute: 'Voir l’itinéraire', openGuide: 'Ouvrir le guide',
    prevCity: 'Ville précédente', nextCity: 'Ville suivante',
    justUploaded: 'Tout juste publiées', justUploadedSub: 'Les vidéos cartographiées les plus récentes.',
    showOnMap: 'Voir sur la carte', noneThisWeek: 'Aucune nouvelle vidéo ces 2 derniers mois', recentVideos: 'Vidéos récentes', topDest: 'Destinations phares', topDestSub: 'Là où le plus de créateurs ont filmé.', topSights: 'Sites incontournables', creatorsOne: '{n} créateur', creatorsN: '{n} créateurs', videosIn: 'Vidéos à {city}', allDestinations: 'Toutes les destinations', exploreChina: 'Explorer la Chine',
    viewAllVideos: 'Voir toutes les vidéos', viewRoute: 'Voir l’itinéraire', moreCities: '{n} autres villes', goToVideo: 'Aller à la vidéo {n} sur {total}', recentVideosRow: 'Vidéos récentes, faites glisser pour en voir plus', allVideosTitle: 'Toutes les vidéos', allVideosSub: 'Toutes les vidéos de voyage cartographiées, des plus récentes aux plus anciennes.',
  },
  common: {
    approxMap: 'Les emplacements exacts des adresses ne sont pas encore sur la carte, qui indique donc la ville. L’adresse de l’enseigne de chaque étape figure dans la liste.', approxArea: '{city} : emplacements exacts à venir', signAddress: 'Adresse sur l’enseigne',
    stops: '{n} étapes', videos: '{n} vidéos', sights: '{n} sites', visits: '{n} visites', minutes: '{n} min', pages: 'Pages', prevPage: 'Page précédente', nextPage: 'Page suivante',
    sample: 'Données d’exemple', sampleNote: 'Les créateurs et les vidéos de ce site sont des données d’exemple inventées, en attendant l’ajout de vraies chaînes.',
    englishOnly: 'En anglais uniquement', allLanguages: 'Toutes les langues', bestTime: 'Meilleure période', days: 'Séjour conseillé',
    daysValue: '{n} jours', visitTime: 'Durée de visite', halfDay: 'Demi-journée', fullDay: 'Journée',
    mapCredit: 'Données cartographiques © contributeurs OpenStreetMap. Contour des terres : Natural Earth.',
    straightLines: 'Les lignes relient les étapes dans l’ordre ; ce n’est pas le trajet exact.',
    agoMin: 'il y a {n} min', agoH: 'il y a {n} h', agoD: 'il y a {n} j', viewAll: 'Tout voir', inProgress: 'En cours',
  },
  tags: { food: 'Cuisine', nature: 'Nature', culture: 'Culture', all: 'Tout', filter: 'Voir les lieux par thème' },
  city: {
    whoCame: 'Qui est passé ici', creatorVideos: '{n} vidéos', creatorPlaces: '{n} lieux', tripCity: 'Préparer {city} sur Trip.com', inProvince: 'Dans {province}',
    sightsTitle: 'Sites à {city}', routesTitle: 'Itinéraires filmés à {city}', mapTitle: 'Sites et itinéraires filmés',
    sightGuide: 'Fiche du site', inVideos: 'Dans {n} vidéos', noVideos: 'Pas encore de vidéo dans cette langue.',
  },
  video: {
    by: 'par', watchOnYt: 'Voir sur YouTube', stopOf: 'Étape {n} sur {total}. Touchez une étape pour y aller dans la vidéo.',
    prev: 'Étape précédente', next: 'Étape suivante', routeTitle: 'L’itinéraire, étape par étape', play: 'Lire {t}',
    watched: 'Déjà vu', ahead: 'À venir', checked: 'Itinéraire vérifié par notre équipe avec la vidéo.',
    samplePlayer: 'Vidéo d’exemple', samplePlayerNote: 'Ce sont des données d’exemple inventées : il n’y a pas de vidéo YouTube. La frise avance seule pour montrer la carte qui suit.',
    playSim: 'Lecture', pauseSim: 'Pause', speed: 'Vitesse', published: 'Publiée le {date}', partOfTrip: 'Fait partie du voyage',
    miniPlayer: 'Mini-lecteur', backToVideo: 'Revenir à la vidéo', closeMini: 'Fermer le mini-lecteur',
  },
  creator: {
    destination: 'Destination', style: 'Style de voyage', view: 'Voir le parcours', reset: 'Effacer les filtres',
    noCreators: 'Aucun créateur ne correspond à ces filtres.', noCities: 'Aucune ville trouvée.', search: 'Rechercher une ville',
    cities: 'Villes', journeys: 'Itinéraires', allCities: 'Toutes les villes', seeStops: 'Voir les {n} étapes', fewer: 'Voir moins d’étapes',
    watch: 'Voir la vidéo complète', season: 'Saison {n}', singleStop: '1 étape', city: '1 ville', cityCount: '{n} villes',
    video: '1 vidéo', place: '1 lieu', placeCount: '{n} lieux',
    styles: { adventure: 'Aventure', motorcycle: 'Moto', solo: 'En solo', food: 'Cuisine de rue', culture: 'Culture locale',
      family: 'En famille', road: 'Sur la route', urban: 'Vie urbaine', nature: 'Nature', couple: 'En couple', travel: 'Voyage' },
    footprint: 'Empreinte en Chine', placesVisited: '{n} lieux dans {c} villes', trips: 'Voyages', allTrips: 'Toutes les vidéos',
    videosTitle: 'Vidéos', channel: 'Chaîne',
    citiesVisited: 'Villes visitées', mapHint: 'Touchez un point pour voir les étapes et vidéos de la ville.', topPlaces: 'Lieux phares de ses vidéos', morePlaces: '+{n} autres',
  },
  poi: {
    approxNote: 'L’emplacement exact n’est pas encore sur la carte, qui montre donc {city}.',
    nearNote: 'Proche mais pas exact : l’épingle marque la rue ou le secteur indiqué sur l’enseigne ou dans la vidéo.',
    whoCame: 'Créateurs venus ici', tripPlace: 'Voir sur Trip.com',
    about: 'À propos', practical: 'Avant d’y aller', hours: 'Horaires', price: 'Billets', getting: 'Comment y aller',
    toFill: 'À compléter après vérification sur le site officiel', inVideos: 'Vu dans ces vidéos', jumpAt: 'Va à {t}',
    otherSights: 'Autres sites à {city}', coords: 'Coordonnées (WGS-84)',
  },
  lists: {
    destinationsTitle: 'Explorer', allTitle: 'Toutes les destinations', kindCity: 'Destination', destinationsSub: '{n} villes pour l’instant. D’autres s’ajoutent au fil des nouvelles vidéos.',
    provNone: 'Pas encore de vidéos cartographiées ici.', provAria: 'Carte des provinces de Chine, chacune avec le sens de son nom chinois',
    creatorsTitle: 'Créateurs', creatorsSub: 'Suivez leurs pas en Chine.',
    searchTitle: 'Recherche', searchNone: 'Aucun résultat pour « {q} ».', searchHint: 'Essayez une ville, un site ou un créateur.',
    filterLang: 'Langue de la vidéo', filterCity: 'Ville',
  },
  explore: {
    provincePhotos: 'Photos des provinces · Redimensionnées et recadrées', tabCities: 'Villes à découvrir',
    tabProvinces: 'Explorer les provinces', close: 'Fermer',
    findTitle: 'Trouver mon voyage', findSub: 'Dites-nous quand vous partez, puis choisissez entre deux types de voyage {n} fois. Glissez vers celui que vous préférez, ou laissez au milieu si vous aimez les deux. Nous vous dirons quels endroits de Chine vous correspondent le mieux.',
    start: 'Commencer', back: 'Retour', next: 'Suivant', seeMatches: 'Voir mes résultats', again: 'Recommencer',
    qOf: 'Question {i} sur {n}', seasonQ: 'Quand partez-vous ?', pairQ: 'Votre choix ?',
    spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver', notSure: 'Je ne sais pas encore', notSureSub: 'Nous vous dirons la meilleure saison pour y aller.',
    springMonths: 'mars–mai', summerMonths: 'juin–août', autumnMonths: 'sept.–nov.', winterMonths: 'déc.–févr.',
    strong: 'Je préfère nettement', lean: 'Je penche pour', both: 'Les deux autant',
    resultsTitle: 'Vos meilleurs choix', because: 'Parce que vous aimez {list}', and: 'et', bestIn: '{season} est l’une de ses meilleures saisons', bestTime: 'Meilleure saison pour y aller', seasonPoor: '{season} n’est pas sa meilleure saison', citiesHere: 'Villes avec des vidéos',
    reveal: 'Découvrir', revealHint: 'Touchez Découvrir pour voir laquelle', skip: 'Passer', hidden: 'Choix n° {i}, encore caché', clipLabel: 'Court clip photo de {name}', videoLabel: 'Courte vidéo de {name}', mute: 'Couper la musique', unmute: 'Remettre la musique',
  },
  photos: {
    photo: 'Photo :', credits: 'Crédits photo', creditsTitle: 'Crédits photo',
    creditsIntro: 'Les photos des villes viennent de Wikimedia Commons et sont utilisées sous les licences libres indiquées. Merci à chaque photographe.',
    tilesNote: 'Photos des villes : Wikimedia Commons.', seeCredits: 'Voir les crédits photo',
    noPhoto: 'Pas encore de photo libre', city: 'Ville', author: 'Photographe', licence: 'Licence', tripsTitle: 'Photos des clips du chercheur de voyage', tripsIntro: 'Photos réelles montrées dans les courts clips des résultats de Trouver mon voyage.', musicTitle: 'Musique des clips du chercheur de voyage', musicIntro: 'Enregistrements joués sous les clips, un par voyage, tous libres d’utilisation.', composer: 'Musique de', videosTitle: 'Vidéos du chercheur de voyage', videosIntro: 'Images réelles libres d’utilisation, montées sur une musique créée pour Go China.', footage: 'Images', musicMadeWith: 'musique créée avec',
  },
};

const dicts: Record<Locale, Dict> = { en, es, fr };
export const getDict = (l: Locale) => dicts[l];

/** Fill {placeholders}. */
export const fmt = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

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

// The privacy policy in each language. Every line describes what the code and the hosting really do,
// so change it with them (and the date): src/auth.ts, src/lib/userdb.ts, the browser storage in
// AccountProvider.tsx, Railway's 30 days of request logs, and where the server and database are.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getAccountDict } from '@/lib/i18nAccount';
import type { Locale } from '@/lib/types';

type Policy = { updated: string; intro: string; sections: { title: string; body: ReactNode }[] };

const GOOGLE = 'https://policies.google.com/privacy';
const OPENFREEMAP = 'https://openfreemap.org/privacy/';
const Out = ({ href, children }: { href: string; children: ReactNode }) =>
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

const [enT, esT, frT] = [getAccountDict('en'), getAccountDict('es'), getAccountDict('fr')];

const en: Policy = {
  updated: 'Last updated: December 25, 2026',
  intro: 'You can use Go China without an account. This page says what the site stores, which other companies are involved and how to delete your data. The site itself has no ads and uses no analytics tools.',
  sections: [
    { title: 'If you don’t sign in', body: (
      <ul>
        <li>What you save stays in this browser, on your device: places, videos and creators, cities you have been to, dates and notes. We don’t receive it.</li>
        <li>The browser also remembers that we have already suggested signing in.</li>
        <li>To delete all of this, clear the data your browser keeps for this site.</li>
        <li>The site itself sets no cookies and never asks for your location.</li>
      </ul>
    ) },
    { title: 'If you sign in with Google', body: <>
      <p>Google gives us your name, your email address and your profile photo. We store:</p>
      <ul>
        <li>your name, your email address and a link to your photo, to recognise your account and show that you are signed in;</li>
        <li>the ID of your Google account and the sign-in tokens Google sends with it. They only give access to those same details, and we don’t use them for anything else;</li>
        <li>what you save: cities, places, videos, moments and creators, cities you want to visit or have been to, and the dates and notes you add;</li>
        <li>a record of each sign-in, until you sign out or for up to 30 days after your last visit.</li>
      </ul>
      <p>What you saved in the browser before signing in moves to your account. We don’t send emails, and we never post anything for you.</p>
      <p>Cookies are only used for signing in. One keeps you signed in for 30 days. The others are only needed while you sign in or out, and last 15 minutes or until you close the browser.</p>
    </> },
    { title: 'When you open a page', body: (
      <p>Our hosting company keeps a log of requests for 30 days: your IP address, the page, the time and your browser type. It is only used to keep the site working and safe.</p>
    ) },
    { title: 'Other companies', body: <>
      <ul>
        <li>Railway runs our server and MongoDB Atlas runs our database. The server and the database are in the United States, so your data is stored there.</li>
        <li>YouTube (Google) provides the video pictures and the player. Your browser loads them straight from YouTube, which receives your IP address. The player loads when you open a video page, and YouTube may then set its own cookies. <Out href={GOOGLE}>Google’s privacy policy</Out></li>
        <li>Google also provides your profile photo while you are signed in.</li>
        <li>OpenFreeMap provides the street maps, which your browser loads straight from there. <Out href={OPENFREEMAP}>OpenFreeMap’s privacy policy</Out></li>
      </ul>
      <p>We don’t sell your data or give it to anyone else.</p>
    </> },
    { title: 'Deleting your data', body: (
      <ul>
        <li>Open <Link href="/en/account">{enT.settings}</Link> and choose “{enT.deleteBtn}”. This immediately deletes your name, email address and photo link, your Google account ID and tokens, everything you saved and all your sign-ins. It can’t be undone.</li>
        <li>You can also remove single places, dates and notes in <Link href="/en/my-trip">{enT.myTrip}</Link> and <Link href="/en/my-footprint">{enT.myFootprint}</Link>.</li>
        <li>We keep your account until you delete it.</li>
      </ul>
    ) },
    { title: 'Changes', body: <p>If what we store changes, we update this page and the date at the top.</p> },
  ],
};

const es: Policy = {
  updated: 'Última actualización: 25 de diciembre de 2026',
  intro: 'Puedes usar Go China sin cuenta. Esta página explica qué guarda el sitio, qué otras empresas intervienen y cómo borrar tus datos. El sitio en sí no tiene anuncios ni usa herramientas de análisis.',
  sections: [
    { title: 'Si no inicias sesión', body: (
      <ul>
        <li>Lo que guardas se queda en este navegador, en tu dispositivo: lugares, vídeos y creadores, ciudades donde has estado, fechas y notas. Nosotros no lo recibimos.</li>
        <li>El navegador también recuerda que ya te hemos propuesto iniciar sesión.</li>
        <li>Para borrarlo todo, elimina los datos que tu navegador guarda de este sitio.</li>
        <li>El sitio en sí no usa cookies y nunca te pide tu ubicación.</li>
      </ul>
    ) },
    { title: 'Si inicias sesión con Google', body: <>
      <p>Google nos da tu nombre, tu correo y tu foto de perfil. Guardamos:</p>
      <ul>
        <li>tu nombre, tu correo y un enlace a tu foto, para reconocer tu cuenta y mostrar que has iniciado sesión;</li>
        <li>el identificador de tu cuenta de Google y los códigos de acceso (tokens) que Google envía con él. Solo dan acceso a esos mismos datos y no los usamos para nada más;</li>
        <li>lo que guardas: ciudades, lugares, vídeos, momentos y creadores, ciudades que quieres visitar o donde has estado, y las fechas y notas que añades;</li>
        <li>un registro de cada inicio de sesión, hasta que cierras la sesión o hasta 30 días después de tu última visita.</li>
      </ul>
      <p>Lo que guardaste en el navegador antes de iniciar sesión pasa a tu cuenta. No enviamos correos y nunca publicamos nada por ti.</p>
      <p>Solo usamos cookies para iniciar sesión. Una mantiene tu sesión abierta durante 30 días. Las demás solo hacen falta al iniciar o cerrar sesión, y duran 15 minutos o hasta que cierras el navegador.</p>
    </> },
    { title: 'Cuando abres una página', body: (
      <p>La empresa que aloja el sitio guarda durante 30 días un registro de las peticiones: tu dirección IP, la página, la hora y el tipo de navegador. Solo sirve para que el sitio funcione y sea seguro.</p>
    ) },
    { title: 'Otras empresas', body: <>
      <ul>
        <li>Railway gestiona nuestro servidor y MongoDB Atlas, nuestra base de datos. El servidor y la base de datos están en Estados Unidos, así que tus datos se guardan allí.</li>
        <li>YouTube (Google) proporciona las imágenes de los vídeos y el reproductor. Tu navegador los carga directamente de YouTube, que recibe tu dirección IP. El reproductor se carga al abrir la página de un vídeo, y YouTube puede entonces instalar sus propias cookies. <Out href={GOOGLE}>Política de privacidad de Google</Out></li>
        <li>Google también proporciona tu foto de perfil mientras tienes la sesión iniciada.</li>
        <li>OpenFreeMap proporciona los mapas de calles, que tu navegador carga directamente de allí. <Out href={OPENFREEMAP}>Política de privacidad de OpenFreeMap</Out></li>
      </ul>
      <p>No vendemos tus datos ni se los damos a nadie más.</p>
    </> },
    { title: 'Cómo borrar tus datos', body: (
      <ul>
        <li>Abre <Link href="/es/account">{esT.settings}</Link> y elige «{esT.deleteBtn}». Se borran al momento tu nombre, tu correo y el enlace a tu foto, el identificador y los códigos de tu cuenta de Google, todo lo que guardaste y todos tus inicios de sesión. No se puede deshacer.</li>
        <li>También puedes quitar lugares, fechas y notas sueltos en <Link href="/es/my-trip">{esT.myTrip}</Link> y <Link href="/es/my-footprint">{esT.myFootprint}</Link>.</li>
        <li>Conservamos tu cuenta hasta que la elimines.</li>
      </ul>
    ) },
    { title: 'Cambios', body: <p>Si cambia lo que guardamos, actualizaremos esta página y la fecha de arriba.</p> },
  ],
};

const fr: Policy = {
  updated: 'Dernière mise à jour : 25 décembre 2026',
  intro: 'Vous pouvez utiliser Go China sans compte. Cette page explique ce que le site conserve, quelles autres entreprises interviennent et comment supprimer vos données. Le site lui-même n’affiche pas de publicité et n’utilise aucun outil d’analyse.',
  sections: [
    { title: 'Si vous ne vous connectez pas', body: (
      <ul>
        <li>Ce que vous enregistrez reste dans ce navigateur, sur votre appareil : lieux, vidéos et créateurs, villes déjà visitées, dates et notes. Nous ne le recevons pas.</li>
        <li>Le navigateur retient aussi que nous vous avons déjà proposé de vous connecter.</li>
        <li>Pour tout effacer, supprimez les données que votre navigateur conserve pour ce site.</li>
        <li>Le site lui-même ne dépose aucun cookie et ne demande jamais votre position.</li>
      </ul>
    ) },
    { title: 'Si vous vous connectez avec Google', body: <>
      <p>Google nous transmet votre nom, votre e-mail et votre photo de profil. Nous conservons :</p>
      <ul>
        <li>votre nom, votre e-mail et un lien vers votre photo, pour reconnaître votre compte et montrer que vous êtes connecté ;</li>
        <li>l’identifiant de votre compte Google et les jetons de connexion que Google envoie avec. Ils ne donnent accès qu’à ces mêmes informations et nous ne nous en servons pour rien d’autre ;</li>
        <li>ce que vous enregistrez : villes, lieux, vidéos, moments et créateurs, villes à visiter ou déjà visitées, ainsi que les dates et notes que vous ajoutez ;</li>
        <li>une trace de chaque connexion, jusqu’à ce que vous vous déconnectiez ou jusqu’à 30 jours après votre dernière visite.</li>
      </ul>
      <p>Ce que vous aviez enregistré dans le navigateur avant de vous connecter passe dans votre compte. Nous n’envoyons pas d’e-mails et ne publions jamais rien à votre place.</p>
      <p>Les cookies ne servent qu’à la connexion. L’un vous garde connecté pendant 30 jours. Les autres ne servent qu’au moment de vous connecter ou de vous déconnecter, et durent 15 minutes ou jusqu’à la fermeture du navigateur.</p>
    </> },
    { title: 'Quand vous ouvrez une page', body: (
      <p>Notre hébergeur conserve pendant 30 jours un journal des requêtes : votre adresse IP, la page, l’heure et le type de navigateur. Il sert uniquement au bon fonctionnement et à la sécurité du site.</p>
    ) },
    { title: 'Autres entreprises', body: <>
      <ul>
        <li>Railway gère notre serveur et MongoDB Atlas notre base de données. Le serveur et la base de données se trouvent aux États-Unis : vos données y sont donc conservées.</li>
        <li>YouTube (Google) fournit les images des vidéos et le lecteur. Votre navigateur les charge directement depuis YouTube, qui reçoit votre adresse IP. Le lecteur se charge à l’ouverture d’une page vidéo, et YouTube peut alors déposer ses propres cookies. <Out href={GOOGLE}>Règles de confidentialité de Google</Out></li>
        <li>Google fournit aussi votre photo de profil tant que vous êtes connecté.</li>
        <li>OpenFreeMap fournit les plans des rues, que votre navigateur charge directement depuis ce service. <Out href={OPENFREEMAP}>Politique de confidentialité d’OpenFreeMap</Out></li>
      </ul>
      <p>Nous ne vendons pas vos données et ne les donnons à personne d’autre.</p>
    </> },
    { title: 'Supprimer vos données', body: (
      <ul>
        <li>Ouvrez <Link href="/fr/account">{frT.settings}</Link> et choisissez « {frT.deleteBtn} ». Cela supprime aussitôt votre nom, votre e-mail et le lien vers votre photo, l’identifiant et les jetons de votre compte Google, tout ce que vous avez enregistré et toutes vos connexions. C’est définitif.</li>
        <li>Vous pouvez aussi retirer un lieu, une date ou une note dans <Link href="/fr/my-trip">{frT.myTrip}</Link> et <Link href="/fr/my-footprint">{frT.myFootprint}</Link>.</li>
        <li>Nous conservons votre compte jusqu’à ce que vous le supprimiez.</li>
      </ul>
    ) },
    { title: 'Modifications', body: <p>Si ce que nous conservons change, nous mettrons à jour cette page et la date en haut.</p> },
  ],
};

export const PRIVACY: Record<Locale, Policy> = { en, es, fr };

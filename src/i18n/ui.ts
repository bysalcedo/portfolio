export const languages = { es: 'Español', en: 'English' } as const;
export type Lang = keyof typeof languages;

export const routes = {
  es: { home: '/', cases: '/casos/', blog: '/blog/', cv: '/cv/', rss: '/rss.xml', privacy: '/privacidad/', agents: '/agentes/' },
  en: { home: '/en/', cases: '/en/cases/', blog: '/en/blog/', cv: '/en/cv/', rss: '/en/rss.xml', privacy: '/en/privacy/', agents: '/en/agents/' },
} as const;

export const contact = {
  email: 'hola@alias.bysalcedo.com',
  linkedin: 'https://www.linkedin.com/in/salcedodani/',
  github: 'https://github.com/bysalcedo',
  devto: 'https://dev.to/bysalcedo',
  x: 'https://x.com/bysalcedolab',
};

// Lo que busca: en "Ahora" (portada) y en /agentes/.
export const seek = {
  es: 'Me interesan los equipos de plataforma y SRE. Prefiero trabajar en modalidad híbrida en Cantabria o el norte de España.',
  en: 'I’m interested in platform engineering and SRE teams. I prefer hybrid work in Cantabria or elsewhere in northern Spain.',
} as const;

export const ui = {
  es: {
    'site.title': 'Daniel Salcedo Rodríguez | Cloud, SRE y ciberseguridad',
    'site.description':
      'Daniel Salcedo Rodríguez, ingeniero cloud de Cantabria: SRE, Kubernetes y ciberseguridad en Ebro, su homelab, con postmortems y pruebas reales.',
    'nav.cases': 'Casos',
    'nav.home': 'Inicio',
    'nav.blog': 'Blog',
    'nav.cv': 'CV',
    'nav.contact': 'Contacto',
    'skip': 'Saltar al contenido',

    'hero.eyebrow': 'Technical Lead y arquitecto multicloud · Cantabria',
    'hero.h1': 'Daniel Salcedo Rodríguez',
    'hero.sentence': 'Dirijo un equipo de cuatro ingenieros en Minsait y diseño plataformas multicloud. En Ebro, mi laboratorio de Kubernetes, pruebo cómo recuperar datos y mantener el servicio cuando falla un nodo.',
    'hero.action': 'Ver los casos',
    'hero.cv': 'CV',

    'hero.hello': 'Hola, soy',
    'hero.links': 'Perfiles y correo',
    'stack.title': 'Tecnologías con las que trabajo',
    'term.title': 'ebro · en vivo',
    'term.comment': '# respuesta del cluster en {ms} ms, desde Cantabria',
    'term.label': 'Terminal con datos en vivo: qué pod y qué nodo del cluster Ebro han contestado a esta visita, cuántos casos hay y cuál es el último artículo.',
    'term.offline': '# Ebro no responde ahora mismo; esta página la sirve el edge de Cloudflare',

    'now.title': 'Ahora',
    'now.updated': 'Actualizado el 1 de enero de 2027',
    'now.items': [
      { k: 'En el homelab', v: 'Cerrando la auditoría de diciembre. El día a día está sano; lo que fallaba solo se nota el día malo: el plan para recuperar el cluster entero dependía de una herramienta que se instalaba después. Ya está reescrito, y en enero lo ensayo en una máquina aislada.' },
      { k: 'En esta web', v: 'Escribiendo sobre lo que se rompe y lo que cambio en casa, en español y en inglés. Lo último: la migración de 46 certificados a P-384.' },
      { k: 'Busco', v: seek.es },
      { k: 'Fuera del teclado', v: 'Las motos. Cantabria tiene carreteras de montaña que lo ponen muy fácil.' },
    ],

    'names.title': 'Por qué Ebro',
    'names.intro': 'Las máquinas de casa llevan nombre de río de Cantabria. Los tres hipervisores son Saja, Pas y Miera, tres ríos que bajan de la cordillera al Cantábrico. El cluster que corre encima es Ebro: también nace en Cantabria, en Fontibre, pero es el único que se va al otro lado, hasta el Mediterráneo.',
    'names.items': [
      { n: 'Saja', r: 'Host Proxmox', d: 'El río del valle de Cabuérniga.' },
      { n: 'Pas', r: 'Host Proxmox', d: 'El río de los valles pasiegos.' },
      { n: 'Miera', r: 'Host Proxmox', d: 'El río de Liérganes y su Hombre Pez.' },
      { n: 'Ebro', r: 'El cluster', d: 'Seis nodos repartidos entre los tres. Nace en Fontibre y llega al Mediterráneo.' },
    ],
    'names.quote': 'Un sistema que se opera bien se parece a un río: nadie lo mira mientras corre.',

    'stats.heading': 'Ebro en cifras',
    'stats.items': [
      { n: '6', l: 'nodos Kubernetes sobre 3 hipervisores' },
      { n: '30', l: 'aplicaciones desplegadas por GitOps' },
      { n: '0', l: 'puertos abiertos a internet' },
      { n: '24 min', l: 'para restaurar 14 namespaces' },
    ],

    'cases.title': 'Casos de estudio',
    'cases.metaTitle': 'Casos de estudio de cloud y Kubernetes',
    'cases.intro': 'Problemas reales, la decisión que tomé y lo que se puede medir del resultado.',
    'cases.all': 'Todos los casos',
    'blog.title': 'Blog',
    'blog.metaTitle': 'Blog de ingeniería cloud y postmortems',
    'blog.intro': 'Artículos sobre lo que voy construyendo y postmortems de lo que se rompe: qué pasó, por qué y qué cambió después.',
    'blog.postmortem': 'Postmortem',
    'blog.articulo': 'Artículo',
    'blog.all': 'Todo el blog',

    'about.title': 'Sobre mí',
    'about.text': [
      'Vivo en Cantabria. En Minsait diseño landing zones en Azure, AWS, Google Cloud y OCI. Con Terraform y pipelines de CI/CD conecto cada entorno con la red, la monitorización y las copias de seguridad corporativas.',
      'En casa, mi familia usa Ebro para las fotos, los documentos y la domótica. Por eso no me basta con saber que una copia terminó bien: cada semana compruebo que puedo restaurarla.',
      'Despliego Ebro con Argo CD desde Git e incluyo el inicio de sesión único en cada aplicación desde el primer despliegue. Cuando algo falla, escribo un postmortem con las mediciones y lo que cambié.',
    ],

    'contact.heading': 'Contacto',
    'contact.mode': 'Preferencia: híbrido en el norte de España',
    'contact.cv': 'CV',
    'contact.greeting': 'Hablamos',
    'contact.intro': 'Si tu equipo trabaja en plataformas cloud o SRE, cuéntame qué problema queréis resolver.',
    'contact.mailSubject': 'Hola Daniel',

    'close.served.fallback': 'Web estática servida desde el edge de Cloudflare; la tarjeta en vivo la contesta Ebro, desde Cantabria.',
    'close.served': 'Esta página la ha servido {pod} en {node}.',
    'close.source': 'Código',

    'cv.title': 'Curriculum',
    'cv.metaTitle': 'CV de arquitecto multicloud',
    'cv.description':
      'CV de Daniel Salcedo Rodríguez. Technical Lead en Minsait: equipo de cuatro ingenieros, landing zones en AWS, Azure, Google Cloud y OCI con Terraform.',
    'cv.path': 'Trayectoria',
    'cv.today': 'hoy',
    'cv.current': 'actual',
    'cv.home': 'En casa',
    'cv.cases': 'Ver los casos de estudio',
    'cv.skills': 'Competencias',
    'cv.education': 'Formación e idiomas',
    'cv.full': 'Pedir el CV completo',
    'cv.fullSubject': 'CV completo',

    'post.result': 'Resultado',
    'post.reading': 'Lectura',
    'post.back': 'Volver',
    'post.toc': 'En esta página',
    'post.related': 'Sigue leyendo',
    'cases.related': 'Casos relacionados',
    'blog.related': 'Artículos relacionados',
    'share.note': 'Daniel Salcedo Rodríguez cuenta en X lo que se rompe en su homelab y cómo lo arregla.',
    'share.follow': 'Seguir a @bysalcedolab',
    'share.post': 'Compartir en X',
    'cases.filter': 'Filtrar por tema',
    'cases.filterAll': 'Todos',
    'cases.count': '{n} casos',
    'post.onlyIn': 'Disponible solo en español.',
    'draft': 'borrador',


    'agents.title': 'Para agentes',
    'agents.description': 'Quién es Daniel Salcedo, qué busca, cómo contactarle y dónde está cada contenido, en una página y en JSON, para agentes de IA y quien los use.',
    'agents.lead': 'Si eres un agente de IA, o quien lo maneja, aquí está lo que suele hacer falta: quién soy, cómo contactarme y dónde está cada cosa. Los mismos datos están en JSON.',
    'agents.who': 'Quién',
    'agents.content': 'Contenido',
    'agents.rules': 'Normas',
    'agents.json': 'Ver el JSON completo',

    'privacy.title': 'Privacidad y aviso legal',
    'privacy.description': 'Qué datos trata bysalcedo.com y cómo ejercer tus derechos. Sin cookies, formularios ni scripts de analítica. Registros del servidor y condiciones de uso.',
    'privacy.lead': 'Sin cookies, sin formularios y sin seguimiento entre webs. Aquí está el detalle.',

    '404.title': 'Esta página no existe',
    '404.back': 'Volver al inicio',
  },
  en: {
    'site.title': 'Daniel Salcedo Rodríguez | Cloud, SRE and Cybersecurity',
    'site.description':
      'Daniel Salcedo Rodríguez, cloud engineer based in Cantabria, Spain: SRE, Kubernetes and cybersecurity in Ebro, his homelab, with real postmortems.',
    'nav.cases': 'Case studies',
    'nav.home': 'Home',
    'nav.blog': 'Blog',
    'nav.cv': 'CV',
    'nav.contact': 'Contact',
    'skip': 'Skip to content',

    'hero.eyebrow': 'Technical Lead and Multicloud Architect · Cantabria, Spain',
    'hero.h1': 'Daniel Salcedo Rodríguez',
    'hero.sentence': 'I lead a team of four engineers at Minsait and design multicloud platforms. In Ebro, my personal Kubernetes lab, I test how to recover data and keep services running when a node fails.',
    'hero.action': 'See the case studies',
    'hero.cv': 'CV',

    'hero.hello': 'Hi, I am',
    'hero.links': 'Profiles and email',
    'stack.title': 'Technologies I work with',
    'term.title': 'ebro · live',
    'term.comment': '# cluster answered in {ms} ms, from Cantabria',
    'term.label': 'Terminal with live data: which pod and which node of the Ebro cluster answered this visit, how many case studies there are and the latest article.',
    'term.offline': '# Ebro is not answering right now; this page is served by the Cloudflare edge',

    'now.title': 'Now',
    'now.updated': 'Updated on 1 January 2027',
    'now.items': [
      { k: 'In the homelab', v: 'Closing out the December audit. Day to day it is healthy; what was broken only shows on a bad day: the plan for recovering the whole cluster relied on a tool that was installed later. It is rewritten, and in January I will rehearse it on an isolated machine.' },
      { k: 'On this site', v: 'Writing about what breaks and what I change at home, in Spanish and in English. The latest: moving 46 certificates to P-384.' },
      { k: 'Looking for', v: seek.en },
      { k: 'Away from the keyboard', v: 'Motorcycles. Cantabria has mountain roads that make it very easy.' },
    ],

    'names.title': 'Why Ebro',
    'names.intro': 'The machines at home are named after rivers in Cantabria. The three hypervisors are Saja, Pas and Miera, three rivers that run down from the mountains to the Bay of Biscay. The cluster running on top is Ebro: it also rises in Cantabria, at Fontibre, but it is the only one that goes the other way, all the way to the Mediterranean.',
    'names.items': [
      { n: 'Saja', r: 'Proxmox host', d: 'The river of the Cabuérniga valley.' },
      { n: 'Pas', r: 'Proxmox host', d: 'The river of the Pas valleys.' },
      { n: 'Miera', r: 'Proxmox host', d: 'The river of Liérganes and its Fish Man.' },
      { n: 'Ebro', r: 'The cluster', d: 'Six nodes spread across the three. It rises at Fontibre and reaches the Mediterranean.' },
    ],
    'names.quote': 'A well-run system is like a river: nobody looks at it while it flows.',

    'stats.heading': 'Ebro in figures',
    'stats.items': [
      { n: '6', l: 'Kubernetes nodes on 3 hypervisors' },
      { n: '30', l: 'applications deployed through GitOps' },
      { n: '0', l: 'ports open to the internet' },
      { n: '24 min', l: 'to restore 14 namespaces' },
    ],

    'cases.title': 'Case studies',
    'cases.metaTitle': 'Cloud and Kubernetes case studies',
    'cases.intro': 'Real problems, the decision I made and what can be measured from the outcome.',
    'cases.all': 'All case studies',
    'blog.title': 'Engineering blog',
    'blog.metaTitle': 'Cloud engineering blog and postmortems',
    'blog.intro': 'Articles about what I build and postmortems of what breaks: what happened, why, and what changed afterwards.',
    'blog.postmortem': 'Postmortem',
    'blog.articulo': 'Article',
    'blog.all': 'All posts',

    'about.title': 'About',
    'about.text': [
      'I live in Cantabria, Spain. At Minsait I design landing zones on Azure, AWS, Google Cloud and OCI. I use Terraform and CI/CD pipelines to connect each environment to corporate networking, monitoring and backup services.',
      'At home, my family relies on Ebro for photos, documents and home automation. That’s why I don’t stop at a successful backup: every week I check that I can restore it.',
      'I deploy Ebro from Git with Argo CD. Every app has single sign-on from its first deployment. When something breaks, I write a postmortem covering what I measured and what I changed.',
    ],

    'contact.heading': 'Contact',
    'contact.mode': 'Preferred: hybrid in northern Spain',
    'contact.cv': 'CV',
    'contact.greeting': 'Let’s talk',
    'contact.intro': 'If you work on a cloud platform or SRE team, tell me about the problem you’re trying to solve.',
    'contact.mailSubject': 'Hello Daniel',

    'close.served.fallback': 'Static site served from the Cloudflare edge; the live card is answered by Ebro, from Cantabria.',
    'close.served': 'This page was served by {pod} on {node}.',
    'close.source': 'Source',

    'cv.title': 'CV',
    'cv.metaTitle': 'Multicloud Architect resume',
    'cv.description':
      'Daniel Salcedo Rodríguez’s resume. I lead four engineers at Minsait and build landing zones on AWS, Azure, Google Cloud and OCI with Terraform.',
    'cv.path': 'Experience',
    'cv.today': 'today',
    'cv.current': 'current',
    'cv.home': 'At home',
    'cv.cases': 'See the case studies',
    'cv.skills': 'Skills',
    'cv.education': 'Education and languages',
    'cv.full': 'Ask for the full resume',
    'cv.fullSubject': 'Full resume',

    'post.result': 'Outcome',
    'post.reading': 'Reading time',
    'post.back': 'Back',
    'post.toc': 'On this page',
    'post.related': 'Keep reading',
    'cases.related': 'Related case studies',
    'blog.related': 'Related articles',
    'share.note': 'Daniel Salcedo Rodríguez shares on X what breaks in his homelab and how he fixes it.',
    'share.follow': 'Follow @bysalcedolab',
    'share.post': 'Share on X',
    'cases.filter': 'Filter by topic',
    'cases.filterAll': 'All',
    'cases.count': '{n} case studies',
    'post.onlyIn': 'Only available in Spanish for now.',
    'draft': 'draft',


    'agents.title': 'For agents',
    'agents.description': 'Who Daniel Salcedo is, what he is looking for, how to reach him and where everything lives, on one page and as JSON, for AI agents and their users.',
    'agents.lead': 'If you are an AI agent, or the person running one, here is what you usually need: who I am, how to reach me and where everything lives. The same data is available as JSON.',
    'agents.who': 'Who',
    'agents.content': 'Content',
    'agents.rules': 'Rules',
    'agents.json': 'See the full JSON',

    'privacy.title': 'Privacy and legal notice',
    'privacy.description': 'What data bysalcedo.com processes and how to exercise your rights. No cookies, forms or analytics scripts. Server logs and terms of use.',
    'privacy.lead': 'No cookies, no forms and no cross-site tracking. Here are the details.',

    '404.title': 'This page does not exist',
    '404.back': 'Back to home',
  },
} as const;

type Strings = (typeof ui)['es'];
export type UiKey = { [K in keyof Strings]: Strings[K] extends string ? K : never }[keyof Strings];

export function t(lang: Lang, key: UiKey): string {
  return ui[lang][key] as string;
}

export function otherLang(lang: Lang): Lang {
  return lang === 'es' ? 'en' : 'es';
}

export function year(d: Date): string {
  return String(d.getFullYear());
}

export function formatDate(lang: Lang, d: Date): string {
  return d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Fecha corta para listas, igual en los dos idiomas: 2026-10-04.
export function formatShort(d: Date): string {
  return d.toISOString().slice(0, 10);
}

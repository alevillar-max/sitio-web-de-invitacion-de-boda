/*
 * DATOS DE LA BODA: fuente única de verdad.
 * Ningún otro archivo tiene nombres, fechas, lugar, programa ni música escritos a mano.
 * Todo lo marcado con TODO es un ejemplo ficticio que hay que sustituir antes de publicar.
 */
window.BODA = {
  pareja: {
    nombre1: 'Alyah',
    nombre2: 'Lautaro',
    // "ustedes" (América, Canarias) o "vosotros" (España). Cambia "los invitamos" / "os invitamos".
    tratamiento: 'ustedes',
    // "nosotros": la pareja habla en primera persona ("los invitamos"). "ellos": tercera persona ("los invitan").
    voz: 'nosotros',
  },

  fecha: {
    // Inicio del evento con su desfase horario. Todas las fechas, la cuenta atrás y el .ics salen de aquí.
    inicio: '2027-02-19T15:00:00-03:00',
    // Fin estimado para el calendario (no se muestra en la web).
    fin: '2027-02-20T00:00:00-03:00',
    zonaHoraria: 'America/Montevideo',
  },

  // Lugares, en orden. El primero empieza a la hora de fecha.inicio; el resto indica su hora.
  lugares: [
    {
      momento: 'Ceremonia civil',
      nombre: 'Registro Civil',
      direccion: 'P. de San Antonio entre Henrique Márquez y Misiones de los Tapes',
      ciudad: 'Colonia del Sacramento',
      mapa: 'https://share.google/Pp6OxSwDsRTDSa5uA',
    },
    {
      momento: 'Celebración',
      hora: '16:30',
      nombre: 'El Fogón del Pastel',
      direccion: 'Las Calandrias 585',
      ciudad: 'Colonia del Sacramento, Uruguay',
      mapa: 'https://share.google/XekY9jx9Q5GIR4uhu',
    },
  ],
  ilustracionLugarAlt: 'Ilustración en acuarela del salón de El Fogón del Pastel: una carpa blanca con ventanales en arco, guirnaldas de luces y mesas redondas vestidas de blanco',

  // Actos del día, formato 24 h. Vacío = se muestra el mensaje sorpresa (programaSorpresa).
  // Para volver a mostrarlo, por ejemplo:
  //   { hora: '16:30', acto: 'Bienvenida' }, { hora: '17:30', acto: 'Ceremonia' }, { hora: '18:30', acto: 'Cóctel' },
  //   { hora: '19:30', acto: 'Cena' }, { hora: '20:30', acto: 'Fiesta' },
  programa: [],

  programaSorpresa: {
    titulo: '¡Es una sorpresa!',
    texto: 'Solo les adelantamos que será una celebración para recordar. El resto, lo descubrirán ese día.',
  },

  asistencia: {
    // A quién llegan las confirmaciones y las canciones. WhatsApp en formato internacional:
    // 598 (Uruguay) + número sin el 0 inicial. Sin contactos = modo demostración (no envía nada).
    contactos: [
      { nombre: 'Alyah', whatsapp: '59891714657' },   // 091 714 657
      { nombre: 'Lautaro', whatsapp: '59891737033' }, // 091 737 033
    ],
    // Fecha límite para confirmar (AAAA-MM-DD, hora de la boda).
    fechaLimite: '2027-01-19',
  },

  // Código de vestimenta y colores que los invitados no deben usar.
  vestimenta: {
    estilo: 'Formal elegante',
    coloresAEvitar: [
      { nombre: 'Azul marino', color: '#1B2A4A' },
      { nombre: 'Rosado pastel', color: '#F2C6D0' },
      { nombre: 'Blanco', color: '#FFFFFF' },
    ],
    // Consejo que se muestra debajo de los colores. Vacío = no se muestra.
    consejo: {
      titulo: 'Un consejo',
      texto: 'Después de tanto baile, tus pies lo van a agradecer: te recomendamos traer un segundo par de calzado cómodo.',
    },
  },

  // Fotos de la pareja, bajo la guirnalda al deslizar desde la portada. Con más de una, se pasan deslizando.
  // Cada foto: { src: ruta de la imagen, srcset: versiones por ancho (opcional), alt: descripción }.
  // Las imágenes van en la carpeta assets/fotos/ (ver README).
  // Vacía = la sección de fotos no se muestra.
  fotos: [],

  // Datos para el regalo. copiar: true añade un botón «Copiar».
  regalo: {
    datos: [
      { etiqueta: 'Banco', valor: 'BROU' },
      { etiqueta: 'Titular', valor: 'Lautaro Llambi' },
      { etiqueta: 'Número de cuenta', valor: '110436494-00002', copiar: true },
      { etiqueta: 'Transferencia desde otros bancos', valor: '11043649400002', copiar: true },
    ],
  },

  // Botón "Añadir al calendario" (.ics). Desactivado a petición de los novios; true para mostrarlo.
  calendario: false,

  musica: {
    // Ruta relativa al archivo de audio, o null para no mostrar música.
    archivo: 'assets/audio/musica.mp3',
    titulo: "Can't Help Falling in Love",
  },

  sitio: {
    // Título que se ve al compartir el enlace (WhatsApp) y en la pestaña del navegador.
    titulo: 'Invitación a Boda · Alyah y Lautaro',
    // Texto bajo el título en la vista previa del enlace.
    descripcion: 'Viernes 19 de febrero de 2027 · Colonia del Sacramento. Abran el sobre y descubran todos los detalles.',
    // URL absoluta de la imagen para compartir. Solo informativa: la que usan las redes está en index.html (og:image).
    dominio: 'https://alyahylautaro.com',
  },

  // Lista de pendientes. Mientras tenga elementos, la portada muestra el aviso de borrador.
  pendientes: [
  ],
};

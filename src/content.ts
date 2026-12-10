// Spanish (Castilian, Spain) text for every drill and ladder step, keyed by id. English stays in data.ts / ladders.ts.
// Ids and stored data never change with the language.
export interface Txt { name: string; how: string }

export const ES_DRILLS: Record<string, Txt> = {
  bendreach: { name: 'Flexión de tronco y alcance', how: 'Pies más abiertos que los hombros y brazos arriba. Flexiona un poco las rodillas y lleva ambos brazos hacia abajo y atrás, entre las piernas; después vuelve a la posición inicial con los brazos arriba. Muévete con control, sin impulso.' },
  rearlunge: { name: 'Zancada hacia atrás', how: 'Manos en las caderas. Da un paso atrás con la pierna izquierda y baja hasta que la rodilla de atrás casi toque el suelo, con el tronco erguido. Vuelve al inicio y alterna las piernas.' },
  highjumper: { name: 'Salto hacia arriba', how: 'Inclínate hacia delante desde la cadera, con las rodillas flexionadas y los brazos atrás. Lleva los brazos hacia delante y da un pequeño salto; a la señal, lleva los brazos arriba y salta más alto. Cae con suavidad sobre la parte delantera de los pies.' },
  rower: { name: 'Ejercicio de remo tumbado', how: 'Túmbate boca arriba con los brazos estirados por encima de la cabeza. Incorpora el tronco flexionando caderas y rodillas y lleva los brazos hacia delante, a los lados de las piernas. Vuelve a la posición tumbada con control.' },
  squatbender: { name: 'Sentadilla y flexión de tronco', how: 'Manos en las caderas. Haz una sentadilla con los brazos hacia delante a la altura de los hombros, ponte de pie, flexiona el tronco hacia delante desde la cintura y baja las manos hacia el suelo con las piernas casi estiradas. Vuelve a subir.' },
  windmill: { name: 'Molino', how: 'Piernas abiertas y brazos estirados a los lados. Flexiona el tronco desde la cadera y gira para tocar el pie izquierdo con la mano derecha; vuelve al inicio y repite hacia el otro lado.' },
  fwdlunge: { name: 'Zancada hacia delante', how: 'Manos en las caderas. Da un paso hacia delante con la pierna izquierda y baja hasta que el muslo de delante quede casi paralelo al suelo, con la rodilla sobre el pie. Empuja para volver al inicio y alterna.' },
  pronerow: { name: 'Remo boca abajo', how: 'Túmbate boca abajo con los brazos estirados por delante, a unos centímetros del suelo. Lleva los codos hacia atrás como si remaras hasta acercar las manos a los hombros; después vuelve a estirar los brazos.' },
  bentleg: { name: 'Giro de tronco con piernas flexionadas', how: 'Boca arriba, con los brazos abiertos a los lados y las caderas y las rodillas a 90°, con los pies en el aire. Gira las piernas hacia un lado acercándolas al suelo, vuelve al centro y gira hacia el otro lado.' },
  pushup: { name: 'Flexión de brazos', how: 'Posición de plancha alta: cuerpo en línea recta y manos bajo los hombros. Baja hasta que los brazos queden paralelos al suelo y empuja para subir. Mantén el abdomen firme.' },
  powerjump: { name: 'Salto explosivo', how: 'En cuclillas, con las manos en el suelo cerca de los pies, salta con fuerza hacia arriba estirando los brazos. Cae con suavidad y vuelve a la posición de cuclillas.' },
  vup: { name: 'Abdominal en V', how: 'Túmbate boca arriba con los brazos por encima de la cabeza. Levanta a la vez las piernas estiradas y el tronco para formar una V, llevando las manos hacia las espinillas. Baja despacio.' },
  mountainclimber: { name: 'Escaladores (Mountain Climbers)', how: 'Desde la plancha alta, lleva una rodilla hacia el pecho y cambia de pierna con ritmo, manteniendo la cadera nivelada.' },
  lsetup: { name: 'Rodillas al pecho con giro', how: 'Sentado, apoyado en los codos y con las piernas levantadas. Lleva las rodillas hacia un hombro mientras giras el tronco, estira las piernas y llévalas hacia el otro lado.' },
  singlelegpush: { name: 'Flexión de brazos a una pierna', how: 'Haz una flexión con un pie levantado del suelo. Alterna la pierna levantada en cada repetición o serie.' },
  turnjump: { name: 'Giro y zancada', how: 'Gira el cuerpo hacia un lado y da una zancada, llevando la mano contraria hacia el pie de delante. Vuelve al inicio y repite hacia el otro lado.' },
  tpushup: { name: 'Flexión en T en 8 tiempos', how: 'Tiempo 1: baja a cuclillas con las manos en el suelo. Tiempo 2: lanza los pies hacia atrás hasta la plancha alta. Tiempo 3: baja el pecho al suelo. Tiempo 4: abre los brazos a los lados para que el cuerpo forme una T. Tiempo 5: vuelve a poner las manos bajo los hombros. Tiempo 6: empuja hasta la plancha alta. Tiempo 7: lleva los pies de un salto a la posición de cuclillas. Tiempo 8: ponte de pie.' },
  swimmer: { name: 'Nadador', how: 'Túmbate boca abajo con brazos y piernas estirados, un poco separados del suelo. Mueve arriba y abajo el brazo y la pierna contrarios, como si nadaras.' },
  lateralleg: { name: 'Elevación lateral de pierna', how: 'Túmbate de lado con las piernas estiradas. Sube la pierna de arriba, un poco hacia atrás, con control y después bájala. Cambia de lado.' },
  medialleg: { name: 'Elevación de la pierna de abajo', how: 'Túmbate de lado, con la cabeza apoyada en el brazo de abajo y la pierna de arriba flexionada por delante, con el pie apoyado. Sube la pierna estirada de abajo todo lo que puedas, con el pie flexionado; después baja y repite. Cambia de lado.' },
  firehydrant: { name: 'Patada lateral en cuadrupedia', how: 'En cuadrupedia, con las manos bajo los hombros y las rodillas bajo la cadera. Con la rodilla flexionada, levanta una rodilla hacia el lado hasta la altura de la cadera, sin girar el tronco; después baja con control. Cambia de lado.' },
  ishoulder: { name: 'Elevación en I', how: 'Boca abajo, con los brazos estirados por encima de la cabeza y los pulgares hacia arriba. Levanta los brazos unos centímetros formando una I, mantén un instante y baja.' },
  tshoulder: { name: 'Elevación en T', how: 'Boca abajo, con los brazos estirados a los lados formando una T y los pulgares hacia arriba. Junta los omóplatos y levanta los brazos; después baja.' },
  yshoulder: { name: 'Elevación en Y', how: 'Boca abajo, con los brazos arriba abiertos en una Y amplia y los pulgares hacia arriba. Levanta los brazos del suelo, haz una pausa y baja.' },
  '8count': { name: 'Burpee en 8 tiempos', how: 'Baja a cuclillas y apoya las manos en el suelo, lanza los pies hacia atrás hasta la posición de flexión, haz una flexión, abre y cierra las piernas, lleva los pies de un salto hacia las manos y ponte de pie. Mantén un ritmo constante.' },
  burpee: { name: 'Burpee', how: 'Baja a cuclillas, lanza los pies hacia atrás hasta la plancha, baja el pecho al suelo, empuja para subir, lleva los pies de un salto hacia las manos y salta con los brazos arriba.' },
  squatthrust: { name: 'Sentadilla con salto atrás', how: 'De pie, baja a cuclillas con las manos en el suelo, lanza los dos pies hacia atrás hasta la plancha, llévalos de un salto hacia las manos y ponte de pie.' },
  hrpu: { name: 'Flexión con suelta de manos', how: 'Baja el pecho hasta tocar el suelo, levanta las manos un instante, vuelve a apoyarlas y empuja hasta quedar en plancha alta con el cuerpo recto.' },
  flutter: { name: 'Batido de piernas', how: 'Túmbate boca arriba, con las manos bajo la cadera y las piernas estiradas a unos centímetros del suelo. Mueve las piernas de forma alterna arriba y abajo, con movimientos pequeños y rápidos, sin tocar el suelo.' },
  situp: { name: 'Abdominal completo', how: 'Rodillas flexionadas a unos 90°, pies sujetos (por un compañero o un objeto firme) y dedos entrelazados detrás de la cabeza. Incorpora el tronco hasta que la base del cuello quede por encima de la base de la columna y baja hasta que los omóplatos toquen el suelo. No tires del cuello.' },
  plank: { name: 'Plancha de antebrazos', how: 'Antebrazos bajo los hombros y cuerpo recto de la cabeza a los talones. Aprieta abdomen y glúteos y mantén la posición sin hundir la cadera.' },
  bearcrawl: { name: 'Desplazamiento del oso', how: 'Apoyado en las manos y en la punta de los pies, con las rodillas flexionadas a unos 90° bajo la cadera. Adelanta una mano y da un paso con el pie contrario; después cambia. Mantén la espalda plana y la cadera baja.' },
  jacks: { name: 'Saltos de tijera', how: 'Pies juntos y brazos a los lados. Salta abriendo los pies más allá de la cadera mientras llevas los dos brazos arriba y los cruzas; después vuelve de un salto al inicio. Alterna el brazo que cruza por delante.' },
  airsquat: { name: 'Sentadilla', how: 'Pies a la anchura de los hombros; lleva la cadera atrás y abajo hasta que los muslos queden paralelos al suelo, con el pecho arriba, y sube empujando con los talones.' },
  overhead: { name: 'Estiramiento de tríceps por encima de la cabeza', how: 'Sube un brazo por encima de la cabeza, flexiona el codo y, con la otra mano, tira suavemente del codo hacia atrás de la cabeza. Mantén y cambia de brazo.' },
  childpose: { name: 'Extensión y flexión', how: 'Desde la plancha alta, baja la cadera hacia el suelo para estirar el abdomen y después llévala hacia atrás, hacia los talones, para estirar la espalda.' },
};

export const ES_STEPS: Record<string, Txt> = {
  push_wall: { name: 'Flexión en pared', how: 'Manos en una pared, una encimera de cocina o una barandilla firme a la altura del pecho, algo más abiertas que los hombros. Aleja los pies caminando hacia atrás hasta que el cuerpo forme una línea recta. Baja el pecho hacia las manos y empuja para separarte. Mantén la cadera alineada.' },
  push_incline: { name: 'Flexión inclinada', how: 'Manos sobre un cajón, un banco o un escalón firme a la altura de las rodillas. Cuerpo recto de la cabeza a los talones. Baja hasta que el pecho casi toque el borde, con los codos a unos 45° del cuerpo, y empuja para subir.' },
  push_std: { name: 'Flexión de brazos', how: 'Manos algo más abiertas que los hombros y cuerpo recto. Baja hasta que los brazos queden paralelos al suelo o el pecho quede a un puño del suelo y empuja hasta estirar del todo los brazos.' },
  push_close: { name: 'Flexión con manos juntas', how: 'Manos juntas bajo el pecho (a unos centímetros, o formando un diamante si tus muñecas lo toleran). Los codos van pegados a las costillas. Baja el pecho hasta las manos y empuja para subir.' },
  push_decline: { name: 'Flexión declinada (pies elevados)', how: 'Pies elevados sobre un cajón, un banco o un escalón y manos en el suelo bajo los hombros. Mantén el cuerpo recto y baja el pecho hacia el suelo; después empuja para subir. Cuanto más altos estén los pies, más difícil es.' },
  push_archer: { name: 'Flexión de arquero', how: 'Manos muy abiertas. Baja hacia una mano mientras el otro brazo se estira hacia el lado; después empuja para volver al centro. Alterna los lados y cuenta las repeticiones por lado.' },
  push_pplanche: { name: 'Flexión pseudo plancha (Pseudo Planche)', how: 'Posición de flexión con las manos giradas hacia fuera y colocadas junto a las costillas inferiores, con los hombros inclinados hacia delante, por delante de las manos. Mantén esa inclinación al bajar y al subir. Ve despacio y calienta bien las muñecas.' },
  push_onearm: { name: 'Flexión a un brazo (pies abiertos)', how: 'Pies abiertos, una mano bajo el pecho y la otra detrás de la espalda. Aprieta el cuerpo para que la cadera no gire y baja con control; después empuja para subir. Cuenta las repeticiones por lado.' },
  pull_prone: { name: 'Remo boca abajo', how: 'Túmbate boca abajo con los brazos estirados por delante, un poco separados del suelo. Lleva los codos hacia abajo y atrás, hacia la cadera, juntando los omóplatos; después vuelve a estirar los brazos hacia delante.' },
  pull_traise: { name: 'Elevación en T', how: 'Boca abajo, con los brazos a los lados y los pulgares hacia arriba. Levanta los brazos juntando los omóplatos, haz una pausa y baja. Sin tensar el cuello.' },
  pull_door: { name: 'Remo en puerta con toalla', how: 'Pasa una toalla resistente alrededor de los dos pomos de una puerta firme y cerrada (tira de ella hacia ti para que la puerta quede bien cerrada). Sujeta los extremos, inclínate hacia atrás con los brazos estirados y lleva el pecho hacia la puerta. Acerca los pies a la puerta para hacerlo más difícil.' },
  pull_invbent: { name: 'Remo invertido (rodillas flexionadas)', how: 'Túmbate bajo una mesa firme o una barra baja, con las manos algo más abiertas que los hombros, las rodillas flexionadas y los pies apoyados. Lleva el pecho al borde o a la barra manteniendo la cadera arriba y después baja. Antes, comprueba que la mesa no pueda volcar.' },
  pull_invstraight: { name: 'Remo invertido (piernas estiradas)', how: 'Igual que el remo con rodillas flexionadas, pero con las piernas estiradas y los talones en el suelo, con el cuerpo en una sola línea. Lleva el pecho a la barra, aprieta y baja con control.' },
  pull_feetup: { name: 'Remo invertido con pies elevados', how: 'Remo invertido con las piernas estiradas y los talones sobre una silla o un escalón, para que el cuerpo quede horizontal. Lleva el pecho a la barra y baja despacio.' },
  bar_hang: { name: 'Suspensión pasiva en barra', how: 'Agarra la barra a la anchura de los hombros, con las palmas hacia delante, y cuélgate con los brazos estirados. Hombros activos (sin encogerlos hacia las orejas) y piernas quietas. Baja antes de que falle el agarre.' },
  bar_scap: { name: 'Dominada escapular', how: 'Desde la suspensión, con los brazos estirados, baja y junta los omóplatos para que el cuerpo suba unos centímetros. Haz una pausa y vuelve a relajarte en la suspensión.' },
  bar_top: { name: 'Mantener arriba en la barra', how: 'Sube con un escalón o de un salto hasta que la barbilla quede por encima de la barra y mantén esa posición con los codos flexionados y los hombros abajo. Baja despacio cuando ya no puedas mantener la barbilla por encima de la barra.' },
  bar_neg: { name: 'Dominada negativa', how: 'Sube hasta la posición de arriba, con la barbilla por encima de la barra, y baja lo más despacio que puedas (intenta tardar 5 segundos) hasta la suspensión con brazos estirados. Vuelve a subir y repite.' },
  bar_pullup: { name: 'Dominada', how: 'En suspensión, con las palmas hacia delante. Sube hasta pasar la barbilla por encima de la barra, sin dar patadas, y baja del todo hasta estirar los brazos.' },
  bar_c2b: { name: 'Dominada pecho a la barra', how: 'Una dominada estricta que continúa hasta que la parte alta del pecho toca la barra. Inclínate un poco hacia atrás arriba y baja con control.' },
  bar_archer: { name: 'Dominada de arquero', how: 'Agarre amplio. Sube hacia una mano mientras el otro brazo se estira a lo largo de la barra; baja y alterna. Cuenta las repeticiones por lado.' },
  sq_box: { name: 'Sentadilla al banco', how: 'Ponte de pie delante de una silla o un banco, con los pies a la anchura de los hombros. Lleva la cadera atrás y abajo hasta rozar el asiento, sin dejarte caer, y sube empujando con todo el pie.' },
  sq_std: { name: 'Sentadilla', how: 'Pies a la anchura de los hombros y brazos hacia delante para mantener el equilibrio. Lleva la cadera atrás y abajo hasta que los muslos queden paralelos al suelo o más abajo, con las rodillas en la dirección de los pies, y sube erguido.' },
  sq_tempo: { name: 'Sentadilla lenta (3 s bajando, 1 s de pausa)', how: 'Una sentadilla normal, pero tardando 3 segundos completos en bajar, con 1 segundo de pausa abajo sin rebotar, y después sube.' },
  sq_split: { name: 'Zancada estática', how: 'Postura larga, con una pierna delante y otra detrás, y manos en las caderas. Sin mover los pies, baja en línea recta hasta que la rodilla de atrás casi toque el suelo y sube. Cuenta las repeticiones por lado.' },
  sq_bulgarian: { name: 'Sentadilla búlgara', how: 'Pie de atrás sobre un banco o una silla detrás de ti, y pie de delante lo bastante adelantado para que la rodilla quede sobre el pie. Baja hasta que el muslo de delante quede casi paralelo al suelo y sube con fuerza.' },
  sq_apistol: { name: 'Sentadilla pistola asistida', how: 'Ponte sobre una pierna sujetándote a un marco de puerta o a un poste. Estira la otra pierna hacia delante y baja hasta donde puedas controlar el movimiento, usando las manos solo lo necesario; después sube.' },
  sq_shrimp: { name: 'Sentadilla gamba (Shrimp)', how: 'Ponte sobre una pierna y flexiona la otra rodilla para que el pie quede detrás de ti. Baja hasta que la rodilla de atrás toque el suelo (una toalla doblada ayuda) y sube sobre la pierna de delante.' },
  sq_pistol: { name: 'Sentadilla pistola', how: 'Sentadilla a una pierna con la otra pierna estirada hacia delante, bajando del todo y subiendo sin ayuda. Brazos hacia delante para mantener el equilibrio.' },
  hg_bridge: { name: 'Puente de glúteos', how: 'Túmbate boca arriba con las rodillas flexionadas y los pies apoyados cerca de la cadera. Aprieta los glúteos y eleva la cadera hasta que el cuerpo quede recto de los hombros a las rodillas; haz una pausa y baja.' },
  hg_march: { name: 'Marcha en puente de glúteos', how: 'Mantén la posición alta del puente de glúteos y levanta un pie unos centímetros, después el otro, sin dejar que la cadera baje ni gire. Cuenta los pasos por lado.' },
  hg_slbridge: { name: 'Puente de glúteos a una pierna', how: 'Un pie apoyado y la otra pierna estirada hacia arriba o hacia delante. Empuja con el talón apoyado para elevar la cadera nivelada, haz una pausa y baja. Cuenta las repeticiones por lado.' },
  hg_sldl: { name: 'Peso muerto a una pierna', how: 'Ponte sobre una pierna con la rodilla ligeramente flexionada. Inclínate desde la cadera, llevando las manos hacia el suelo mientras la otra pierna va estirada hacia atrás; después aprieta el glúteo para subir. La cadera se mantiene recta.' },
  hg_slthrust: { name: 'Hip thrust a una pierna', how: 'Parte alta de la espalda apoyada en el borde de un sofá o un banco, con un pie en el suelo. Empuja la cadera hacia arriba hasta la altura de los hombros, haz una pausa y baja. Cuenta las repeticiones por lado.' },
  hg_slide: { name: 'Curl femoral deslizante', how: 'Túmbate boca arriba con los talones sobre una toalla o unos deslizadores en un suelo liso y las rodillas flexionadas. Eleva la cadera si puedes, desliza los talones hacia fuera hasta casi estirar las piernas y vuelve a acercarlos, manteniendo la cadera arriba.' },
  hg_nordic: { name: 'Curl nórdico negativo', how: 'Arrodíllate sobre una almohadilla con los tobillos sujetos bajo un sofá firme o por un compañero. Con el cuerpo recto de las rodillas a la cabeza, baja hacia delante lo más despacio que puedas, frena con las manos y empuja para volver a subir.' },
  core_plank: { name: 'Plancha de antebrazos', how: 'Antebrazos bajo los hombros y cuerpo recto de la cabeza a los talones. Aprieta el abdomen y los glúteos; no dejes que se hunda la cadera.' },
  core_tap: { name: 'Plancha con toque de hombros', how: 'Plancha alta con los brazos estirados y los pies un poco abiertos. Toca un hombro con la mano contraria y cambia, manteniendo la cadera lo más quieta posible.' },
  core_hollowtuck: { name: 'Cuerpo hueco con rodillas recogidas', how: 'Boca arriba, presiona la zona lumbar contra el suelo, levanta los hombros y lleva las rodillas hacia el pecho con los brazos hacia delante. Mantén la posición sin que la zona lumbar se despegue del suelo.' },
  core_hollow: { name: 'Cuerpo hueco (hollow)', how: 'Zona lumbar pegada al suelo, brazos por encima de la cabeza y piernas estiradas, ambos a unos centímetros del suelo. Mantén la forma de banana. Flexiona las rodillas si se arquea la espalda.' },
  core_tucklsit: { name: 'L-sit con rodillas recogidas', how: 'Siéntate entre dos sillas firmes o en el suelo, con las manos junto a la cadera. Empuja hacia abajo para levantar la cadera y los pies, con las rodillas recogidas hacia el pecho. Mantén la posición.' },
  core_lsit: { name: 'L-sit', how: 'Igual que el L-sit con rodillas recogidas, pero con las piernas estiradas hacia delante, paralelas al suelo. Hombros abajo y brazos estirados.' },
};

/** Spanish names for the `source` labels shown under drill names (credits themselves stay in English). */
export const ES_SOURCES: Record<string, string> = {
  'Preparation Drill': 'Ejercicios de preparación',
  'Conditioning Drill 1': 'Acondicionamiento 1',
  'Conditioning Drill 2': 'Acondicionamiento 2',
  'Hip Stability Drill': 'Estabilidad de cadera',
  'Hip Stability (P3T)': 'Estabilidad de cadera (P3T)',
  'Shoulder Stability Drill': 'Estabilidad de hombros',
  'Classic military PT': 'Entrenamiento militar clásico',
  'ACFT event': 'Prueba del ACFT',
  'Movement drill': 'Ejercicio de desplazamiento',
  'Recovery Drill': 'Ejercicios de vuelta a la calma',
};

/** Source credits: the organisation names are translated for ES; video titles stay as published. */
const ORG_ES: [RegExp, string][] = [[/^U\.S\. Army$/, 'Ejército de EE. UU.'], [/^U\.S\. Marine Corps/, 'Cuerpo de Marines de EE. UU.'], [/^Army National Guard$/, 'Guardia Nacional del Ejército de EE. UU.'], [/^Wikimedia Commons/, 'Wikimedia Commons']];
export function creditOrg(org: string, lang: string): string {
  if (lang !== 'es') return org.split(',')[0];
  const first = org.split(',')[0]; for (const [re, v] of ORG_ES) if (re.test(org) || re.test(first)) return v; return first;
}
export const creditTitle = (title: string): string => title.replace(/ \(Marine Corps Force Fitness\)/, '').replace(/ \(.*$/, '');

import { WordPriorityRule } from './wordFrequencyResort';

/**
 * Curated real-life everyday Spanish priority map.
 * - World 1 Tour 1 (Shifts 1–16): Day-1 survival greetings, café essentials, core pronouns,
 *   essential adjectives, and the first everyday survival verbs (8–10 words per shift!).
 * - World 2 Tour 1 (Shifts 17–32): Immediate family, people, home, numbers 1–10,
 *   tener-idiom nouns (before Shift 27!), and top everyday verbs (go, do, speak, eat, drink, live).
 * - Worlds 3–6 Tour 1 (Shifts 33–96): Daily routine, days/time, shopping/money/colors,
 *   travel/weather, work/school, and everyday connectors (but, because, always, never).
 */
export const ES_PRIORITY_BY_ID: Record<string, WordPriorityRule> = {
  // Grammar-anchor special verbs (unlocked on their exact grammar shifts)
  v_hay: { shift: 5, rank: 15 },
  v_ser: { shift: 21, rank: 10 },
  v_estar: { shift: 35, rank: 20 },
  v_gustar: { shift: 85, rank: 80 },
  v_encantar: { shift: 85, rank: 85 },
  v_interesar: { shift: 85, rank: 90 },
  v_doler: { shift: 131, rank: 120 },

  // Shift 1 (W1 · 10 words): First Hellos & Drinks
  p_hola: { shift: 1, rank: 1 },
  p_adios: { shift: 1, rank: 2 },
  p_buenos_dias: { shift: 1, rank: 3 },
  p_por_favor: { shift: 1, rank: 4 },
  p_gracias: { shift: 1, rank: 5 },
  p_si: { shift: 1, rank: 6 },
  p_no: { shift: 1, rank: 7 },
  n_agua: { shift: 1, rank: 8 },
  n25: { shift: 1, rank: 9 }, // café
  n_te: { shift: 1, rank: 10 },

  // Shift 2 (W1 · 10 words): Morning Café & Everyday Basics
  n_leche: { shift: 2, rank: 11 },
  n4: { shift: 2, rank: 12 }, // pan
  n5: { shift: 2, rank: 13 }, // queso
  n13: { shift: 2, rank: 14 }, // huevo
  n_azucar: { shift: 2, rank: 15 },
  p_buenas_tardes: { shift: 2, rank: 16 },
  es_core_bien: { shift: 2, rank: 17 },
  p_y: { shift: 2, rank: 18 },
  p_con: { shift: 2, rank: 19 },
  p_sin: { shift: 2, rank: 20 },

  // Shift 4 (W1 · 10 words): Everyday Food & Core Glue
  nx_comida: { shift: 4, rank: 21 },
  nx_fruta: { shift: 4, rank: 22 },
  n14: { shift: 4, rank: 23 }, // manzana
  n15: { shift: 4, rank: 24 }, // naranja
  n6: { shift: 4, rank: 25 }, // zumo
  n2: { shift: 4, rank: 26 }, // sopa
  n3: { shift: 4, rank: 27 }, // ensalada
  nx_arroz: { shift: 4, rank: 28 },
  p_o: { shift: 4, rank: 29 },
  p_muy: { shift: 4, rank: 30 },

  // Shift 5 (W1 · 9 words + v_hay = 10): Meals, Kitchen Basics & Now/More
  nx_desayuno: { shift: 5, rank: 31 },
  nx_almuerzo: { shift: 5, rank: 32 },
  nx_cena: { shift: 5, rank: 33 },
  nx_carne: { shift: 5, rank: 34 },
  n1: { shift: 5, rank: 35 }, // pollo
  n10: { shift: 5, rank: 36 }, // pescado
  nx_verdura: { shift: 5, rank: 37 },
  es_core_ahora: { shift: 5, rank: 38 },
  es_core_mas: { shift: 5, rank: 39 },

  // Shift 7 (W1 · 10 words): At the Table & First Survival Verbs
  n_menu: { shift: 7, rank: 41 },
  n33: { shift: 7, rank: 42 }, // mesa
  n34: { shift: 7, rank: 43 }, // silla
  n35: { shift: 7, rank: 44 }, // plato
  n36: { shift: 7, rank: 45 }, // vaso
  n37: { shift: 7, rank: 46 }, // taza
  n38: { shift: 7, rank: 47 }, // cuenta
  v16: { shift: 7, rank: 48 }, // querer
  v25: { shift: 7, rank: 49 }, // tener
  es_core_tiempo: { shift: 7, rank: 50 },

  // Shift 9 (W1 · 10 words): Everyday Dining Verbs & Essential Actions
  v8: { shift: 9, rank: 51 }, // comer
  v9: { shift: 9, rank: 52 }, // beber
  v6: { shift: 9, rank: 53 }, // tomar
  v26: { shift: 9, rank: 54 }, // hacer
  v30: { shift: 9, rank: 55 }, // ir
  vx_pagar: { shift: 9, rank: 56 }, // pagar
  n11: { shift: 9, rank: 57 }, // cerveza
  n12: { shift: 9, rank: 58 }, // vino
  p_aqui: { shift: 9, rank: 59 },
  p_pero: { shift: 9, rank: 60 },

  // Shift 10 (W1 · 10 words): Core Everyday Adjectives (Right before Step 3!)
  a_bueno: { shift: 10, rank: 61 },
  a_malo: { shift: 10, rank: 62 },
  a20: { shift: 10, rank: 63 }, // grande
  a21: { shift: 10, rank: 64 }, // pequeño
  a1: { shift: 10, rank: 65 }, // caliente
  a2: { shift: 10, rank: 66 }, // frío
  a3: { shift: 10, rank: 67 }, // dulce
  a4: { shift: 10, rank: 68 }, // rico
  a6: { shift: 10, rank: 69 }, // fresco
  a22: { shift: 10, rank: 70 }, // nuevo

  // Shift 13 (W1 · 10 words): Everyday Qualities, Cutlery & Core Helpers
  a5: { shift: 13, rank: 71 }, // delicioso
  a7: { shift: 13, rank: 72 }, // picante
  a9: { shift: 13, rank: 73 }, // salado
  n39: { shift: 13, rank: 74 }, // cuchara
  n40: { shift: 13, rank: 75 }, // tenedor
  n41: { shift: 13, rank: 76 }, // cuchillo
  n42: { shift: 13, rank: 77 }, // servilleta
  es_core_menos: { shift: 13, rank: 78 },
  es_core_mal: { shift: 13, rank: 79 },
  p_porque: { shift: 13, rank: 80 },

  // Shift 14 (W1 · 10 words): Who Is Talking & Polite Lifesavers (Before Step 4!)
  p_yo: { shift: 14, rank: 81 },
  p_tu: { shift: 14, rank: 82 },
  p_el: { shift: 14, rank: 83 },
  p_ella: { shift: 14, rank: 84 },
  p_nosotros: { shift: 14, rank: 85 },
  p_ellos: { shift: 14, rank: 86 },
  w01_p_de_nada: { shift: 14, rank: 87 },
  w01_p_perdon: { shift: 14, rank: 88 },
  w01_p_lo_siento: { shift: 14, rank: 89 },
  w01_p_buenas_noches: { shift: 14, rank: 90 },

  // World 2 Tour 1 (Shifts 17–32 · Patio Andaluz Courtyard: Family, Home, Numbers 1–10 & Core Verbs)
  // Shift 17: Numbers 1–10 + Immediate Family
  p_uno: { shift: 17, rank: 91 },
  p_dos: { shift: 17, rank: 92 },
  p_tres: { shift: 17, rank: 93 },
  p_cuatro: { shift: 17, rank: 94 },
  p_cinco: { shift: 17, rank: 95 },
  p_seis: { shift: 17, rank: 96 },
  p_siete: { shift: 17, rank: 97 },
  p_ocho: { shift: 17, rank: 98 },
  p_nueve: { shift: 17, rank: 99 },
  p_diez: { shift: 17, rank: 100 },
  nx_familia: { shift: 17, rank: 101 },
  nx_casa: { shift: 17, rank: 102 },

  // Shift 19: Immediate Family & Everyday People
  nx_madre: { shift: 19, rank: 103 },
  nx_padre: { shift: 19, rank: 104 },
  nx_hermano: { shift: 19, rank: 105 },
  nx_hermana: { shift: 19, rank: 106 },
  nx_hijo: { shift: 19, rank: 107 },
  nx_hija: { shift: 19, rank: 108 },
  n52: { shift: 19, rank: 109 }, // amigo
  n53: { shift: 19, rank: 110 }, // amiga
  nx_gente: { shift: 19, rank: 111 },
  nx_mujer: { shift: 19, rank: 112 },
  nx_nino: { shift: 19, rank: 113 },
  nx_nombre: { shift: 19, rank: 114 },
  w02_n_persona: { shift: 19, rank: 114 },
  p_nada: { world: 3, tour: 1, rank: 176 },
  p_algo: { world: 3, tour: 1, rank: 177 },
  p_alguien: { world: 3, tour: 1, rank: 178 },
  p_nadie: { world: 3, tour: 1, rank: 179 },
  nx_estacion_ano: { world: 3, tour: 1, rank: 209 },
  nx_estacion: { world: 5, tour: 1, rank: 245 },

  // Shift 20: Everyday Home & Essential Descriptions
  n57: { shift: 20, rank: 115 }, // cocina
  nx_bano: { shift: 20, rank: 116 },
  nx_cama: { shift: 20, rank: 117 },
  n44: { shift: 20, rank: 118 }, // puerta
  n61: { shift: 20, rank: 119 }, // ventana
  n64: { shift: 20, rank: 120 }, // llave
  nx_calle: { shift: 20, rank: 121 },
  nx_ciudad: { shift: 20, rank: 122 },
  es_core_trabajo: { shift: 20, rank: 123 },
  nx_cosa: { shift: 20, rank: 124 },
  nx_dia: { shift: 20, rank: 125 },
  p_hoy: { shift: 20, rank: 126 },

  // Shift 23: Core Everyday Verbs (speak, work, live, come, see, give, say, need, buy, clean, cook)
  v5: { shift: 23, rank: 127 }, // hablar
  v_trabajar: { shift: 23, rank: 128 },
  v_vivir: { shift: 23, rank: 129 },
  v29: { shift: 23, rank: 130 }, // venir
  v32: { shift: 23, rank: 131 }, // ver
  vx_dar: { shift: 23, rank: 132 }, // dar
  v31: { shift: 23, rank: 133 }, // decir
  vx_necesitar: { shift: 23, rank: 134 },
  v4: { shift: 23, rank: 135 }, // comprar
  v3: { shift: 23, rank: 136 }, // limpiar
  v2: { shift: 23, rank: 137 }, // cocinar
  v13: { shift: 23, rank: 138 }, // abrir

  // Shift 25: Core Everyday Helpers (this/that, today/tomorrow/yesterday, much/little/all)
  p_este: { shift: 25, rank: 139 },
  p_ese: { shift: 25, rank: 140 },
  p_manana: { shift: 25, rank: 141 },
  p_ayer: { shift: 25, rank: 142 },
  p_mucho: { shift: 25, rank: 143 },
  p_poco: { shift: 25, rank: 144 },
  p_todo: { shift: 25, rank: 145 },
  p_tambien: { shift: 25, rank: 146 },
  p_siempre: { shift: 25, rank: 147 },
  p_nunca: { shift: 25, rank: 148 },
  v21: { shift: 25, rank: 149 }, // poder
  p_saber: { shift: 25, rank: 150 },

  // Shift 26: Tener Idioms & Everyday States (right before Step 44 on Shift 27!)
  nx_hambre: { shift: 26, rank: 151 },
  nx_sed: { shift: 26, rank: 152 },
  nx_calor: { shift: 26, rank: 153 },
  nx_sueno: { shift: 26, rank: 154 },
  nx_miedo: { shift: 26, rank: 155 },
  nx_prisa: { shift: 26, rank: 156 },
  nx_razon: { shift: 26, rank: 157 },
  nx_suerte: { shift: 26, rank: 158 },
  ax_feliz: { shift: 26, rank: 159 },
  ax_triste: { shift: 26, rank: 160 },
  a11: { shift: 26, rank: 161 }, // cansado
  a12: { shift: 26, rank: 162 }, // contento

  // Shift 28: Possessives, Core Verbs & Easy/Difficult/Important (Prep for W3!)
  p_mi: { shift: 28, rank: 163 },
  p_tu_pos: { shift: 28, rank: 164 },
  p_su: { shift: 28, rank: 165 },
  p_nuestro: { shift: 28, rank: 166 },
  ax_facil: { shift: 28, rank: 167 },
  ax_dificil: { shift: 28, rank: 168 },
  ax_importante: { shift: 28, rank: 169 },
  vx_ayudar: { shift: 28, rank: 170 },
  vx_encontrar: { shift: 28, rank: 171 },
  vx_esperar: { shift: 28, rank: 172 },
  vx_usar: { shift: 28, rank: 173 },
  v20: { shift: 28, rank: 174 }, // cerrar

  // Grammar prerequisites in Worlds 3–6 Tour 1 (ensure question words & reflexives unlock on time)
  p_que_q: { shift: 45, rank: 190 },
  p_quien_q: { shift: 45, rank: 191 },
  p_donde_q: { shift: 45, rank: 192 },
  p_cuando_q: { shift: 45, rank: 193 },
  p_como_q: { shift: 45, rank: 194 },
  p_cuanto_q: { shift: 45, rank: 195 },
  p_por_que_q: { shift: 45, rank: 196 },
  p_por: { shift: 55, rank: 205 },
  p_para: { shift: 55, rank: 206 },
  v_levantarse: { shift: 65, rank: 220 },
  vx_ducharse: { shift: 65, rank: 221 },
  vx_acostarse: { shift: 65, rank: 222 },
  v_sentarse: { shift: 65, rank: 223 },
  v_lavarse: { shift: 65, rank: 224 },
  vx_vestirse: { shift: 65, rank: 225 },
  vx_llamarse: { shift: 65, rank: 226 },
};

/** High-frequency everyday Spanish headwords boosted into Tour 1 of their matching World. */
export const ES_PRIORITY_BY_HEADWORD: Record<string, WordPriorityRule> = {
  // World 3 (Time, Routine, Days)
  hora: { world: 3, tour: 1, rank: 180 },
  minuto: { world: 3, tour: 1, rank: 181 },
  semana: { world: 3, tour: 1, rank: 182 },
  mes: { world: 3, tour: 1, rank: 183 },
  año: { world: 3, tour: 1, rank: 184 },
  noche: { world: 3, tour: 1, rank: 185 },
  tarde: { world: 3, tour: 1, rank: 186 },
  lunes: { world: 3, tour: 1, rank: 187 },
  martes: { world: 3, tour: 1, rank: 188 },
  miércoles: { world: 3, tour: 1, rank: 189 },
  jueves: { world: 3, tour: 1, rank: 190 },
  viernes: { world: 3, tour: 1, rank: 191 },
  sábado: { world: 3, tour: 1, rank: 192 },
  domingo: { world: 3, tour: 1, rank: 193 },
  dormir: { world: 3, tour: 1, rank: 194 },
  caminar: { world: 3, tour: 1, rank: 195 },
  leer: { world: 3, tour: 1, rank: 196 },
  escribir: { world: 3, tour: 1, rank: 197 },
  escuchar: { world: 3, tour: 1, rank: 198 },
  mirar: { world: 3, tour: 1, rank: 199 },
  estudiar: { world: 3, tour: 1, rank: 200 },
  aprender: { world: 3, tour: 1, rank: 201 },
  pensar: { world: 3, tour: 1, rank: 202 },
  entender: { world: 3, tour: 1, rank: 203 },
  preferir: { world: 3, tour: 1, rank: 204 },
  poner: { world: 3, tour: 1, rank: 205 },
  salir: { world: 3, tour: 1, rank: 206 },
  volver: { world: 3, tour: 1, rank: 207 },
  deber: { world: 3, tour: 1, rank: 208 },
  // World 4 (Money, Shopping, Clothes, Colors)
  dinero: { world: 4, tour: 1, rank: 210 },
  precio: { world: 4, tour: 1, rank: 211 },
  tienda: { world: 4, tour: 1, rank: 212 },
  mercado: { world: 4, tour: 1, rank: 213 },
  tarjeta: { world: 4, tour: 1, rank: 214 },
  ropa: { world: 4, tour: 1, rank: 215 },
  camisa: { world: 4, tour: 1, rank: 216 },
  pantalón: { world: 4, tour: 1, rank: 217 },
  vestido: { world: 4, tour: 1, rank: 218 },
  zapato: { world: 4, tour: 1, rank: 219 },
  chaqueta: { world: 4, tour: 1, rank: 220 },
  caro: { world: 4, tour: 1, rank: 221 },
  barato: { world: 4, tour: 1, rank: 222 },
  rojo: { world: 4, tour: 1, rank: 223 },
  azul: { world: 4, tour: 1, rank: 224 },
  verde: { world: 4, tour: 1, rank: 225 },
  blanco: { world: 4, tour: 1, rank: 226 },
  negro: { world: 4, tour: 1, rank: 227 },
  amarillo: { world: 4, tour: 1, rank: 228 },
  vender: { world: 4, tour: 1, rank: 229 },
  costar: { world: 4, tour: 1, rank: 230 },
  buscar: { world: 4, tour: 1, rank: 231 },
  // World 5 (Travel, Transit, Weather)
  coche: { world: 5, tour: 1, rank: 240 },
  autobús: { world: 5, tour: 1, rank: 241 },
  tren: { world: 5, tour: 1, rank: 242 },
  avión: { world: 5, tour: 1, rank: 243 },
  hotel: { world: 5, tour: 1, rank: 244 },
  aeropuerto: { world: 5, tour: 1, rank: 246 },
  billete: { world: 5, tour: 1, rank: 247 },
  mapa: { world: 5, tour: 1, rank: 248 },
  viaje: { world: 5, tour: 1, rank: 249 },
  viajar: { world: 5, tour: 1, rank: 250 },
  llegar: { world: 5, tour: 1, rank: 251 },
  sol: { world: 5, tour: 1, rank: 252 },
  lluvia: { world: 5, tour: 1, rank: 253 },
  viento: { world: 5, tour: 1, rank: 254 },
  nieve: { world: 5, tour: 1, rank: 255 },
  verano: { world: 5, tour: 1, rank: 256 },
  invierno: { world: 5, tour: 1, rank: 257 },
  // World 6 (Work, School, Tech, Problem-Solving)
  escuela: { world: 6, tour: 1, rank: 260 },
  oficina: { world: 6, tour: 1, rank: 261 },
  profesor: { world: 6, tour: 1, rank: 262 },
  estudiante: { world: 6, tour: 1, rank: 263 },
  libro: { world: 6, tour: 1, rank: 264 },
  teléfono: { world: 6, tour: 1, rank: 265 },
  ordenador: { world: 6, tour: 1, rank: 266 },
  pregunta: { world: 6, tour: 1, rank: 267 },
  respuesta: { world: 6, tour: 1, rank: 268 },
  problema: { world: 6, tour: 1, rank: 269 },
  idea: { world: 6, tour: 1, rank: 270 },
  preguntar: { world: 6, tour: 1, rank: 271 },
  responder: { world: 6, tour: 1, rank: 272 },
  explicar: { world: 6, tour: 1, rank: 273 },
  terminar: { world: 6, tour: 1, rank: 274 },
  empezar: { world: 6, tour: 1, rank: 275 },
  conocer: { world: 6, tour: 1, rank: 276 },
  pedir: { world: 6, tour: 1, rank: 277 },
  servir: { world: 6, tour: 1, rank: 278 },
  creer: { world: 6, tour: 1, rank: 279 },
  recordar: { world: 6, tour: 1, rank: 280 },
  olvidar: { world: 6, tour: 1, rank: 281 },
  // World 7 (Body, Health, Hobbies)
  cabeza: { world: 7, tour: 1, rank: 290 },
  mano: { world: 7, tour: 1, rank: 291 },
  ojo: { world: 7, tour: 1, rank: 292 },
  boca: { world: 7, tour: 1, rank: 293 },
  cuerpo: { world: 7, tour: 1, rank: 294 },
  médico: { world: 7, tour: 1, rank: 295 },
  hospital: { world: 7, tour: 1, rank: 296 },
  medicina: { world: 7, tour: 1, rank: 297 },
  dolor: { world: 7, tour: 1, rank: 298 },
  música: { world: 7, tour: 1, rank: 299 },
  película: { world: 7, tour: 1, rank: 300 },
  jugar: { world: 7, tour: 1, rank: 301 },
  correr: { world: 7, tour: 1, rank: 302 },
  sentir: { world: 7, tour: 1, rank: 303 },
};

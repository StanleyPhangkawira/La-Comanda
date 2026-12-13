/**
 * Dialect-aware Spanish synonym equivalence groups.
 * Intentionally excludes false/distinct pairs like saber vs. conocer or llevar vs. traer.
 */
export const SPANISH_SYNONYM_GROUPS: string[][] = [
  ['tomar', 'beber'],
  ['tomo', 'bebo'],
  ['tomas', 'bebes'],
  ['toma', 'bebe'],
  ['tomamos', 'bebemos'],
  ['tomáis', 'bebéis'],
  ['toman', 'beben'],
  ['tomé', 'bebí'],
  ['tomaste', 'bebiste'],
  ['tomó', 'bebió'],
  ['tomaron', 'bebieron'],
  ['tomando', 'bebiendo'],
  ['tomado', 'bebido'],
  ['coger', 'agarrar'],
  ['cojo', 'agarro'],
  ['coges', 'agarras'],
  ['coge', 'agarra'],
  ['cogemos', 'agarramos'],
  ['cogéis', 'agarráis'],
  ['cogen', 'agarran'],
  ['contento', 'feliz', 'alegre'],
  ['contenta', 'feliz', 'alegre'],
  ['contentos', 'felices', 'alegres'],
  ['contentas', 'felices', 'alegres'],
  ['rico', 'delicioso', 'sabroso'],
  ['rica', 'deliciosa', 'sabrosa'],
  ['ricos', 'deliciosos', 'sabrosos'],
  ['ricas', 'deliciosas', 'sabrosas'],
  ['pequeño', 'chico'],
  ['pequeña', 'chica'],
  ['pequeños', 'chicos'],
  ['pequeñas', 'chicas'],
  ['rápido', 'veloz'],
  ['rápida', 'veloz'],
  ['bonito', 'lindo', 'hermoso'],
  ['bonita', 'linda', 'hermosa'],
  ['simpático', 'amable', 'majo'],
  ['simpática', 'amable', 'maja'],
  ['caminar', 'andar'],
  ['volver', 'regresar'],
  ['empezar', 'comenzar'],
  ['empiezo', 'comienzo'],
  ['empiezas', 'comienzas'],
  ['empieza', 'comienza'],
  ['empezamos', 'comenzamos'],
  ['empiezan', 'comienzan'],
  ['empecé', 'comencé'],
  ['terminar', 'acabar'],
  ['termino', 'acabo'],
  ['termina', 'acaba'],
  ['terminé', 'acabé'],
  ['responder', 'contestar'],
  ['respondo', 'contesto'],
  ['responde', 'contesta'],
  ['costar', 'valer'],
  ['cuesta', 'vale'],
  ['cuestan', 'valen'],
  ['entender', 'comprender'],
  ['escuela', 'colegio'],
  ['piso', 'apartamento', 'departamento'],
  ['pisos', 'apartamentos', 'departamentos'],
  ['ordenador', 'computadora', 'computador'],
  ['ordenadores', 'computadoras', 'computadores'],
  ['coche', 'auto', 'carro'],
  ['coches', 'autos', 'carros'],
  ['autobús', 'bus', 'colectivo', 'guagua'],
  ['billete', 'boleto', 'pasaje'],
  ['billetes', 'boletos', 'pasajes'],
  ['zumo', 'jugo'],
  ['zumos', 'jugos'],
  ['patata', 'papa'],
  ['patatas', 'papas'],
  ['bocadillo', 'sándwich', 'torta'],
  ['médico', 'doctor'],
  ['médica', 'doctora'],
  ['profesor', 'maestro'],
  ['profesora', 'maestra'],
  ['marido', 'esposo'],
  ['mujer', 'esposa'],
  ['gafas', 'lentes', 'anteojos'],
  ['bolígrafo', 'pluma', 'lapicero', 'esfero'],
  ['bolígrafos', 'plumas', 'lapiceros', 'esferos'],
  ['falda', 'pollera'],
  ['faldas', 'polleras'],
  ['jersey', 'suéter', 'chompa'],
  ['jerséis', 'suéteres'],
  ['chaqueta', 'campera', 'chamarra'],
  ['nevera', 'refrigerador', 'heladera'],
  ['dinero', 'plata'],
  ['bicicleta', 'bici'],
  ['foto', 'fotografía'],
  ['marrón', 'castaño'],
  ['todavía', 'aún'],
  ['listo', 'preparado'],
  ['lista', 'preparada'],
  ['blando', 'suave'],
  ['blanda', 'suave'],
  ['blandos', 'suaves'],
  ['blandas', 'suaves'],
];

const SYNONYM_LOOKUP: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of SPANISH_SYNONYM_GROUPS) {
    const lowerGroup = group.map((w) => w.trim().toLowerCase());
    for (const word of lowerGroup) {
      let existing = map.get(word);
      if (!existing) {
        existing = new Set<string>();
        map.set(word, existing);
      }
      for (const peer of lowerGroup) {
        existing.add(peer);
      }
    }
  }
  return map;
})();

export function getSpanishSynonyms(word: string): string[] {
  const key = word.trim().toLowerCase();
  const peers = SYNONYM_LOOKUP.get(key);
  return peers ? Array.from(peers).filter((w) => w !== key) : [];
}

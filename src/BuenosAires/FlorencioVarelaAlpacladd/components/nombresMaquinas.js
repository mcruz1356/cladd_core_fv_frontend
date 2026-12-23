const MAQUINAS = {
  "10": { codigo: "010", nombre: "CIBITEX" },
  "010": { codigo: "010", nombre: "CIBITEX" },
  "12": { codigo: "012", nombre: "YAMUNA" },
  "012": { codigo: "012", nombre: "YAMUNA" },
  "108": { codigo: "108", nombre: "CHAMUSCADORA/GASEADORA" },
  "123": { codigo: "123", nombre: "SMARTEC - JEANOLOGIA" },
  "124": { codigo: "124", nombre: "PAD BATCH" },
  "146": { codigo: "146", nombre: "RAMA UNITECH" },
  "160": { codigo: "160", nombre: "SANFORD" },
};

export function nombreMaquina(codigo) {
  const key = String(codigo ?? "").trim();
  const maquina = MAQUINAS[key];
  if (!maquina) return key ? `[${key}]` : "";
  return `[${maquina.codigo}] ${maquina.nombre}`;
}

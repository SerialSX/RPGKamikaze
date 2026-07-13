export interface BateriaAA {
  calibre: string;
  montagens: number; // Quantidade de torres/canhões instalados
  canosTotal: number; // Total de canos (ex: torre dupla = 2 canos)
}

export interface NavioRPG {
  id: string;
  nome: string;
  tipo: string;   // Aqui vai entrar o "DD" ou "CL" (Tipo da embarcação)
  classe: string; // Aqui vamos colocar a série do projeto (ex: "Classe Tamoio" ou "Classe Acre")
  anoProjeto: number;
  hpMaximo: number;
  hpAtual: number;
  blindagemMedia: number;
  bateriasPesadasAA: BateriaAA[];
  bateriasLevesAA: BateriaAA[];
}
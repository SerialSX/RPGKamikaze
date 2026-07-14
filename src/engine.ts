import type { NavioRPG } from './types';

// 1. Tipos de ataques possíveis na simulação
export type TipoAtaque = 'KAMIKAZE' | 'BOMBARDEIO_MERGULHO' | 'TORPEDO';

// 2. Estrutura completa da aeronave inimiga
export interface AeronaveInimiga {
  nome: string;
  hp: number;
  tipo: TipoAtaque;
  danoBase: number;
  chanceAcerto: number; // Porcentagem de 0 a 100 (Bomba errou / Navio esquivou)
  chanceDud?: number;   // Porcentagem de 0 a 100 (Apenas para torpedos: chance de não explodir)
}

// --- FÁBRICA DE INIMIGOS (OS 3 PERFIS HISTÓRICOS) ---

export function criarZeroKamikaze(): AeronaveInimiga {
  return {
    nome: "Caça A6M Zero (Kamikaze)",
    hp: 30,
    tipo: 'KAMIKAZE',
    danoBase: 400,
    chanceAcerto: 85 // Kamikaze guiado por piloto tem alta precisão, mas ainda pode errar o mergulho!
  };
}

export function criarBombardeiroVal(): AeronaveInimiga {
  return {
    nome: "Bombardeiro D3A 'Val' (Bomba 250kg)",
    hp: 45,
    tipo: 'BOMBARDEIO_MERGULHO',
    danoBase: 350,
    chanceAcerto: 50 // 50% de chance da bomba cair na água por manobra do navio
  };
}

export function criarTorpedeiroKate(): AeronaveInimiga {
  return {
    nome: "Torpedeiro B5N 'Kate' (Torpedo Tipo 91)",
    hp: 50,
    tipo: 'TORPEDO',
    danoBase: 600, // Torpedos pegam abaixo da linha d'água, estrago massivo!
    chanceAcerto: 60,
    chanceDud: 25 // 25% de chance de bater no casco e fazer só um "CLANG" sem explodir KKKK
  };
}


// --- SISTEMA DE DEFESA ANTIAÉREA ---

function tentarAbaterAeronave(navio: NavioRPG, inimigo: AeronaveInimiga): boolean {
  console.log(`\n🛡️ [Fase de Defesa] Baterias antiaéreas abrindo fogo contra o ${inimigo.nome}!`);

  // 1. FOGO PESADO (Flak de Longo Alcance - Canhões do UAD)
  const bateriasPesadas = navio.bateriasPesadasAA.reduce((total, bat) => total + bat.montagens, 0);
  
  for (let i = 0; i < bateriasPesadas; i++) {
    const rolagemFlak = Math.floor(Math.random() * 100) + 1;
    // Flak precisa tirar mais de 75 no dado para um acerto direto de longo alcance
    if (rolagemFlak > 75) {
      console.log(`💥 [FLAK] ACERTO CRÍTICO! Uma explosão de Flak desintegrou o ${inimigo.nome} no horizonte! (Dado: ${rolagemFlak})`);
      return true; // Aeronave destruída!
    }
  }

  // 2. FOGO LEVE (Curto Alcance - Refit de Guerra 20mm/40mm)
  console.log(`⚠️ O ${inimigo.nome} furou a Flak e entrou no alcance das metralhadoras!`);
  const canosLeves = navio.bateriasLevesAA.reduce((total, bat) => total + bat.canosTotal, 0);
  
  let danoAeroTotal = 0;
  // Cada cano leve rola um tiro rápido. Se tirar mais de 40 no dado, causa 3 de dano no avião!
  for (let i = 0; i < canosLeves; i++) {
    const tiro = Math.floor(Math.random() * 100) + 1;
    if (tiro > 40) {
      danoAeroTotal += 3;
    }
  }

  inimigo.hp -= danoAeroTotal;
  console.log(`🔥 [AA LEVE] Rajadas de 20mm/40mm causaram ${danoAeroTotal} de dano! (HP do Avião: ${Math.max(0, inimigo.hp)} / 30+)`);

  if (inimigo.hp <= 0) {
    console.log(`✈️💥 ABATIDO! O ${inimigo.nome} despedaçou no ar e caiu no mar em chamas!`);
    return true; // Aeronave destruída!
  }

  return false; // O avião sobreviveu à AA e vai tentar o ataque!
}

// --- SISTEMA DE RESOLUÇÃO DE ATAQUE ATUALIZADO ---

export function processarAtaque(navio: NavioRPG, inimigo: AeronaveInimiga): void {
  console.log(`\n==================================================`);
  console.log(`🚨 ALERTA DE AMEAÇA: ${inimigo.nome} (${inimigo.tipo})`);

  // PASSO 1: O navio tenta se defender primeiro!
  const abatido = tentarAbaterAeronave(navio, inimigo);
  if (abatido) {
    return; // Se derrubou o avião, o ataque acaba aqui e o navio não toma dano!
  }

  // PASSO 2: Se o avião sobreviveu, ele tenta o ataque (RNG de Esquiva)
  console.log(`\n🎯 O ${inimigo.nome} danificado continua o vetor e ataca o ${navio.nome}!`);
  const rolagemAcerto = Math.floor(Math.random() * 100) + 1;
  
  if (rolagemAcerto > inimigo.chanceAcerto) {
    console.log(`🌊 ERROU! O ${navio.nome} manobrou sob chuva de balas e o ataque errou! (Dado: ${rolagemAcerto})`);
    return;
  }

  // PASSO 3: Teste de Dud para Torpedos
  if (inimigo.tipo === 'TORPEDO' && inimigo.chanceDud) {
    const rolagemDud = Math.floor(Math.random() * 100) + 1;
    if (rolagemDud <= inimigo.chanceDud) {
      console.log(`🍀 DUD! CLANG!! O torpedo atingiu o casco mas NÃO EXPLODIU! (Dado: ${rolagemDud})`);
      return;
    }
  }

  // PASSO 4: Impacto Confirmado no Casco!
  const danoFinal = Math.max(10, inimigo.danoBase - navio.blindagemMedia);
  navio.hpAtual -= danoFinal;
  
  console.log(`💥 IMPACTO CONFIRMADO! O ${navio.nome} foi atingido!`);
  console.log(`🛡️ Blindagem mitigou: ${navio.blindagemMedia} HP | 📉 Dano sofrido: ${danoFinal} HP`);
  console.log(`⚓ HP restante do ${navio.nome}: ${navio.hpAtual} / ${navio.hpMaximo}`);
}
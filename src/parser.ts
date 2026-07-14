import * as fs from 'fs';
import * as path from 'path';
import type { NavioRPG, BateriaAA } from './types';
import { criarZeroKamikaze, criarBombardeiroVal, criarTorpedeiroKate, processarAtaque } from './engine';

export function carregarNavioUAD(nomeArquivo: string, aadLevesExtras: number = 12): NavioRPG {
  // 1. Lê o arquivo JSON da pasta data
  const caminhoArquivo = path.join(__dirname, '..', 'data', nomeArquivo);
  const conteudo = fs.readFileSync(caminhoArquivo, 'utf-8');
  const dadosUAD = JSON.parse(conteudo);

  // 2. Extrai HP base (Tonelagem arredondada)
  const hpBase = Math.round(dadosUAD.tonnage);

  // 3. Calcula a Blindagem Média das placas instaladas no navio
  let somaBlindagem = 0;
  dadosUAD.armor.forEach((item: { Key: number; Value: number }) => {
    somaBlindagem += item.Value;
  });
  const blindagemMedia = Math.round(somaBlindagem / (dadosUAD.armor.length || 1));

  // 4. Varre as peças instaladas procurando canhões de AA Pesada (1 a 3 polegadas)
  const mapaAA = new Map<string, { montagens: number; canos: number }>();

  dadosUAD.parts.forEach((peca: { name: string }) => {
    // Regex para achar canhões no formato "gun_3_x2", "gun_2_x2", etc.
    const regexCanhao = /^gun_(\d+)_x(\d+)/;
    const match = peca.name.match(regexCanhao);

    if (match) {
      const calibre = parseInt(match[1] as string);
      const canosPorTorre = parseInt(match[2] as string);

      // A regra que você definiu: canhões de 1 a 3 polegadas viram AA Pesada (Flak)
      if (calibre <= 3) {
        const nomeCalibre = `${calibre} Polegadas`;
        const atual = mapaAA.get(nomeCalibre) || { montagens: 0, canos: 0 };
        
        mapaAA.set(nomeCalibre, {
          montagens: atual.montagens + 1,
          canos: atual.canos + canosPorTorre
        });
      }
    }
  });

  // Converte o mapa de armas para a nossa lista de Baterias AA
  const bateriasPesadas: BateriaAA[] = [];
  mapaAA.forEach((valor, chave) => {
    bateriasPesadas.push({
      calibre: chave,
      montagens: valor.montagens,
      canosTotal: valor.canos
    });
  });

  // 5. Monta a ficha final do navio para o jogo
  // 5. Monta a ficha final do navio para o jogo
  return {
    id: dadosUAD.id,
    nome: dadosUAD.vesselName,
    tipo: dadosUAD.shipType.toUpperCase(), // Puxa "DD" ou "CL"
    classe: `Classe ${dadosUAD.vesselName}`, // Define a classe pelo nome do navio-líder!
    anoProjeto: dadosUAD.YearCreated,
    hpMaximo: hpBase,
    hpAtual: hpBase,
    blindagemMedia: blindagemMedia,
    bateriasPesadasAA: bateriasPesadas,
    bateriasLevesAA: [
      {
        calibre: "20mm/40mm (Refit de Guerra)",
        montagens: aadLevesExtras,
        canosTotal: aadLevesExtras * 2
      }
    ]
  };
}

// --- ÁREA DE TESTE ---
try {
  const tamoio = carregarNavioUAD('dd_tamoio.json', 10);
  
  console.log(`\n⚔️ INICIANDO SIMULAÇÃO DE ATAQUE MISTO CONTRA O ${tamoio.nome} ⚔️`);
  
  // Criamos os 3 tipos de ameaça
  const kamikaze = criarZeroKamikaze();
  const bombardeiro = criarBombardeiroVal();
  const torpedeiro = criarTorpedeiroKate();

  // Soltamos os três em cima do navio para testar a sorte no RNG!
  processarAtaque(tamoio, bombardeiro);
  processarAtaque(tamoio, torpedeiro);
  processarAtaque(tamoio, kamikaze);

} catch (erro) {
  console.error("Erro no teste:", erro);
}
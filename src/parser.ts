import * as fs from 'fs';
import * as path from 'path';
import type { NavioRPG, BateriaAA } from './types';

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
// Roda o parser nos dois navios e imprime no terminal
try {
  console.log("=== CARREGANDO FROTA BRASILEIRA ===");
  
  const alcantara = carregarNavioUAD('cl_alcantara.json', 24); // Adicionando 24 AAs leves no Cruzador
  console.log("\nFicha do Navio 1:", JSON.stringify(alcantara, null, 2));

  const tamoio = carregarNavioUAD('dd_tamoio.json', 10); // Adicionando 10 AAs leves no Destroyer
  console.log("\nFicha do Navio 2:", JSON.stringify(tamoio, null, 2));

} catch (erro) {
  console.error("Erro ao carregar o navio. Verifique se os arquivos estão na pasta 'data/' com os nomes certinhos!", erro);
}
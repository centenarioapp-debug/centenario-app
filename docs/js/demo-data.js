// Dados de exemplo do modo demonstração. Nada disso vai para o Firebase.
const DIA = 864e5;
const em = (dias, h = 15, m = 0) => { const d = new Date(Date.now() + dias * DIA); d.setHours(h, m, 0, 0); return d.getTime(); };

export const USUARIO_DEMO = { uid: 'm02', nome: 'Marcos', foto: '', email: 'demo@exemplo.com' };

const ELENCO = [
  ['m01', 'Leandro', 1, 'GOL'], ['m02', 'Marcos', 2, 'DEF'], ['m03', 'Diego', 3, 'DEF'], ['m04', 'Juninho', 4, 'DEF'],
  ['m05', 'Rodrigo', 5, 'MEI'], ['m06', 'Gabriel', 6, 'DEF'], ['m07', 'Alex', 7, 'ATA'], ['m08', 'Edson', 8, 'MEI'],
  ['m09', 'Tiago', 9, 'ATA'], ['m10', 'Paulinho', 10, 'MEI'], ['m11', 'Rafinha', 11, 'ATA'], ['m12', 'Bruno', 12, 'GOL'],
  ['m14', 'Alemão', 14, 'DEF'], ['m15', 'Vini', 15, 'MEI'], ['m17', 'Cristian', 17, 'ATA'], ['m18', 'Fabinho', 18, 'MEI']
];

export function semente() {
  const membros = {};
  for (const [id, nome, numero, posicao] of ELENCO) {
    membros[id] = { nome, numero, posicao, foto: '', papel: 'jogador', codigo: 'CENT-JOGA', criadoEm: em(-200), ativo: true };
  }
  membros.m02.papel = 'jogador';
  const PE = ['D', 'D', 'E', 'D', 'A', 'D', 'E', 'D', 'D', 'E', 'D', 'D', 'D', 'E', 'D', 'D'];
  ELENCO.forEach(([id], i) => { membros[id].pe = PE[i]; membros[id].nascimento = `${1988 + (i * 7) % 15}-${String(1 + (i * 5) % 12).padStart(2, '0')}-${String(3 + (i * 11) % 25).padStart(2, '0')}`; });
  membros.tec = { nome: 'Professor Valdir', numero: null, posicao: null, foto: '', papel: 'tecnico', codigo: 'CENT-TEC', criadoEm: em(-300), ativo: true };

  const titulares = ['m01', 'm02', 'm04', 'm03', 'm06', 'm08', 'm05', 'm10', 'm07', 'm09', 'm11'];
  const jogaram = [...titulares, 'm12', 'm14', 'm15', 'm17'];
  const jogos = {
    a1: { adversario: 'Boca', data: em(-400), local: 'Campo do Boca', tipo: 'Amistoso', mandante: false, status: 'encerrado', temporada: '2025',
      placar: { nos: 1, eles: 2 }, gols: [{ min: 33, autor: 'm09', assist: 'm07' }, { min: 50, autor: null }, { min: 71, autor: null }],
      jogaram, craque: { fechaEm: em(-397, 20), vencedor: 'm01' }, escalacao: null, criadoEm: em(-405) },
    a2: { adversario: 'Ipiranga', data: em(-380), local: 'Campo do Centenário', tipo: 'Campeonato', mandante: true, status: 'encerrado',
      placar: { nos: 3, eles: 3 }, gols: [{ min: 5, autor: 'm11', assist: 'm10' }, { min: 22, autor: null }, { min: 40, autor: 'm05' }, { min: 61, autor: null }, { min: 77, autor: null }, { min: 89, autor: 'm11' }],
      jogaram: jogaram.slice(0, 13), craque: { fechaEm: em(-377, 20), vencedor: 'm11' }, escalacao: null, criadoEm: em(-385) },
    a3: { adversario: 'União', data: em(-360), local: 'Campo do Centenário', tipo: 'Amistoso', mandante: true, status: 'encerrado',
      placar: { nos: 2, eles: 0 }, gols: [{ min: 18, autor: 'm10', assist: 'm11' }, { min: 66, autor: 'm09', assist: 'm10' }],
      jogaram, craque: { fechaEm: em(-357, 20), vencedor: 'm10' }, escalacao: null, criadoEm: em(-365) },
    j1: { adversario: 'Boca', data: em(-28), local: 'Campo do Centenário', mapa: '', tipo: 'Amistoso', mandante: true, status: 'encerrado',
      placar: { nos: 4, eles: 0 }, gols: [{ min: 8, autor: 'm09', assist: 'm10' }, { min: 30, autor: 'm09', assist: 'm07' }, { min: 55, autor: 'm10' }, { min: 80, autor: 'm09', assist: 'm11' }],
      jogaram, craque: { fechaEm: em(-25, 20), vencedor: 'm09' }, escalacao: null, criadoEm: em(-35) },
    j2: { adversario: 'Ipiranga', data: em(-21), local: 'Campo do Centenário', tipo: 'Copa do bairro', mandante: true, status: 'encerrado',
      placar: { nos: 0, eles: 1 }, gols: [{ min: 64, autor: null }], jogaram, craque: { fechaEm: em(-18, 20), vencedor: 'm01' }, escalacao: null, criadoEm: em(-30) },
    j3: { adversario: 'Atlético Sul', data: em(-14), local: 'Estádio do Atlético', tipo: 'Amistoso', mandante: false, status: 'encerrado',
      placar: { nos: 2, eles: 2 }, gols: [{ min: 20, autor: 'm03' }, { min: 41, autor: null }, { min: 70, autor: null }, { min: 88, autor: 'm04' }],
      jogaram, craque: { fechaEm: em(-11, 20), vencedor: 'm11' }, escalacao: null, criadoEm: em(-20) },
    j4: { adversario: 'União', data: em(-7), local: 'Campo do Centenário', tipo: 'Amistoso', mandante: true, status: 'encerrado',
      placar: { nos: 3, eles: 1 }, gols: [{ min: 12, autor: 'm11', assist: 'm10' }, { min: 38, autor: 'm09' }, { min: 51, autor: null }, { min: 77, autor: 'm11' }],
      jogaram, craque: { fechaEm: em(1, 20), vencedor: null }, escalacao: null, criadoEm: em(-12) },
    j5: { adversario: 'Juventude', data: em(6), vagas: 11, temporada: '2026', local: 'Campo do Centenário', mapa: 'https://maps.google.com/?q=Campo+do+Centenario', tipo: 'Amistoso', mandante: true, status: 'agendado',
      placar: null, gols: [], jogaram: [], craque: null,
      escalacao: { esquema: '4-3-3', slots: titulares, reservas: ['m12', 'm14', 'm15', 'm17'], publicada: true }, criadoEm: em(-2) },
    j6: { adversario: 'Real Vila', data: em(13, 9, 30), local: 'Campo da Vila', tipo: 'Copa do bairro', mandante: false, status: 'agendado',
      placar: null, gols: [], jogaram: [], craque: null, escalacao: null, criadoEm: em(-1) }
  };

  const presenca = {};
  const vao = ['m01', 'm03', 'm04', 'm05', 'm06', 'm08', 'm09', 'm10', 'm11', 'm12', 'm14', 'm18'];
  vao.forEach((id, i) => (presenca[id] = { resposta: 'vou', em: em(-2) + i * 60e3 }));
  ['m15', 'm17', 'm07', 'tec'].forEach((id) => (presenca[id] = { resposta: 'talvez', em: em(-1) }));

  const votos = { m01: { em: 'm11', criadoEm: em(-6) }, m09: { em: 'm11', criadoEm: em(-6) }, m03: { em: 'm09', criadoEm: em(-5) } };

  const midias = {
    f1: { jogoId: 'j4', driveId: 'demo:demo/time.jpg', tipo: 'foto', autor: 'm11', legenda: 'Foto oficial depois da vitória', tam: 135484, tamOriginal: 6100000, criadoEm: em(-7, 18) },
    f2: { jogoId: 'j4', driveId: 'demo:demo/roda.jpg', tipo: 'foto', autor: 'm09', legenda: 'A roda antes de entrar em campo', tam: 106573, tamOriginal: 4200000, criadoEm: em(-7, 17) },
    f3: { jogoId: 'j3', driveId: 'demo:demo/roda.jpg', tipo: 'foto', autor: 'm02', legenda: '', tam: 106573, tamOriginal: 3900000, criadoEm: em(-14, 18) }
  };

  const curtidas = { m09: { em: em(-6) }, m11: { em: em(-6) }, m01: { em: em(-5) } };
  const comentarios = {
    c1: { autor: 'm09', texto: 'Que jogo! Bora manter essa pegada no sábado 💪', criadoEm: em(-6, 21) },
    c2: { autor: 'tec', texto: 'Parabéns, rapaziada. Treino quinta 19h.', criadoEm: em(-6, 22) }
  };
  return {
    temporadas: { 2025: { nome: 'Temporada 2025', status: 'arquivada', criadoEm: em(-420) }, 2026: { nome: 'Temporada 2026', status: 'ativa', criadoEm: em(-330) } },
    'midias/f1/curtidas': curtidas,
    'midias/f1/comentarios': comentarios,
    membros,
    convites: { 'CENT-JOGA': { papel: 'jogador', ativo: true }, 'CENT-TEC': { papel: 'tecnico', ativo: true }, 'CENT-DIR': { papel: 'diretoria', ativo: true } },
    jogos,
    'jogos/j5/presenca': presenca,
    'jogos/j4/votos': votos,
    midias
  };
}

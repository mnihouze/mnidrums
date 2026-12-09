import { Translations } from './en';

/** Brazilian Portuguese texts (same keys as en.ts, checked by the compiler). */

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export const ptBR: Translations = {
  language: {
    label: 'Idioma',
    switchTo: (name: string) => `Mudar para ${name}`,
  },

  header: {
    toggleMenu: 'Abrir ou fechar o menu',
  },

  account: {
    signIn: 'Entrar com Google',
    signInShort: 'Entrar',
    signingIn: 'Entrando…',
    signOut: 'Sair',
    menu: (name: string) => `Conta de ${name}`,
    signInFailed: 'Não foi possível entrar. Tente novamente.',
    savedInAccount: 'Salvo na sua conta',
    savedLocally: 'Salvo só neste navegador —',
    signInToKeep: 'entre para guardar na sua conta',
  },

  nav: {
    metronome: 'Metrônomo',
    metronomePlus: 'Metrônomo Plus',
    sheets: 'Partituras',
    musics: 'Músicas',
    lessons: 'Aulas',
    books: 'Livros',
    terms: 'Termos e Condições',
  },

  footer: {
    license: (school: string) =>
      `Código-fonte sob Licença Apache 2.0. Os materiais pedagógicos da escola parceira são de propriedade de ${school}.`,
    educationalUse:
      'Este site utiliza conteúdos didáticos avulsos e referências a métodos tradicionais com fins estritamente educacionais e demonstrativos.',
    termsLink: 'Termos de Uso e Direitos Autorais',
  },

  terms: {
    title: 'Termos de Uso e Política de Direitos Autorais',
    intro: (site: string) =>
      `Bem-vindo ao ${site}. Ao utilizar nossa plataforma, ferramentas e materiais de estudo, você concorda com os termos descritos abaixo.`,
    sourceCode: {
      title: '1. Código-Fonte e Ferramentas (Metrônomo e Recursos)',
      body: 'O código-fonte que move as ferramentas deste site (incluindo o metrônomo) foi desenvolvido de forma aberta. Ele é licenciado sob a Licença MIT. Você é livre para usar, copiar e modificar o código, desde que mantenha os créditos originais.',
    },
    materials: {
      title: '2. Materiais Didáticos e Conteúdo Parceiro',
      partnerTitle: 'Materiais da Escola Parceira',
      partnerBody: (school: string) =>
        `Os exercícios e métodos identificados como de autoria da ${school} são de propriedade exclusiva da referida instituição e utilizados sob autorização expressa.`,
      methodsTitle: 'Exercícios Técnicos e Métodos Consagrados',
      methodsBody:
        'Padrões rítmicos, de manulação (como variações baseadas em métodos tradicionais como Stick Control) e exercícios técnicos avulsos são apresentados de forma puramente didática e demonstrativa. Este site não distribui cópias integrais de livros protegidos por direitos autorais vigentes.',
      thirdPartyTitle: 'Materiais de Terceiros e Domínio Público',
      thirdPartyBody:
        'Partituras e exercícios de domínio público ou de autoria de terceiros são compartilhados com fins estritamente educacionais. Não reivindicamos propriedade sobre estes materiais.',
    },
    youtube: {
      title: '3. Vídeos do YouTube',
      body: 'Os vídeos exibidos em nossa plataforma são incorporados diretamente do YouTube através do player oficial da plataforma. Os direitos autorais, visualizações e receitas de anúncios geradas nesses vídeos pertencem exclusivamente aos seus respectivos criadores e canais originais.',
    },
    takedown: {
      title: '4. Notificação de Violação de Direitos Autorais (Take-Down)',
      body: 'Nós respeitamos os direitos de propriedade intelectual de terceiros. Se você for o detentor dos direitos autorais de qualquer material (partitura, exercício ou imagem) presente neste site e não deseja que ele seja compartilhado aqui, por favor, entre em contato conosco imediatamente.',
      emailLabel: 'E-mail para remoção de conteúdo:',
      emailPlaceholder: '[e-mail de contato]',
      response: 'O conteúdo sinalizado será analisado e removido em até 48 horas úteis após a confirmação de propriedade.',
    },
    account: {
      title: '5. Conta e Dados',
      body: 'Entrar com o Google é opcional. Se você entrar, guardamos seu nome, e-mail e foto de perfil, junto com seus blocos, sequências, última configuração do metrônomo e idioma escolhido, no Google Firebase, para que fiquem disponíveis em qualquer aparelho. Sem login, esses dados ficam apenas no seu navegador.',
      deletion: 'Para excluir os dados da sua conta, envie um pedido para o e-mail da seção 4.',
    },
    updated: 'Última atualização: 09 de dezembro de 2026',
  },

  library: {
    viewPdf: 'Ver PDF',
    openLink: 'Abrir link',
    empty: 'Nada por aqui ainda — volte em breve.',
    sheets: { subtitle: 'Em breve.' },
    musics: {
      subtitle: 'Partituras de músicas acompanhadas de uma gravação ou vídeo de referência.',
      empty: 'Nenhuma música adicionada ainda.',
    },
    lessons: {
      subtitle: 'Exercícios e diagramas para praticar, cada um com um PDF de apoio.',
      empty: 'Nenhuma aula adicionada ainda.',
    },
    books: {
      subtitle: 'Livros de referência e PDFs de métodos, com miniaturas das capas.',
      empty: 'Nenhum livro adicionado ainda.',
    },
  },

  metronomePage: {
    subtitle:
      'Defina o andamento, ajuste a levada e deixe tocar pelo tempo que precisar. Salve como blocos as configurações que você usa com frequência.',
  },

  metronome: {
    accentedBeats: 'Tempos acentuados',
    accentBeat: (beat: number) => `Acentuar o tempo ${beat}`,
    removeAccent: (beat: number) => `Remover o acento do tempo ${beat}`,
    accentHint: 'Toque em uma bolinha para acentuar aquele tempo',
    decreaseBpm: 'Diminuir BPM',
    increaseBpm: 'Aumentar BPM',
    tapTempo: 'Marcar andamento',
    beatsPerBar: 'Tempos por compasso',
    decreaseBeats: 'Diminuir tempos por compasso',
    increaseBeats: 'Aumentar tempos por compasso',
    subdivision: 'Subdivisão',
    subdivisions: {
      1: 'Semínimas',
      2: 'Colcheias',
      3: 'Tercinas de colcheia',
      4: 'Semicolcheias',
    },
    playForBars: 'Tocar por (compassos)',
    playForHint: 'Opcional — deixe vazio para tocar sem parar',
    barOf: (bar: number, total: number) => `Compasso ${bar} de ${total}`,
    start: 'Iniciar',
    stop: 'Parar',
  },

  summary: {
    beats: (n: number) => plural(n, 'tempo', 'tempos'),
    noAccent: 'sem acento',
    accents: (beats: readonly number[]) =>
      beats.length === 1 ? `acento no ${beats[0]}` : `acentos no ${beats.join(', ')}`,
    bars: (n: number) => plural(n, 'compasso', 'compassos'),
    blocks: (n: number) => plural(n, 'bloco', 'blocos'),
    noFixedLength: 'sem duração fixa',
  },

  blocks: {
    title: 'Blocos',
    nameLabel: 'Nome do bloco',
    namePlaceholder: 'ex.: Aquecimento',
    save: 'Salvar configuração atual',
    empty: 'Nenhum bloco ainda. Ajuste o metrônomo acima e salve como um bloco.',
    defaultName: 'Bloco',
    dragToReorder: 'Arraste para reordenar',
    nowPlaying: 'Tocando agora',
    load: 'Carregar',
    loadTooltip: 'Carregar estas configurações no metrônomo',
    replace: 'Substituir pela configuração atual',
    rename: 'Renomear',
    moveUp: 'Mover para cima',
    moveDown: 'Mover para baixo',
    delete: 'Excluir',
    confirmDelete: (name: string) => `Excluir o bloco "${name}"?`,
  },

  chains: {
    title: 'Sequências salvas',
    newChain: 'Nova sequência',
    editChain: 'Editar sequência',
    emptyWithBlocks:
      'Nenhuma sequência salva ainda. Clique em “Nova sequência” para escolher os blocos na ordem que quiser.',
    emptyWithoutBlocks: 'Salve alguns blocos primeiro e depois combine-os em sequências.',
    nameLabel: 'Nome da sequência',
    namePlaceholder: 'ex.: Rotina diária',
    defaultName: 'Sequência',
    moveStepUp: 'Mover etapa para cima',
    moveStepDown: 'Mover etapa para baixo',
    removeStep: 'Remover etapa',
    removeFromChain: 'Remover da sequência',
    noSteps: 'Adicione blocos abaixo, na ordem em que devem tocar.',
    blockLabel: 'Bloco',
    blockToAdd: 'Bloco a adicionar',
    add: 'Adicionar',
    addAll: 'Adicionar todos os blocos',
    cancel: 'Cancelar',
    save: 'Salvar sequência',
    play: (name: string) => `Tocar ${name}`,
    playTooltip: 'Tocar esta sequência',
    blocksDeleted: 'Os blocos dela foram excluídos',
    edit: 'Editar',
    moveChainUp: 'Mover sequência para cima',
    moveChainDown: 'Mover sequência para baixo',
    deleteChain: 'Excluir sequência',
    moveUp: 'Mover para cima',
    moveDown: 'Mover para baixo',
    delete: 'Excluir',
    confirmDelete: (name: string) => `Excluir a sequência "${name}"?`,
  },

  player: {
    subtitle:
      'Monte rotinas de estudo com seus blocos. Toque todos os blocos ou uma sequência salva: cada bloco toca pelo número de compassos salvo e o próximo começa sozinho.',
    title: 'Player',
    play: 'Tocar',
    whatToPlay: 'O que tocar',
    allBlocksInOrder: 'Todos os blocos (ordem da lista)',
    allBlocks: 'Todos os blocos',
    previous: 'Bloco anterior',
    next: 'Próximo bloco',
    startChain: 'Iniciar sequência',
    stopChain: 'Parar sequência',
    repeat: 'Repetir sequência',
    nowPlaying: 'Tocando agora',
    chain: 'Sequência',
    untimedBefore: 'Este bloco não tem número de compassos — clique em',
    untimedAfter: 'para avançar.',
    upNext: 'A seguir',
    endOfChain: 'Fim da sequência',
    finished: 'Sequência concluída. Mandou bem! 🥁',
    needBlocks: 'Salve pelo menos um bloco abaixo para montar uma sequência.',
    untimedHintBefore: 'Blocos sem número de compassos (∞) tocam até você clicar em',
    untimedHintAfter: 'Defina “Tocar por (compassos)” antes de salvar um bloco para que ele avance sozinho.',
  },
};

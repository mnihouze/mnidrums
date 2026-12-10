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
    savedLocally: 'Salvo só neste navegador',
    signInToKeep: 'Entre para guardar na sua conta',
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
      progressTitle: 'Seu progresso',
      progress: (done: number, total: number) => `${done} de ${total} aulas feitas`,
      filterLabel: 'Filtrar por nível',
      all: 'Todas',
      levels: { beginner: 'Iniciante', intermediate: 'Intermediário' },
      minutes: (n: number) => `${n} min`,
      openPdf: 'Abrir PDF',
      openPdfNamed: (title: string) => `Abrir o PDF de ${title} (abre em uma nova aba)`,
      downloadNamed: (title: string) => `Baixar o PDF de ${title}`,
      markDone: 'Marcar como feita',
      done: 'Feita',
      noMatch: 'Nenhuma aula neste nível ainda.',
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
    title: 'Metrônomo',
    accentedBeats: 'Tempos acentuados',
    accentBeat: (beat: number) => `Acentuar o tempo ${beat}`,
    removeAccent: (beat: number) => `Remover o acento do tempo ${beat}`,
    accentHint: 'Toque em uma bolinha para acentuar aquele tempo',
    tempo: 'Andamento (BPM)',
    decreaseBpm: 'Diminuir BPM',
    increaseBpm: 'Aumentar BPM',
    tapTempo: 'Marcar andamento',
    presets: 'Andamentos rápidos',
    setBpm: (bpm: number) => `Usar ${bpm} BPM`,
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
    subdivisionShort: {
      1: 'Semínima',
      2: 'Colcheia',
      3: 'Tercina',
      4: 'Semicolch.',
    },
    playForBars: 'Tocar por (compassos)',
    nonstopPlaceholder: '∞ sem parar',
    barOf: (bar: number, total: number) => `Compasso ${bar} de ${total}`,
    start: 'Iniciar',
    stop: 'Parar',
    shortcuts: 'Espaço inicia ou para · ↑ ↓ mudam o andamento',
  },

  summary: {
    bars: (n: number) => plural(n, 'compasso', 'compassos'),
    blocks: (n: number) => plural(n, 'bloco', 'blocos'),
    nonstop: 'sem parar',
    about: (duration: string) => `cerca de ${duration}`,
    noFixedLength: 'sem duração fixa',
  },

  blocks: {
    title: 'Blocos',
    count: (n: number) => plural(n, 'bloco', 'blocos'),
    nameLabel: 'Nome do bloco',
    save: 'Salvar configuração atual',
    replaceHint: (current: string) =>
      `O ícone de atualizar grava no bloco o que está no metrônomo agora: ${current}.`,
    empty: 'Nenhum bloco ainda. Ajuste o metrônomo e salve como um bloco.',
    defaultName: 'Bloco',
    play: (name: string) => `Tocar ${name}`,
    stop: (name: string) => `Parar ${name}`,
    replaceNamed: (name: string) => `Substituir ${name} pela configuração atual do metrônomo`,
    renameNamed: (name: string) => `Renomear ${name}`,
    saveName: 'Salvar',
    cancel: 'Cancelar',
    moveBlockUp: 'Mover bloco para cima',
    moveBlockDown: 'Mover bloco para baixo',
    deleteNamed: (name: string) => `Excluir ${name}`,
    confirmDelete: (name: string) => `Excluir o bloco "${name}"?`,
  },

  chains: {
    title: 'Sequências salvas',
    newChain: 'Nova sequência',
    editChain: 'Editar sequência',
    emptyWithBlocks:
      'Nenhuma sequência salva ainda. Clique em “Nova sequência” para escolher os blocos na ordem que quiser.',
    emptyWithoutBlocks: 'Salve alguns blocos primeiro e depois combine-os em sequências.',
    close: 'Fechar',
    nameLabel: 'Nome da sequência',
    namePlaceholder: 'ex.: Rotina diária',
    defaultName: 'Sequência',
    stepsLabel: 'Blocos desta sequência · tocados em ordem',
    dragToReorder: 'Arraste para reordenar',
    noSteps: 'Nenhum bloco nesta sequência ainda. Adicione pela lista abaixo.',
    removeStepNamed: (name: string) => `Remover ${name} da sequência`,
    addBlock: 'Adicionar um bloco',
    inChain: (name: string, count: number) => `${name} (na sequência ×${count})`,
    add: 'Adicionar',
    repeatHint: 'Um bloco pode entrar mais de uma vez na mesma sequência.',
    total: 'Total',
    cancel: 'Cancelar',
    save: 'Salvar alterações',
    play: (name: string) => `Iniciar ${name}`,
    pause: (name: string) => `Pausar ${name}`,
    resume: (name: string) => `Continuar ${name}`,
    blocksDeleted: 'Os blocos dela foram excluídos',
    edit: 'Editar',
    editNamed: (name: string) => `Editar ${name}`,
    moveChainUp: 'Mover sequência para cima',
    moveChainDown: 'Mover sequência para baixo',
    deleteChain: 'Excluir sequência',
    deleteNamed: (name: string) => `Excluir ${name}`,
    moveUp: 'Mover para cima',
    moveDown: 'Mover para baixo',
    delete: 'Excluir',
    confirmDelete: (name: string) => `Excluir a sequência "${name}"?`,
  },

  player: {
    subtitle: 'Monte rotinas de estudo com seus blocos e toque um depois do outro.',
    playerBar: 'Player da sequência',
    previous: 'Bloco anterior',
    next: 'Próximo bloco',
    pause: 'Pausar sequência',
    resume: 'Continuar sequência',
    repeat: 'Repetir sequência',
    nowPlaying: 'Tocando agora',
    paused: 'Pausada',
    blockOf: (n: number, total: number) => `Bloco ${n} de ${total}`,
    barOf: (bar: number, total: number) => `Compasso ${bar} / ${total}`,
    barUntimed: (bar: number) => `Compasso ${bar} · ∞ — clique em próximo para avançar`,
  },
};

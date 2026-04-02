import { NewsItem, Weapon, Character } from './types';

export const NEWS: NewsItem[] = [
  {
    id: '1',
    title: 'Nova Atualização: Redenção 5.0',
    category: 'Update',
    date: '02 Abr 2026',
    summary: 'Confira todas as mudanças no mapa Bermuda e o novo sistema de habilidades.',
    image: 'https://picsum.photos/seed/ff1/800/400'
  },
  {
    id: '2',
    title: 'Evento de Páscoa: Recompensas Grátis',
    category: 'Event',
    date: '01 Abr 2026',
    summary: 'Colete ovos e troque por skins exclusivas durante o evento de tempo limitado.',
    image: 'https://picsum.photos/seed/ff2/800/400'
  },
  {
    id: '3',
    title: 'LBFF: Final de Semana Decisivo',
    category: 'Esports',
    date: '31 Mar 2026',
    summary: 'As melhores equipes do Brasil se enfrentam pela liderança da tabela.',
    image: 'https://picsum.photos/seed/ff3/800/400'
  }
];

export const WEAPONS: Weapon[] = [
  {
    id: 'm4a1',
    name: 'M4A1',
    type: 'AR',
    damage: 53,
    rateOfFire: 56,
    range: 77,
    reloadSpeed: 48,
    magazine: 30,
    accuracy: 54,
    movementSpeed: 62,
    armorPenetration: 0,
    image: 'https://picsum.photos/seed/m4a1/200/100'
  },
  {
    id: 'mp40',
    name: 'MP40',
    type: 'SMG',
    damage: 48,
    rateOfFire: 83,
    range: 22,
    reloadSpeed: 48,
    magazine: 20,
    accuracy: 17,
    movementSpeed: 63,
    armorPenetration: 0,
    image: 'https://picsum.photos/seed/mp40/200/100'
  },
  {
    id: 'awm',
    name: 'AWM',
    type: 'Sniper',
    damage: 90,
    rateOfFire: 27,
    range: 91,
    reloadSpeed: 34,
    magazine: 5,
    accuracy: 90,
    movementSpeed: 65,
    armorPenetration: 0,
    image: 'https://picsum.photos/seed/awm/200/100'
  }
];

export const CHARACTERS: Character[] = [
  {
    id: 'alok',
    name: 'Alok',
    ability: 'Som na Caixa',
    description: 'Cria uma aura de 5m que aumenta a velocidade de movimento em 15% e recupera 5 HP/s por 10s.',
    image: 'https://picsum.photos/seed/alok/300/400',
    tips: [
      'Use durante rushs para ganhar vantagem de velocidade.',
      'Ative quando estiver fora da zona segura para mitigar o dano do gás.',
      'Coordene com seu squad para curar todos simultaneamente.'
    ]
  },
  {
    id: 'kelly',
    name: 'Kelly',
    ability: 'Velocidade',
    description: 'Aumenta a velocidade de corrida em 6%.',
    image: 'https://picsum.photos/seed/kelly/300/400',
    tips: [
      'Essencial para rotacionar rápido entre as cidades.',
      'Combine com a habilidade do Alok para uma velocidade extrema.',
      'Ótima para flanquear inimigos sem ser detectado rapidamente.'
    ]
  },
  {
    id: 'chrono',
    name: 'Chrono',
    ability: 'Escudo Tunado',
    description: 'Cria um campo de força que bloqueia 800 de dano por 6s.',
    image: 'https://picsum.photos/seed/chrono/300/400',
    tips: [
      'Use como proteção de emergência quando for pego em campo aberto.',
      'Ative para reviver um aliado caído com segurança.',
      'Lembre-se que você não pode atirar de dentro para fora do escudo.'
    ]
  }
];

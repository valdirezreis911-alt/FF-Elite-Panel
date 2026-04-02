export interface NewsItem {
  id: string;
  title: string;
  category: 'Update' | 'Event' | 'Esports';
  date: string;
  image: string;
  summary: string;
}

export interface Weapon {
  id: string;
  name: string;
  type: string;
  damage: number;
  rateOfFire: number;
  range: number;
  reloadSpeed: number;
  magazine: number;
  accuracy: number;
  movementSpeed: number;
  armorPenetration: number;
  image: string;
}

export interface Character {
  id: string;
  name: string;
  ability: string;
  description: string;
  image: string;
  tips: string[];
}

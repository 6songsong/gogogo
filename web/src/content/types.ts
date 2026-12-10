export type EquipmentCategory = 'free_weight' | 'machine' | 'cable' | 'bodyweight' | 'cardio';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type Equipment = {
  id: string;
  name: string;
  category: EquipmentCategory;
  targetMuscles: string[];
  difficulty: Difficulty;
  steps: string[];
  commonMistakes: string[];
  safety: string[];
  alternatives: string[];
};

export type GearCategory =
  | 'shoes'
  | 'gloves'
  | 'protection'
  | 'apparel'
  | 'supplement'
  | 'accessory';

export type Gear = {
  id: string;
  name: string;
  category: GearCategory;
  scenes: string[];
  buyingTips: string[];
  priceRange: string;
  suitableFor: string[];
  cautions: string[];
};

export type RugbyCategory = 'intro' | 'rules' | 'positions' | 'glossary' | 'watching';

export type RugbyBlock = {
  heading: string;
  text: string;
  bullets?: string[];
};

export type RugbySection = {
  id: string;
  title: string;
  category: RugbyCategory;
  summary: string;
  blocks: RugbyBlock[];
};

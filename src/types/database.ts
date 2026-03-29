export type Material = {
  id: string;
  name: string;
  base_price: number;
  modifier: number;
  created_at: string;
};

export type Product = {
  id: string;
  name: string;
  material_1_id: string;
  material_2_id: string;
  material_3_id: string;
  created_at: string;
  material_1?: Material;
  material_2?: Material;
  material_3?: Material;
};

export type Profile = {
  id: string;
  username: string;
  product_id: string | null;
  is_dm: boolean;
  created_at: string;
  product?: Product;
};

export type Listing = {
  id: string;
  player_id: string;
  product_id: string;
  price: number;
  quantity: number;
  is_active: boolean;
  created_at: string;
  profile?: Profile;
  product?: Product;
};

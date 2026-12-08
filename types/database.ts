export type FoodType = "pizza" | "sushi" | "burger" | "drinks";

export interface Race {
  id: string;
  name: string;
  food_type: FoodType;
  room_code: string;
  created_at: string;
  ended_at: string | null;
  last_score_at?: string | null;
  is_active: boolean;
  is_team_mode: boolean;
  photo_mode?: boolean;
  photo_required?: boolean;
}

export interface Participant {
  id: string;
  race_id: string;
  name: string;
  login_code: string | null;
  avatar: string | null;
  is_vip: boolean | null;
  items_eaten: number;
  team: string | null;
  created_at: string;
  updated_at: string;
}

export interface RacePhoto {
  id: string;
  race_id: string;
  participant_id: string;
  item_number: number;
  image_path: string;
  created_at: string;
  expires_at?: string | null;
}

export type UserRole = 'user' | 'admin';

export type PetType = 'kitten' | 'cat' | 'matted_cat' | 'hamster' | 'dog';

export type SkinType = 'hat' | 'glasses' | 'collar';

export type SkinRarity = 'common' | 'rare' | 'epic';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    balance: string;
    avatar_path: string | null;
    bio: string | null;
    email_verified_at: string | null;
}

export interface Pet {
    id: number;
    user_id: number;
    type: PetType;
    name: string;
    hunger: number;
    happiness: number;
    level: number;
    experience: number;
    is_active: boolean;
    is_dead: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Leader {
    id: number;
    name: string;
    balance: number | string;
    avatar_url: string | null;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
}

export interface SharedProps {
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    errors: Record<string, string>;
    [key: string]: unknown;
}

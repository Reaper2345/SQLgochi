export type UserRole = 'user' | 'admin';

export type PetType = 'kitten' | 'cat' | 'matted_cat' | 'hamster' | 'dog' | 'adm_ham_egp';

export type SkinType = 'hat' | 'glasses' | 'collar' | 'shirt';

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
    unread_notifications?: number;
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
    care?: { key: string; label: string; tone: string };
    is_active: boolean;
    is_dead: boolean;
    stage?: string;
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
    timezone?: string;
    [key: string]: unknown;
}

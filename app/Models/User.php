<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_banned',
        'ban_reason',
        'verification_code',
        'daily_streak',
        'last_daily_at',
        'wheel_pity',
        'skins_wheel_pity',
        'balance',
        'avatar_path',
        'bio',
        'rules_accepted_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'verification_code',
    ];

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPasswordNotification((string) $token));
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'last_daily_at' => 'date',
            'balance' => 'decimal:2',
            'is_banned' => 'boolean',
        ];
    }

    /**
     * Public URL for the uploaded avatar (null when the player still uses initials).
     */
    protected function avatarUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null,
        );
    }

    public function pet(): HasOne
    {
        return $this->hasOne(Pet::class)
            ->where('is_active', true)
            ->where('is_dead', false);
    }

    /**
     * SQLgochi verifies emails with a 6-digit code, not Fortify's signed link,
     * so the framework's verification notification is intentionally disabled.
     */
    public function sendEmailVerificationNotification(): void
    {
        //
    }

    public function pets(): HasMany
    {
        return $this->hasMany(Pet::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function macros(): HasMany
    {
        return $this->hasMany(Macro::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(Log::class);
    }

    public function inventory(): HasMany
    {
        return $this->hasMany(Inventory::class);
    }

    public function wheelSpins(): HasMany
    {
        return $this->hasMany(WheelSpin::class);
    }

    public function pushSubscriptions(): HasMany
    {
        return $this->hasMany(PushSubscription::class);
    }

    public function achievements(): BelongsToMany
    {
        return $this->belongsToMany(Achievement::class, 'user_achievements')
            ->withPivot('unlocked_at')
            ->withTimestamps();
    }

    public function skins(): BelongsToMany
    {
        return $this->belongsToMany(PetSkin::class, 'user_skins')
            ->withPivot('is_equipped');
    }
}

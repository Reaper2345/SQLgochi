<?php

namespace Tests\Feature;

use App\Models\AdminLog;
use App\Models\PetSkin;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSkinGrantTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $role = 'user'): User
    {
        $user = User::create([
            'name' => 'Skin '.uniqid(),
            'email' => 'skin.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function skin(): PetSkin
    {
        return PetSkin::create([
            'name' => 'Тестовый скин '.uniqid(),
            'type' => 'hat',
            'layer_type' => 'hat',
            'rarity' => 'rare',
            'image_path' => 'skins/test.png',
            'svg_content' => null,
        ]);
    }

    public function test_admin_can_give_a_skin_once(): void
    {
        $admin = $this->user('admin');
        $player = $this->user();
        $skin = $this->skin();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/skin", ['skin_id' => $skin->id])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('user_skins', [
            'user_id' => $player->id,
            'pet_skin_id' => $skin->id,
        ]);

        $this->assertDatabaseHas('admin_logs', [
            'action' => 'user.skin',
            'target_type' => 'skin',
            'target_id' => $skin->id,
        ]);

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/skin", ['skin_id' => $skin->id])
            ->assertSessionHas('error');

        $this->assertSame(1, $player->skins()->whereKey($skin->id)->count());
    }

    public function test_regular_user_cannot_give_skins(): void
    {
        $player = $this->user();
        $other = $this->user();
        $skin = $this->skin();

        $this->actingAs($player)
            ->post("/admin/users/{$other->id}/skin", ['skin_id' => $skin->id])
            ->assertForbidden();

        $this->assertDatabaseMissing('user_skins', [
            'user_id' => $other->id,
            'pet_skin_id' => $skin->id,
        ]);
    }
}
